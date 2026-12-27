# Design

## Context

Ver `proposal.md` para el motivo. Estado actual relevante:

- El backend es NestJS (CJS) con módulos `formations`, `syllabus` y `progress`; `GET /formations/:id` ya devuelve el temario con `completed` por lección, y `createJsonRequestGuard`, `IdParam`, `ApiErrors` y `ErrorResponse` (`backend/src/common/`) fijan el patrón de entradas y de errores. No hay ningún módulo de IA ni variables de IA en `backend/.env.example`.
- El frontend usa un cliente HTTP (`frontend/src/lib/api/http.ts`) con un único tiempo de espera de `VITE_API_TIMEOUT_MS` (15 s) y la máquina de «una operación a la vez» de HU-02/HU-03 en `features/syllabus/`. El detalle ya conoce `progress.completedLessons`.
- `docker-compose.yml` define `db` y `db-test` (puertos solo en 127.0.0.1). `make setup` ejecuta `docker compose up -d --wait`; `make start` arranca backend y frontend y no toca Docker.
- La IA es **Ollama local con Qwen3 1.7B cuantizado** (elección del usuario). Lo comprobado en la biblioteca pública de Ollama, sin descargar nada: etiquetas `qwen3:1.7b`, `qwen3:1.7b-q4_K_M` (1,4 GB), `qwen3:1.7b-q8_0` (2,2 GB) y `qwen3:1.7b-fp16` (4,1 GB), contexto de 40K; `qwen3:1.7b` y `qwen3:1.7b-q4_K_M` comparten *digest* (8f68893c685c). Verificado en documentación oficial (ver `proposal.md`): licencia **Apache 2.0**; `think` admitido en la API de chat; contexto por defecto de Ollama de **4k** tokens con menos de 24 GiB de VRAM, modificable con `options.num_ctx`; `format` con esquema JSON; imagen `ollama/ollama:0.40.26`. **No está documentado** qué pasa si el texto supera el contexto, ni el error cuando falta el modelo.
- El equipo del usuario ya tiene un Ollama propio en el 11434 (comprobado el 2026-12-26); no se usa ni se detiene.
- Restricciones del usuario: no descargar modelos ni hacer llamadas reales en este cambio; HU-01 a HU-03 no deben depender de la IA; no hay GPU en esta entrega.

## Goals / Non-Goals

**Goals:**

- Que el resto de la aplicación no sepa que existe Ollama: un puerto (`AiProvider`) con un adaptador de Ollama y una IA simulada, de modo que el proveedor se pueda cambiar sin tocar el frontend ni la lógica de validación.
- Que toda decisión sobre lo que vale una respuesta (citas, cantidad, campos) sea una función pura comprobable sin IA.
- Que cada requisito de las specs se pueda probar con la IA simulada o con un servidor HTTP falso de Ollama, sin Ollama real.

**Non-Goals:**

- Elegir o validar la calidad del modelo (criterio 14, con el modelo real, fuera de este cambio).
- Streaming de la respuesta, herramientas, conversación con memoria o varios modelos.
- Persistir nada: ni sugerencias, ni contadores, ni referencias.
- Aceleración por GPU.

## Decisions

### D1. Módulo `suggestions/` y piezas puras

`backend/src/suggestions/` con: controlador y servicio (HTTP y orquestación), `ai/ai-provider.ts` (puerto), `ai/ollama.provider.ts` (adaptador), `reference-map.ts` y `suggestion.validator.ts` (funciones puras), `generation-lock.ts` y `rate-limiter.ts` (estado en memoria) y `suggestions.config.ts` (lectura de las variables). La simulada de las pruebas vive en `test/`, no en el código de producción: no hay ningún interruptor de «modo falso» en producción.

Alternativa descartada: meter la IA en `formations/`. Mezcla una dependencia externa con un módulo de datos y dificulta cambiar de proveedor.

### D2. Contrato: una operación y errores por estado HTTP

`POST /formations/{formationId}/suggestions`, sin cuerpo o con `{}` (`createJsonRequestGuard` con cero claves permitidas). `200` → `{ suggestions: [{ title, description, expectedOutcome, lessons: [{ id, title, blockTitle }] }] }`. Errores, todos con el formato `ErrorResponse` y un mensaje genérico (sin dirección, modelo ni texto de la IA):

