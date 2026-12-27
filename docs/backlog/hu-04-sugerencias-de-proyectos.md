# HU-04 — Recibir sugerencias de proyectos de práctica

> **Instantánea del backlog para la entrega.** Copia fiel de Jira extraída el **2026-12-27**. Jira sigue gestionando el trabajo y OpenSpec especifica el comportamiento; si algo difiere, mandan Jira (estado y alcance) y las specs vigentes (comportamiento). Ver el [índice](README.md).

| Campo | Valor en Jira |
|---|---|
| Identificador de la historia | **HU-04** |
| Clave de Jira | [**KAN-12**](https://technanobig.atlassian.net/browse/KAN-12) (proyecto `KAN`, «nivelia 1») |
| Tipo de incidencia | Historia |
| Estado | **Completado** |
| Responsable | sin asignar |
| Etiquetas | ninguna |
| Creada / actualizada | 2026-12-26 16:56 / 2026-12-26 23:49 (hora de Jira, UTC−5) |
| Aprobación | Comentario 10055 de KAN-12 («Aprobación de HU-04 por el usuario, 2026-12-26») |

La descripción de KAN-12 que sigue es la **vigente en Jira** (la última edición es del 2026-12-26 23:48); los comentarios 10052 a 10055 de KAN-12 registran la evolución y la aprobación.

## Historia de usuario

**Como** persona que quiere aplicar lo que aprende,
**quiero** recibir ideas de proyectos basadas en las lecciones que completé,
**para** practicar con algo concreto y entender por qué se me sugiere.

## Estado y cierre

**Aprobada por el usuario el 2026-12-26 para la entrega local**, con la evidencia y las limitaciones que se indican abajo (la aprobación consta en un comentario). Implementada, probada con IA simulada y con un Ollama falso, comprobada con el modelo real (criterio 14) y comprobada a mano por el usuario **solo en parte**: recibió una idea en español con descripción, resultado esperado y lecciones citadas, y al recargar con F5 desapareció; **no** comprobó a mano la retirada al cambiar el marcado ni el resto de los casos (aceptó la evidencia automática). El cambio de OpenSpec está archivado en `openspec/changes/archive/2026-12-26-hu-04-suggestions/` y sus specs sincronizadas (`suggestions`, `suggestions-ui` y `local-ai` nuevas; `syllabus-ui` y `progress-ui` actualizadas). El contrato de README §4 es **[Acordado]**. Detalle de la evidencia criterio por criterio en README §2.6.

## Alcance

**Entra**

* Pedir sugerencias desde el **detalle** de una formación. A la IA se le pide **una sola idea breve** (el contrato admite de 1 a 3 ideas): título, descripción breve, resultado esperado y las lecciones completadas que la respaldan.
* Aviso de que completar lecciones no demuestra dominio.
* Sin lecciones completadas: no se llama a la IA y se explica qué hace falta.
* Contenido enviado por encima del tope: se explica el motivo, sin llamar al modelo, sin consumir límite y sin recortar.
* Fallo de la IA: error con reintento manual, sin ideas parciales y sin cambios en los datos. **Una respuesta cortada nunca se acepta.**
* Límite de peticiones de generación, configurable, **informado junto al botón** (sin contador de restantes), y una sola generación a la vez en el backend.
* Al alcanzar el límite, se muestra cuánto falta para volver a intentarlo, con `retryAfterSeconds`.
* Las sugerencias visibles se retiran cuando cambia el temario o el marcado de lecciones de esa formación; y el backend descarta la respuesta si las lecciones citadas cambiaron durante la generación (`409` `CONTENT_CHANGED`).
* La IA solo se invoca desde el backend, que habla con un Ollama **loopback** (sin redirecciones); la IA nunca recibe identificadores reales.
* **Entorno local de IA:** servicio de Ollama en Compose (perfil `ai`), `make ai-setup` y la integración con `make start`.

## Exclusiones (Fuera)

* Historial de sugerencias y sugerencias que combinen varias formaciones.
* Reintentos automáticos. Nivel o tiempo estimado de los proyectos.
* Recortar o resumir el contenido que supera el tope.
* **Contador de peticiones restantes o usadas** (solo se informa del máximo configurado).
* Aceleración por GPU (la verificación es en CPU).
* Proveedores de IA en la nube y claves de API.
* Sugerencias o acciones de sugerencias en las tarjetas de «Mis formaciones» (siguen prohibidas).

## Decisiones tomadas (2026-12-26)

**De producto**

* **Datos enviados:** de cada lección completada, su título, su descripción (si la tiene) y el título de su bloque; y, de la formación, nombre, tipo y categoría. No se envían institución, URL, lecciones pendientes, fechas ni identificadores reales.
* **Contenido de una idea:** título, descripción breve, **resultado esperado** y lecciones que la respaldan.
* **Fallo:** un fallo, un tiempo de espera o una respuesta inválida se tratan igual: error con reintento **manual**, sin reintento automático y **sin ideas parciales**. Una respuesta inválida se descarta entera.
* **Citas:** una misma lección puede respaldar varias ideas; se rechazan las referencias **duplicadas dentro de una misma idea**.
* **Límite:** cuentan las peticiones que **llegan al proveedor**, aunque fallen. No cuentan la IA no disponible, la ausencia de lecciones completadas, el contenido demasiado grande ni los rechazos previos a la llamada.
* **Referencias temporales** por petición. **Solo en el detalle:** las tarjetas no cambian.

**Proveedor, entorno y valores (aceptados por el usuario)**

* **Proveedor:** Ollama local en Docker, CPU. **Modelo:** `qwen3:1.7b-q4_K_M` (se mantiene).
* **Espera:** **300 s en el backend** (`AI_TIMEOUT_MS=300000`) y **315 s en el navegador** (`VITE_AI_TIMEOUT_MS=315000`), **mantenidas por el usuario el 2026-12-26** como valores iniciales; los 15 s de RNF-05 siguen para HU-01 a HU-03. `AI_TIMEOUT_MS` por encima de 300000 **no tiene efecto** (el `fetch` de Node abandona a los ~300 s por `UND_ERR_HEADERS_TIMEOUT`, verificado sin IA).
* **Límite:** 10 peticiones de generación por hora, **globales y en memoria**. **Reiniciar el backend borra el contador**. El aviso habla de **peticiones**.
* **Una generación simultánea** en el backend (la segunda responde `409` `GENERATION_IN_PROGRESS` y no cuenta).
* **Compose:** perfil `ai`, solo en `127.0.0.1`, volumen para los modelos, imagen `ollama/ollama:0.40.26`, puerto local 11435 configurable (`OLLAMA_PORT`): el 11434 es del Ollama del propio equipo, que no se usa ni se detiene.
* `make ai-setup` descarga si falta (única orden que descarga). `make start` no descarga y no falla si la IA no está lista. Sin Ollama o sin el modelo, solo las sugerencias quedan indisponibles.
* **Tope del contenido:** 12 000 caracteres (`AI_MAX_INPUT_CHARS`), sin recortar.
* `AI_BASE_URL` solo loopback explícito (127.x.x.x o [::1], sin credenciales) y sin seguir redirecciones.
* **Límite visible** junto al botón, sin contador de restantes; `GET /suggestions/limit` publica `{ maxRequests, windowSeconds }`.
* **Pruebas sin red** con IA simulada y con un servidor Ollama falso.
* **Calidad:** el usuario **acepta la calidad básica del modelo** para esta entrega local de un usuario.

## Medido con el modelo real (2026-12-26; equipo de 8 núcleos y 31 GiB, solo CPU)

* **Disco:** imagen **8,65 GB** y 1,3 GB de modelos. **Memoria del contenedor:** 267 MiB en reposo y **2,5 a 3,2 GiB** con el modelo cargado.
* **Latencia:** con entradas de 654 y 1 749 caracteres, 78,6 s y 67,6 s. Con 11 898 caracteres y tres ideas, **242,8 s y 334,9 s** (una misma entrada con un 38 % de diferencia; con 300 s la segunda no cupo, `502`). **Pidiendo una sola idea breve, 175,3 s** (lectura del *prompt* 130,7 s y generación de 118 tokens en 44,5 s; una sola muestra).
* **Calidad:** estructura y citas válidas; español correcto; ideas genéricas con entradas pequeñas y más relevantes con la grande. Muestras demasiado pequeñas para una tasa de respuestas inválidas.
* `think: false`: enviado en todas; ninguna respuesta trajo razonamiento (no se comparó sin el parámetro). `truncated = 0` en todas; no demuestra que quepa cualquier texto de 12 000 caracteres (otra densidad de tokens no se midió).
* **Errores reales:** Ollama 0.40.26 responde `404` con un modelo inexistente (backend `503`); con el contenedor parado, `503`.
* **Docker real:** `make ai-setup` repetido no descarga; parar y `make ai-up` ~6 s; `make start` aislado levanta Ollama; `docker compose down` **sin** perfil **no** detiene Ollama.

## Cancelación y exclusividad (qué está verificado y qué no)

* **VERIFICADO durante la generación:** con Ollama 0.40.26, cancelar la petición (directo, sin proxy) con 100 tokens ya generados hizo que Ollama registrara `cancel task` y `stop processing`, no generara más y bajara su CPU a 0 % en ~5 s. **Una sola muestra**, con el modelo en memoria.
* **NO VERIFICADO durante la lectura del *prompt*** (los ~130 a 150 s iniciales de una entrada grande), **ni en otras versiones o configuraciones de Ollama**. No se afirma que cancelar HTTP detenga el modelo en esa fase.
* **Consecuencia aceptada por el usuario:** el backend libera el bloqueo de generación al agotarse la espera, así que **la exclusividad NO está garantizada después de un timeout**: una petición nueva podría quedar detrás de la anterior en Ollama. No hay una señal fiable de «Ollama ocupado». No se implementó ninguna salvaguarda.
* **Verificado con el adaptador real contra un servidor falso:** al agotarse la espera se cierra la conexión, se responde `502` genérico, se libera el bloqueo y la petición cuenta para el límite.

## Criterios de aceptación

1. **Dado que** una formación tiene al menos una lección completada, **cuando** pido sugerencias en su detalle, **entonces** recibo de 1 a 3 ideas, cada una con título, descripción breve y resultado esperado.
2. Cada idea cita al menos una lección. Todas las citadas existen en esa formación y están completadas, y se muestran con su título y el de su bloque. El backend lo comprueba antes de responder, también tras la generación (si cambiaron, se descarta la respuesta). Una misma lección puede respaldar varias ideas.
3. Junto a las ideas se muestra el aviso de que completar lecciones no demuestra dominio.
4. **Dado que** la formación no tiene lecciones completadas, **cuando** intento pedir sugerencias, **entonces** no se llama a la IA y se explica qué falta: añadir temario, si no lo hay, y marcar al menos una lección.
5. **Dado que** la IA falla, no responde o se agota el tiempo de espera, **cuando** pido sugerencias, **entonces** veo un mensaje de error con la opción de reintentar. No se muestra ninguna idea, no hay reintento automático, y formaciones, temario y progreso no cambian. Cada reintento manual envía una sola petición.
6. Una respuesta de la IA inválida o cortada se **descarta entera** y se trata como un fallo (criterio 5), sin ideas parciales. Es inválida si no tiene la estructura esperada; trae menos de 1 o más de 3 ideas; le falta algún campo; alguna idea no cita lecciones; o alguna idea cita referencias inexistentes, de lecciones no enviadas o **repetidas dentro de esa misma idea**. Repetir una lección en ideas distintas es válido.
7. **Datos enviados:** solo los de la sección «Decisiones tomadas», solo a una dirección **loopback** configurada y sin seguir redirecciones. Una prueba comprueba el contenido exacto enviado y que nunca incluye lecciones pendientes, institución, URL, fechas ni identificadores reales. Ninguna respuesta de la API incluye la dirección, el modelo ni los tiempos de espera.
8. **Límite de peticiones.** Por defecto, 10 peticiones de generación por hora, globales y en memoria. **Junto al botón se informa del límite configurado**, sin contador de restantes. Al superarlo se informa, hablando de **peticiones**, de cuánto falta para volver a intentarlo (con `retryAfterSeconds`) y sin llamar a la IA. Cuentan las peticiones que **llegan al proveedor**, también las que fallan, agotan el tiempo o devuelven una respuesta inválida o descartada. **No** cuentan: la IA no disponible, la ausencia de lecciones completadas, el contenido demasiado grande y las peticiones rechazadas antes de llamar al proveedor. Reiniciar el backend pone el contador a cero.
9. Las sugerencias no se guardan: al recargar o salir del detalle desaparecen, y no se crea ninguna tabla ni columna para ellas. Además, **se retiran cuando cambia el temario o el marcado de lecciones de esa formación** (también si el cambio llega mientras se generan, y entonces se avisa); una operación rechazada no las retira.
10. Mientras se genera hay un estado de carga y una sola petición a la vez, con los controles `aria-disabled`. La interfaz no espera indefinidamente: usa el tiempo de espera propio de esta operación (**315 s** por defecto).
11. **IA no disponible.** Sin Ollama accesible o sin el modelo descargado, el backend responde con un error controlado, sin detalles internos, y la interfaz muestra los **pasos de preparación** (`make ai-setup` y `make start`). HU-01 a HU-03 siguen funcionando y el backend arranca igual.
12. Las sugerencias solo aparecen en el **detalle** de la formación. Las tarjetas de «Mis formaciones» siguen sin mostrar sugerencias ni acciones de sugerencias.
13. El control para pedir sugerencias se opera con el teclado, y el estado de carga y el error se anuncian con roles de estado. No se declara conformidad de accesibilidad.
14. **Comprobación con el modelo real. Realizada el 2026-12-26** (ver «Medido con el modelo real» y «Cancelación y exclusividad»). Estructura, citas y español correctos; memoria y disco medidos; sin señales de truncamiento; 300 s no bastó en una de dos ejecuciones con tres ideas (**aceptado por el usuario**); cancelación verificada solo durante la generación (**limitación aceptada**).
15. **Entorno local.** El servicio de Ollama solo escucha en 127.0.0.1 (puerto 11435, configurable, sin tocar el Ollama del equipo) y guarda los modelos en un volumen. `make ai-setup` descarga el modelo solo si falta. `make start` conserva su comportamiento, levanta Ollama sin descargar nada y no falla si la IA no está lista. `make setup` y las pruebas no necesitan Ollama.
16. **Tope del contenido.** El contenido enviado no supera 12 000 caracteres (configurable). Si lo supera, se explica el motivo, no se llama al modelo, no cuenta para el límite y no se recorta nada.

## Verificación final (2026-12-26, una sola ejecución, sin generaciones reales)

Backend: lint, formato y tipos sin errores, 431 unitarias y 671 e2e, compilación de producción sin errores. Frontend: build, lint, formato y `tsc -b` sin errores, Vitest 831 y Playwright 44. OpenSpec `--strict` válido y specs 9/9 tras sincronizar. Compose con y sin perfil, `make -n ai-setup` y `make -n start` correctos.

## Limitaciones aceptadas

* La cancelación durante la lectura del *prompt* y la exclusividad tras un timeout (arriba).
* Espera real de 67,6 a 334,9 s; 300 s no bastó siempre con tres ideas.
* Calidad básica de un modelo de 1,7B; lo que el usuario no probó a mano (se aceptó la evidencia automática); solo Chromium y sin lectores de pantalla.
* Hallazgos de la revisión adversarial sin cambios: 3 (tope en caracteres frente a tokens), 5 (fallo de la recarga del detalle durante una generación), 6 (saltos de línea que imitan líneas del *prompt*), 7 (longitud de los textos de la IA sin acotar), 9 (`VITE_AI_TIMEOUT_MS` debe superar a `AI_TIMEOUT_MS`), 10 (el Makefile no quita comillas de `AI_MODEL`) y 11 (diagnóstico pobre de `make start`). Ninguno incumple un criterio, implica pérdida de datos ni expone información.

## Notas de contrato (**[Acordado]**, README §4 y OpenAPI)

* Las specs `syllabus-ui` (requisito del detalle) y `progress-ui` (escenario «Sin sugerencias») se modificaron; `formation-registry-ui` **no**.
* `POST /formations/{formationId}/suggestions`: 200 con las ideas; 404; 422 (`reason` `NO_COMPLETED_LESSONS` o `CONTENT_TOO_LARGE`); 409 (`reason` `GENERATION_IN_PROGRESS` o `CONTENT_CHANGED`); 429 (`retryAfterSeconds`); 503 IA no disponible; 502 fallo, tiempo de espera, respuesta inválida o cortada.
* `GET /suggestions/limit`: 200 con `{ maxRequests, windowSeconds }`. Solo lectura; sin contador de restantes.

## Dependencias

**No documentadas en Jira** como sección ni como vínculos de incidencia (ni entre KAN-12 y sus subtareas ni entre ellas). La descripción de KAN-12 menciona qué specs modifica (ver «Notas de contrato»), pero no declara dependencias entre historias ni entre subtareas. No se han inferido retrospectivamente.

## Definition of Done

**No documentada como tal en Jira**: la descripción vigente de KAN-12 no tiene una sección «Definición de terminado». Lo que consta son los 16 criterios de aceptación, la sección «Estado y cierre» y el comentario de aprobación (10055). No se ha añadido una DoD a posteriori.

## Subtareas

Las cuatro son de tipo «Subtask», sin asignar, sin etiquetas, creadas el 2026-12-26 entre las 16:56 y las 16:57 y actualizadas el 2026-12-26 23:49.

| Clave | Título | Estado |
|---|---|---|
| [KAN-13](https://technanobig.atlassian.net/browse/KAN-13) | Especificación OpenSpec de HU-04 | Completado |
| [KAN-14](https://technanobig.atlassian.net/browse/KAN-14) | API y módulo de IA de las sugerencias con pruebas | Completado |
| [KAN-15](https://technanobig.atlassian.net/browse/KAN-15) | Interfaz de las sugerencias | Completado |
| [KAN-16](https://technanobig.atlassian.net/browse/KAN-16) | Verificación E2E, proveedor real y documentación de HU-04 | Completado |

### KAN-13 — Especificación OpenSpec de HU-04

Preparar el cambio de OpenSpec `hu-04-suggestions` (propuesta, specs, diseño y tareas), con revisión del usuario. **Hecho y validado** (`openspec validate --strict`); actualizado el 2026-12-26 con los valores aceptados y los ajustes.

* Capacidades nuevas: `suggestions`, `suggestions-ui` y `local-ai`. Modificadas: el requisito del detalle en `syllabus-ui` y el escenario «Sin sugerencias» de `progress-ui`. `formation-registry-ui` **no** se modifica.
* Diseño: referencias temporales por petición; puerto del proveedor, adaptador de Ollama e IA simulada; descarte entero; conteo del límite; generación única; tope de 12 000 caracteres sin recorte; retirada de las ideas al cambiar el temario o el marcado; Ollama en el 11435 sin tocar el del equipo.
* Requisitos estimados documentados como **no verificados** hasta medirlos (KAN-16).
* Contrato de la API en README §4.

Criterios de KAN-12: 1 a 16.

### KAN-14 — API y módulo de IA de las sugerencias con pruebas

Backend de HU-04 y entorno local de IA, con una **IA simulada** y un servidor Ollama falso en las pruebas.

* Módulo `suggestions/` y `POST /formations/{formationId}/suggestions` (README §4 y OpenAPI). `GET /suggestions/limit`: `{ maxRequests, windowSeconds }`, solo lectura, sin contador de restantes.
* Puerto del proveedor, adaptador de Ollama (`fetch`, `think: false`, `options.num_ctx`, **sin seguir redirecciones**) e IA simulada.
* `AI_BASE_URL` solo loopback explícito (127.x.x.x o [::1], sin credenciales); otra cosa se ignora con aviso y se usa la de por defecto.
* **Se descarta la respuesta si las lecciones citadas cambiaron durante la generación** (`409` `CONTENT_CHANGED`, cuenta para el límite).
* Configuración en `.env.example`: `AI_BASE_URL` (`http://127.0.0.1:11435`), `AI_MODEL` (`qwen3:1.7b-q4_K_M`), `AI_TIMEOUT_MS` (300000, antes 90000; acordado el 2026-12-26; por encima de 300000 no tiene efecto porque `fetch` abandona a los ~300 s), `AI_RATE_LIMIT_MAX` (10), `AI_RATE_LIMIT_WINDOW_MS` (3600000), `AI_MAX_INPUT_CHARS` (12000), `AI_NUM_CTX` (8192), `VITE_AI_TIMEOUT_MS` (315000, antes 100000) y `OLLAMA_PORT` (11435).
* **Al agotarse la espera:** conexión cerrada, `502` genérico, bloqueo liberado y cuenta para el límite (verificado con el adaptador real contra un servidor falso). Que Ollama deje de procesar al cerrarse la conexión **no está verificado**.
* **Compose:** servicio Ollama (`ollama/ollama:0.40.26`, 8,65 GB en disco), perfil `ai`, solo 127.0.0.1, puerto 11435 configurable, volumen para los modelos, CPU. No toca el Ollama del equipo (11434). `docker compose down` sin perfil no lo detiene.
* **Makefile:** `make ai-setup` y `make start` no fatal (comprobados con Docker real).
* Datos enviados (1A), referencias temporales, validación con descarte entero y 502. Tope de 12 000 caracteres (`422` `CONTENT_TOO_LARGE`). Límite global en memoria y una generación a la vez (`409` `GENERATION_IN_PROGRESS`); `429` con `retryAfterSeconds`; `503` si la IA no está disponible. Nada se guarda.
* Pruebas Jest unitarias, del adaptador contra un servidor HTTP falso y e2e. Sin dependencias npm nuevas.

Criterios de KAN-12: 1, 2, 4 a 9, 11, 15 y 16.

### KAN-15 — Interfaz de las sugerencias

Frontend de HU-04.

* Sección de sugerencias **solo en el detalle**: botón para pedirlas, estado de carga, estado vacío (sin lecciones completadas), contenido demasiado grande (explica el motivo, sin recorte), aviso de límite, IA no disponible con los pasos `make ai-setup` y `make start`, generación en curso y error con reintento manual.
* **Límite junto al botón:** «Límite: 10 peticiones de generación por hora.», leído de `GET /suggestions/limit`. Si no se puede obtener, no se muestra. **Sin contador de peticiones restantes.**
* **Al alcanzar el límite**, el aviso habla de peticiones de generación e indica cuánto falta, calculado con `retryAfterSeconds` (por ejemplo «12 min 30 s»).
* Cada idea muestra título, descripción breve, resultado esperado y las lecciones que la respaldan (con su título y el de su bloque), y el aviso de que completar lecciones no demuestra dominio.
* **Las ideas se retiran** cuando cambia el temario o el marcado; si el cambio llega durante la generación, o el backend responde `409` `CONTENT_CHANGED`, se descarta el resultado y se avisa de que se pueden pedir de nuevo.
* Una sola petición a la vez (`aria-disabled`), sin reintento automático, sin ideas parciales y sin guardar nada. El cliente rechaza respuestas con estructura incorrecta como un fallo.
* **Espera propia de esta operación:** `VITE_AI_TIMEOUT_MS` = 315000 (315 s, antes 100 s), acordada el 2026-12-26; los 15 s de HU-01 a HU-03 no cambian. Con el modelo real, una entrada grande tardó 243 s y en otra ejecución 335 s (más que los 300 s del backend, que respondió `502`).
* HU-01 a HU-03 siguen funcionando aunque las sugerencias no estén disponibles.
* Operable con teclado; carga y error con roles de estado. No se declara conformidad de accesibilidad.
* Las tarjetas de «Mis formaciones» **no** cambian.
* Pruebas Vitest con una API falsa y Playwright con un Ollama falso.

Criterios de KAN-12: 1 a 5, 8 a 13 y 16.

### KAN-16 — Verificación E2E, proveedor real y documentación de HU-04

Cierre de HU-04.

* Playwright con un Ollama falso (puerto 11436; nunca el 11434 ni el 11435): pedir, ver ideas con sus citas, error con reintento, vacío, tope, límite, IA no disponible y retirada de las ideas al marcar una lección.
* Contrastar los criterios 1 a 13, 15 y 16 con la evidencia, distinguiendo lo probado con IA simulada o Ollama falso, lo que solo se revisó sin ejecutar (Compose y Makefile) y lo que queda para el criterio 14.
* Actualizar README (incluido que reiniciar el backend borra el contador), `AGENTS.md` y `docs/prd/`.
* **Comprobación con el modelo real (criterio 14, condición de cierre).** Queda **pendiente hasta que el usuario autorice** la descarga de `qwen3:1.7b-q4_K_M` y la primera generación. Hasta entonces la historia **no se da por completada**. En CPU: ideas en español, útiles y con citas válidas; latencia y valor del tiempo de espera; memoria y disco; tasa de respuestas inválidas; que `think: false` funciona; que 12 000 caracteres caben con el *prompt* y la respuesta en `AI_NUM_CTX`; y errores reales.
* **Medir los requisitos estimados** y sustituirlos por los medidos o corregirlos. Mientras tanto figuran como **no verificados**.
* Recoger el resultado y las decisiones para el registro final de IA.

Criterios de KAN-12: 1 a 16.

## Specs vigentes y archivo de OpenSpec

* Specs nuevas de esta historia: [`suggestions`](../../openspec/specs/suggestions/spec.md) (API), [`suggestions-ui`](../../openspec/specs/suggestions-ui/spec.md) (interfaz) y [`local-ai`](../../openspec/specs/local-ai/spec.md) (entorno local de la IA).
* Specs que HU-04 actualizó: [`syllabus-ui`](../../openspec/specs/syllabus-ui/spec.md) y [`progress-ui`](../../openspec/specs/progress-ui/spec.md).
* Cambio archivado: [`2026-12-26-hu-04-suggestions`](../../openspec/changes/archive/2026-12-26-hu-04-suggestions/).

## Observaciones de la instantánea

* **Descripciones de subtareas no actualizadas, conservadas tal cual:** la descripción de KAN-16 conserva su redacción de planificación («Queda **pendiente hasta que el usuario autorice** la descarga…», «Hasta entonces la historia **no se da por completada**»), aunque la comprobación con el modelo real se realizó el 2026-12-26 y las cuatro subtareas están en «Completado». Es lo que dice Jira; el resultado está en KAN-12 (criterio 14 y sección «Medido con el modelo real»). KAN-13 sí fue actualizado y dice «Hecho y validado».
* Los valores de espera, límite y tope son los **iniciales acordados** por el usuario; lo medido con el modelo real está en la descripción de KAN-12.
* Jira no contiene estimaciones, tallas ni story points para esta historia ni sus subtareas, y no se han añadido.