| Estado | Situación | ¿Cuenta para el límite? |
|---|---|---|
| `400`/`413`/`415` | cuerpo o tipo inválidos | no |
| `404` | formación inexistente o identificador no UUID | no |
| `422` | sin lecciones completadas (`reason: NO_COMPLETED_LESSONS`) | no |
| `422` | contenido demasiado grande (`reason: CONTENT_TOO_LARGE`) | no |
| `429` | límite superado (con `retryAfterSeconds` en el cuerpo y cabecera `Retry-After`) | no |
| `409` | `reason` `GENERATION_IN_PROGRESS`: ya hay una generación en curso | no |
| `409` | `reason` `CONTENT_CHANGED`: las lecciones citadas cambiaron mientras se generaba | **sí** |
| `503` | IA no disponible (Ollama apagado o modelo ausente) | no |
| `502` | fallo, tiempo de espera o respuesta inválida | **sí** |

Se distingue por el estado y no por un código nuevo en el cuerpo, para no ampliar `ErrorResponse`. `GET /suggestions/limit` devuelve `{ maxRequests, windowSeconds }` (con `windowSeconds` = ventana en ms redondeada hacia arriba a segundos) desde la configuración, sin leer el contador: no puede revelar cuántas peticiones quedan ni consume ninguna. Es la única fuente del límite que ve la interfaz, para que no se desincronice de la configuración del backend. Las únicas extensiones de los errores son `retryAfterSeconds` (solo en el `429`) y `reason` (solo en el `422`), ambas en un esquema de error propio de esta operación. El frontend lo lee del cuerpo (la cabecera exigiría exponerla por CORS).

**Frescura de las citas.** Tras validar la respuesta y antes de devolverla, el servicio vuelve a leer las lecciones citadas (`findMany` por id) y las compara con las enviadas: existen, siguen completadas y conservan título, descripción y título de su bloque. Cualquier diferencia descarta la respuesta entera con `409` `CONTENT_CHANGED`. No es una transacción (puede cambiar algo entre esa lectura y la respuesta): acota la ventana de hasta 90 s, no la elimina; los cambios en lecciones no citadas o en la formación no importan. Se eligió `409` con motivo, y no un estado nuevo, para que el frontend lo trate como el «cambio durante la generación» que ya conoce (`stale`).

**Dirección de la IA.** `AI_BASE_URL` se valida al cargar la configuración: solo loopback explícito (`127.0.0.0/8` y `[::1]`, literales; ni `localhost` ni nombres, que dependen de la resolución de nombres) y sin credenciales. Otra cosa se ignora con un aviso que no escribe la dirección y se usa la de por defecto, para que el backend arranque igual. El adaptador usa `redirect: 'manual'` y trata un `3xx` como fallo: nunca envía los datos a un destino al que la IA redirija.

**Orden de comprobaciones** (todas antes de llamar a la IA y sin esperas entre las dos últimas, para que no haya carreras): cuerpo → formación (`404`) → lecciones completadas (`422`) → tamaño del contenido (`422`) → límite con hueco (`429`) → generación libre (`409`) → reservar hueco y bloqueo → llamar.

### D3. Puerto y adaptador de Ollama

```
interface AiProvider { generate(request: { system: string; user: string; schema: object }): Promise<string> }
```

Devuelve el texto JSON del modelo; el validador lo interpreta. Dos errores tipados: `AiUnavailableError` y `AiFailureError`. El adaptador usa `fetch` (sin dependencias nuevas) a `POST {AI_BASE_URL}/api/chat` con `stream: false`, el `format` del esquema JSON y `AbortSignal.timeout(AI_TIMEOUT_MS)`. Clasificación:

- **No disponible** (`503`, no cuenta): error de red al conectar (`ECONNREFUSED`, `ENOTFOUND`, `EHOSTUNREACH`, `ENETUNREACH`) o respuesta `404` de Ollama por modelo ausente (convención **sin respaldo en la documentación**; se verifica en el criterio 14).
- **Fallo** (`502`, cuenta): tiempo de espera agotado, respuesta `5xx`, cualquier otro estado inesperado o un cuerpo ilegible.

«Llega al proveedor» se implementa así: el hueco del límite se reserva antes de la llamada y se **devuelve** si el resultado es `AiUnavailableError`. Es una interpretación propuesta (proposal, «Interpretación propuesta»); si el usuario la cambia, solo cambia esa devolución.

El adaptador envía `think: false` (parámetro documentado) y `options.num_ctx` = `AI_NUM_CTX` (8192, estimación sin medir; el predeterminado de Ollama, 4k, no basta para el tope de 12 000 caracteres más el *prompt* y la respuesta). Solo lee `message.content`, nunca `message.thinking`. Que `think: false` surta efecto con este modelo y que 8192 baste **se comprueba en el criterio 14**.

Alternativa descartada: SDK de Ollama o de un proveedor. Es una dependencia npm nueva (requiere consulta) y ata el puerto a un proveedor.

### D4. Datos enviados y referencias temporales

El servicio lee la formación y sus lecciones completadas, ordenadas por el temario, y construye el texto del usuario (la «entrada») con: nombre, tipo y categoría de la formación, y por cada lección completada una línea `[L<n>] Bloque: <título del bloque> | Lección: <título> | Descripción: <texto>` (la descripción solo si existe). `reference-map.ts` asigna `L1…Ln` en ese orden **en cada petición** y guarda `Map<referencia, lección real>` solo en esa llamada. El esquema pide `lessons` como lista de cadenas de referencia. No se envían institución, URL, lecciones pendientes, fechas ni ids. Una prueba compara el cuerpo exacto enviado.

**Tope de la entrada.** La entrada se mide en puntos de código Unicode (`[...texto].length`), sin el *prompt* del sistema ni el esquema, y se compara con `AI_MAX_INPUT_CHARS` (12 000) **antes** de reservar límite o bloqueo. Si lo supera responde `422` `CONTENT_TOO_LARGE`. No se recorta, resume ni descarta ninguna lección. Que 12 000 caracteres quepan con el *prompt* y la respuesta esperada en `AI_NUM_CTX` se mide en el criterio 14.

Las referencias se traducen al volver: la respuesta nunca incluye `L<n>`; incluye el id, el título y el título del bloque reales de cada lección citada.

### D5. Validación pura y descarte entero

`validateSuggestions(texto, referencias)` devuelve las ideas traducidas o un fallo, sin lanzar excepciones por el contenido. Comprueba, en este orden: JSON interpretable y objeto con `suggestions` en forma de lista; entre 1 y 3 ideas; cada idea con `title`, `description` y `expectedOutcome` como cadenas no vacías tras recortar y `lessons` como lista con al menos un elemento; cada referencia es una cadena presente en el mapa; sin repetidas **dentro** de la misma idea (entre ideas distintas es válido). Al primer fallo, el resultado es inválido y no se devuelve nada de lo demás. No se recorta ni se corrige el texto de la IA salvo `trim`; las longitudes máximas de los textos no son una decisión de esta propuesta (ver Preguntas abiertas).

### D6. Límite y generación única en memoria

`rate-limiter.ts`: ventana fija; contador y marca de inicio en memoria, `AI_RATE_LIMIT_MAX` (10) y `AI_RATE_LIMIT_WINDOW_MS` (3 600 000), con `tryReserve()`, `refund()` y `retryAfterSeconds()`. `generation-lock.ts`: un indicador `busy` que se libera en `finally`. Ambos son síncronos entre sí, sin esperas intermedias, y son un único proceso (no hay varias instancias en la demo). Al reiniciar el backend se pierden, y se documenta (README §2.5); no hay tabla (criterio 9).

Alternativa descartada: `@nestjs/throttler`. Limita por IP y ruta, no por «peticiones que llegan al proveedor», y añade una dependencia.

### D7. Configuración y arranque

Variables nuevas, con los valores aceptados por el usuario: `AI_BASE_URL` (`http://127.0.0.1:11435`), `AI_MODEL` (`qwen3:1.7b-q4_K_M`), `AI_TIMEOUT_MS` (`300000`), `AI_RATE_LIMIT_MAX` (`10`), `AI_RATE_LIMIT_WINDOW_MS` (`3600000`), `AI_MAX_INPUT_CHARS` (`12000`) y `AI_NUM_CTX` (`8192`, estimación sin medir) en `backend/.env.example`; `VITE_AI_TIMEOUT_MS` (`315000`) en `frontend/.env.example`; y `OLLAMA_PORT` (`11435`) en el `.env.example` de la raíz (Compose). Un valor ausente o inválido usa el valor por defecto; el backend no deja de arrancar por ello ni comprueba la IA al arrancar. Sin clave de API.

### D8. Compose y Makefile

- Servicio `ollama` con `profiles: ['ai']`, imagen `ollama/ollama:0.40.26` (la última versión estable en Docker Hub el 2026-12-24), `ports: ['127.0.0.1:${OLLAMA_PORT:-11435}:11434']`, volumen `ollama-data:/root/.ollama` y *healthcheck* con `ollama list`. Sin reserva de GPU. Con el perfil, `make setup` (`docker compose up -d --wait`) no lo levanta.
- `make ai-setup`: comprueba Docker, ejecuta `$(COMPOSE) --profile ai up -d --wait ollama` y descarga el modelo con `ollama pull` solo si `ollama list` no lo incluye. Es la única orden que descarga.
- `make start`: antes de arrancar backend y frontend, de forma **no fatal** (`|| aviso`), intenta `$(COMPOSE) --profile ai up -d --wait ollama` y comprueba con `ollama list` si el modelo está; si no, avisa con `make ai-setup`. No descarga. No cambia el resto de su comportamiento (puertos, Ctrl+C, código de salida).
- El nombre del modelo del Makefile se toma de `AI_MODEL` en `backend/.env` si existe y, si no, el valor por defecto, para que Makefile y backend coincidan.
- Parar Ollama: `docker compose --profile ai stop ollama`. Que `docker compose down` sin perfil no lo detenga **no está verificado**: se comprueba sin levantar el servicio y se documenta. Nunca `-v`. El Ollama del equipo (11434) no se toca.

### D9. Pruebas sin IA real

- Jest unitarias: referencias, validador (todas las ramas de invalidez, incluidas «una idea inválida entre válidas» y repetidas dentro de una idea frente a entre ideas), limitador, bloqueo, configuración con valores inválidos.
- Jest del adaptador contra un **servidor HTTP falso** de Ollama (módulo `http` de Node, puerto libre): forma de la petición, respuesta correcta, `404` de modelo ausente, `5xx`, cuerpo ilegible, tiempo de espera y un puerto cerrado para `ECONNREFUSED`. No se usa Ollama real.
- Jest e2e con la IA simulada inyectada mediante `overrideProvider`: criterios 1, 2, 4 a 9 y 11, datos enviados exactos, conteo del límite con todas sus ramas, `409` con dos peticiones simultáneas, ausencia de persistencia (conteos de tablas antes y después, y que no existen tablas nuevas) y errores sin detalles.
- Vitest con una API falsa (`frontend/src/test/`): sección, estados y teclado.
- Playwright: el backend de pruebas (3002) usa el adaptador **real** apuntado, mediante `AI_BASE_URL`, a un Ollama falso que arranca Playwright (puerto 11436, libre el 2026-12-26; nunca el 11434 ni el 11435) con un modo ajustable por prueba: correcto, inválido, lento, `5xx`, apagado. Así se prueba el flujo completo sin un interruptor de pruebas en producción y sin Ollama real.
- Estas pruebas **no** cubren calidad, latencia, memoria ni errores reales: es el criterio 14.

### D10. Frontend: sección propia e independiente

`frontend/src/lib/api/suggestions.ts` (`requestSuggestions`, y `parseSuggestions` que rechaza como `invalid` lo que no cumple 1–3 ideas, campos no vacíos y al menos una lección por idea) y `features/suggestions/suggestions-section.tsx`, que se coloca en el detalle. `http.ts` admite un `timeoutMs` opcional por llamada; la de sugerencias usa `getAiTimeoutMs()` (`VITE_AI_TIMEOUT_MS`), las demás siguen con 15 s. Al montarse, la sección pide el límite con `GET /suggestions/limit` (información accesoria: si falla o no tiene la forma esperada, no se muestra y no afecta a nada) y lo escribe junto al botón. El aviso del `429` formatea `retryAfterSeconds` como «45 s», «12 min 30 s» o «1 h 29 min» y no es un contador en vivo: es lo que decía la respuesta. Estados: `idle`, `loading`, `ready`, `empty`, `tooLarge`, `failed`, `unavailable`, `limit`, `busy` y `stale`. La acción es un `button` con `aria-disabled` mientras carga (la activación se ignora); la carga va en una región `role="status"` y los errores en `role="alert"`. Sin lecciones completadas (`progress.completedLessons === 0`) la acción no envía nada y se explica qué falta; un `422` `NO_COMPLETED_LESSONS` muestra la misma explicación y un `422` `CONTENT_TOO_LARGE` explica el exceso (sin recortar) y qué hacer. Los estados `503`, `429` y `409` muestran sus propios avisos; cualquier otro resultado, incluida la red caída o el tiempo de espera, es `failed` con reintento manual. **Retirada de las ideas.** Al pedirlas se guarda una huella del temario mostrado (identificadores, títulos, descripciones, estado de completado y orden de bloques y lecciones). Si la huella del detalle cambia mientras hay ideas, se retiran y la sección vuelve a `idle`. Si cambia mientras se generan, el resultado se descarta al llegar y la sección pasa a `stale` («el temario cambió; vuelve a pedir las ideas»). Una operación rechazada o que no cambia lo mostrado no altera la huella. Se comparan los datos mostrados, no cada operación, así que un resultado incierto solo retira las ideas si el temario recargado realmente cambió. Se sustituyen al pedir otra vez y desaparecen al recargar o salir. La sección es independiente de la máquina de operaciones del temario: marcar una lección mientras se generan ideas no se bloquea.

A diferencia de HU-03, aquí no hay «resultado incierto»: pedir sugerencias no cambia ningún dato, así que cualquier fallo se trata como fallo con reintento y no hay aviso de «no sabemos si se guardó».

### D11. Documentación

README §1.2, §1.3, §1.4 (pasos de IA local), §2.2 y §2.5 (decisión de proveedor, límite, tiempos de espera propuestos y requisitos **estimados, no verificados**), §2.6 (verificación de HU-04, distinguiendo simulada y modelo real), §4 (OpenAPI de la operación) y §5 (los quince criterios); `AGENTS.md` (estado de HU-04 y «Contrato de HU-04»); `docs/prd/`; `.env.example`. `openapi.e2e-spec.ts` compara el documento con el bloque OpenAPI de README §4: ambos se actualizan a la vez.

## Risks / Trade-offs

- **[Un modelo de 1,7B puede producir JSON inválido, citas erróneas o ideas pobres; con descarte entero, la tasa de fallos puede ser alta]** → Es una consecuencia de la decisión del usuario (sin ideas parciales). El esquema JSON en `format` reduce el riesgo de estructura; la tasa real se mide en el criterio 14 y, si no es aceptable, se propone cambiar de modelo o de política con el usuario.
- **[Los requisitos estimados (disco, memoria, latencia) no están medidos]** → Se documentan como **no verificados** y se miden en el criterio 14; los tiempos de espera iniciales (300 s y 315 s) pueden quedarse cortos: con el modelo real una misma entrada de 11 898 caracteres tardó 243 s y en otra ejecución 335 s.
- **[El contexto por defecto de Ollama es de 4k tokens (documentado) y qué ocurre al excederlo no está documentado]** → El adaptador fija `num_ctx`; con el tope de entrada se evita llegar al límite del contexto en lo posible. Se mide en el criterio 14.
- **[Modo de razonamiento de Qwen3: `think: false` está documentado, pero la página no lista Qwen3 y los modelos que no pueden desactivarlo usan su nivel más bajo]** → El adaptador solo lee `message.content`; si trae texto extra la validación lo descarta (fallo visible). Se comprueba en el criterio 14.
- **[El contador es global, en memoria y de un solo proceso]** → Es lo propuesto para una demo de un usuario. Varias instancias o reinicios lo reiniciarían; no se resuelve aquí.
- **[`docker compose down` sin perfil puede no detener Ollama]** → Se verifica al implementar y se documenta `--profile ai`.
- **[Una sola generación en CPU bloquea las siguientes con `409`]** → Aceptado: es el motivo de la adición propuesta.
- **[Una generación en curso cuyo resultado se descarta por un cambio del temario consume una petición del límite y CPU]** → Aceptado: el backend no puede cancelarla desde el navegador; se avisa para pedir otra vez.
- **[El tope de 12 000 caracteres puede no caber con el *prompt* y la respuesta en `AI_NUM_CTX` = 8192, o ser conservador]** → Valor acordado como inicial; el comportamiento de Ollama ante un texto que excede el contexto no está documentado. Se mide en el criterio 14 y se ajusta con el usuario.

## Migration Plan

No hay migración de datos. Orden de despliegue local: aplicar el cambio de código; ejecutar `make ai-setup` **solo cuando el usuario lo autorice** (descarga ~1,4 GB); `make start`. Reversión: no hay datos que revertir; basta quitar el perfil `ai` y las variables de IA. El volumen `ollama-data` se conserva salvo que el usuario lo borre; no se usa `-v`.

## Open Questions

- **Longitud máxima de los textos de una idea.** No se fija ninguna; se decide con la salida real del modelo (criterio 14).
- **Valores definitivos** de `AI_NUM_CTX`, del tope de caracteres y de los tiempos de espera: los acordados son iniciales y se confirman o ajustan con los números reales del criterio 14.

## Agotarse la espera de la IA

- **Verificado** (`backend/test/suggestions-timeout.e2e-spec.ts`, adaptador real contra un servidor falso): al agotarse `AI_TIMEOUT_MS` el adaptador **cierra la conexión**, el servicio responde `502` genérico, **libera el bloqueo** (la siguiente petición no recibe `409`) y la petición **cuenta para el límite**.
- **Verificado sin IA** (Node 24.22.3): `fetch` abandona a los ~300 s por `UND_ERR_HEADERS_TIMEOUT` aunque la señal permita más; `AI_TIMEOUT_MS` > 300000 no tiene efecto sin cambiar el adaptador (p. ej. otro cliente HTTP que no limite las cabeceras). Con 300000 coinciden y el resultado es el mismo `502`.
- **Verificado solo en parte** (ver «Una sola idea breve y exclusividad»): cancelar durante la generación detiene a Ollama; durante la lectura del *prompt* no está verificado. No se afirma que cancelar HTTP detenga el modelo en general. Si no lo hiciera, el backend aceptaría una petición nueva (bloqueo liberado) mientras Ollama sigue ocupado, y esa petición esperaría o tardaría más. Las pruebas con el modelo real esperan a que el contenedor esté en reposo antes de lanzar otra generación; comprobarlo exige una generación real adicional que no se ha hecho.

## Una sola idea breve y exclusividad (2026-12-26)

- **Qué se pide.** El *prompt* pide una sola idea breve y el esquema enviado a Ollama limita a una idea (`maxItems: 1`) y a 3 citas. No cambia el contrato (de 1 a 3) ni el validador. No se añadió `num_predict`: sería un límite nuevo, y una respuesta cortada se rechaza igualmente.
- **Respuesta cortada.** El adaptador rechaza `done: false` y `done_reason: "length"` como fallo, además del descarte por JSON inválido. Nunca se muestra una respuesta cortada.
- **Medido con el modelo real** (una muestra por caso): con la entrada cercana al máximo, 175,3 s (130,7 s de lectura del *prompt*, 44,5 s generando 118 tokens) frente a 243 s y 335 s con tres ideas. Con esta optimización la lectura del *prompt* domina (75 %).
- **Exclusividad.** El backend libera el bloqueo al agotarse la espera. Verificado con Ollama 0.40.26: cancelar **durante la generación** detiene a Ollama en ~5 s (`cancel task`, `stop processing`, CPU a 0). **No verificado** durante la lectura del *prompt* ni en otras versiones. Sin una señal fiable de «Ollama ocupado» no hay forma de esperar a que termine; decidir una salvaguarda (por ejemplo, retener la exclusividad un tiempo tras cancelar) queda pendiente del usuario porque implicaría un valor nuevo.
