# Proposal

## Why

Con HU-02 y HU-03 el usuario ya organiza el temario y marca lo que completa, pero Nivelia todavía no cierra el verbo «Aplicar» del producto: sugerir proyectos de práctica y explicar qué lecciones completadas respaldan cada idea. HU-04 (Jira KAN-12, README §1.2 y §5; PRD) lo añade con IA. El usuario eligió **Ollama local en Docker** con **Qwen3 1.7B cuantizado** como candidato inicial, de modo que los datos de las lecciones no salen de la máquina y no hay clave ni coste monetario.

Los criterios vigentes son los dieciséis de KAN-12, que sustituyen a los seis de README §5 (§5 pasa a recogerlos, como se hizo con KAN-2 y KAN-7).

## What Changes

- **Pedir sugerencias.** En el detalle de una formación, una acción pide ideas de proyecto (de 1 a 3 en el contrato; a la IA se le pide **una sola idea breve** desde el 2026-12-26 para acotar el tiempo de generación). Cada idea tiene título, descripción breve, **resultado esperado** y las lecciones completadas que la respaldan (con su título y el de su bloque). Junto a ellas se muestra el aviso de que completar lecciones no demuestra dominio. Las sugerencias no se guardan.
- **Citas comprobadas.** El backend traduce las citas de la IA a lecciones reales mediante **referencias temporales por petición** y rechaza lo que no cuadre: una referencia desconocida, de una lección no enviada o repetida dentro de una misma idea. Una misma lección puede respaldar varias ideas.
- **Respuesta inválida o fallo.** Un fallo, un tiempo de espera o una respuesta inválida se tratan igual: mensaje de error con reintento **manual**, sin reintento automático y **sin ideas parciales**. Una respuesta inválida se descarta entera.
- **Sin lecciones completadas.** No se llama a la IA y se explica qué falta (añadir temario, si no lo hay, y marcar al menos una lección).
- **Datos enviados.** De cada lección completada: título, descripción (si la tiene) y título de su bloque; de la formación: nombre, tipo y categoría. Nunca institución, URL, lecciones pendientes, fechas ni identificadores reales.
- **Tope de contenido enviado.** El contenido enviado a la IA no puede superar **12 000 caracteres** (configurable). Si lo supera, el sistema explica el motivo, **no llama al modelo, no consume límite y no recorta nada**. Si cabe con el *prompt* y la respuesta esperada se verifica en la prueba real (criterio 14).
- **Las ideas siguen al temario.** Si el temario o el marcado de lecciones de esa formación cambian, las sugerencias visibles se retiran (también si cambian mientras se generan).
- **Límite y concurrencia.** Un límite de **10 peticiones de generación por hora**, globales y en memoria (**reiniciar el backend borra el contador**), y una sola generación a la vez en el backend. Cuentan las peticiones que llegan al proveedor, aunque fallen; no cuentan la IA no disponible, la ausencia de lecciones completadas, el contenido demasiado grande ni los rechazos previos a la llamada. El aviso del límite habla de **peticiones**, no de ideas.
- **IA local aislada.** Un servicio de Ollama en Compose (solo 127.0.0.1, **puerto local 11435 configurable**, volumen para los modelos, CPU, bajo el perfil `ai`), `make ai-setup` (prepara y descarga el modelo si falta) y `make start` (conserva su arranque, levanta Ollama ya preparado sin descargar nada y no falla si la IA no está lista). No se usa ni se detiene el Ollama del propio equipo, que ocupa el 11434. Sin Ollama o sin el modelo, solo las sugerencias quedan indisponibles, con un mensaje y los pasos de preparación; HU-01 a HU-03 siguen funcionando y el backend arranca igual.
- **API.** Una operación nueva, `POST /formations/{formationId}/suggestions`, y una de solo lectura, `GET /suggestions/limit`, que publica el máximo y la ventana configurados (sin contador de restantes). Su contrato se define en los requisitos y se incorpora a README §4 y a OpenAPI.
- **Límite visible.** Junto al botón se informa del límite configurado («Límite: 10 peticiones de generación por hora.»). Al alcanzarlo, el aviso dice cuánto falta para volver a intentarlo, calculado con `retryAfterSeconds`. No hay contador de peticiones restantes.
- **Datos.** Sin tablas, columnas ni migraciones.
- **Pruebas.** Con una **IA simulada** y con un **servidor Ollama falso** (sin red real): Jest, Vitest y Playwright. La comprobación con el modelo real es la condición de cierre (criterio 14) y **no forma parte de esta propuesta**: no se descarga ningún modelo ni se hace ninguna llamada real.

### Comprobado en la documentación oficial (2026-12-26)

- **Licencia de Qwen3-1.7B: Apache 2.0** (metadatos de Hugging Face `Qwen/Qwen3-1.7B` y el archivo de licencia de la biblioteca de Ollama, `qwen3:1.7b`).
- **Razonamiento:** la API de chat admite `think` (`false` pide no devolver razonamiento; los modelos que no pueden desactivarlo usan su nivel más bajo) y devuelve el razonamiento en `message.thinking`, aparte de `message.content`. La página de documentación no lista Qwen3; la biblioteca de Ollama lo etiqueta como modelo con razonamiento. Si `think: false` funciona con este modelo y esta versión **se comprueba en la prueba real**.
- **Contexto:** el valor por defecto de Ollama depende de la VRAM: **4k tokens** por debajo de 24 GiB. Se cambia con `OLLAMA_CONTEXT_LENGTH` en el servidor o con `options.num_ctx` por petición (aparece en un ejemplo de la documentación de la API). **No está documentado qué ocurre si el texto supera el contexto** (truncado u otro comportamiento): por eso el adaptador fija `num_ctx` y el tope de caracteres no se deja al contexto por defecto.
- **Salida estructurada:** `format` admite un esquema JSON en `/api/chat`.
- **Docker:** CPU sin opciones especiales, puerto 11434 del contenedor y modelos en `/root/.ollama`. Última versión estable en Docker Hub: **`ollama/ollama:0.40.26`** (2026-12-24); su tamaño listado es de 3,5 GB.
- **No documentado:** el cuerpo y el estado de error de Ollama cuando falta el modelo (el adaptador trata `404` como «modelo ausente» por convención, sin respaldo en la documentación; se verifica en la prueba real).

### Requisitos estimados (medidos después, el 2026-12-26: ver README §2.6)

> **Actualización tras la comprobación con el modelo real:** el disco real es de 8,65 GB de imagen y 1,3 GB de modelos; la memoria, de 2,7 a 3,2 GiB con el modelo cargado; y la latencia, de 67 a 79 s con entradas pequeñas y 243 s con una de 11 898 caracteres, de modo que **los 90 s iniciales no bastaban**; el usuario acordó 300 s y 315 s, y con ellos la misma entrada tardó 243 s y en otra ejecución 335 s. Lo que sigue es lo que se estimó antes de medir.

### (estimación previa, no medida) Requisitos estimados

Los siguientes valores son estimaciones para planificar, **no resultados**. Se miden en la comprobación con el modelo real (KAN-16, criterio 14) y la documentación los marca como no verificados hasta entonces.

- Disco: ~1,4 GB del modelo y la imagen de Ollama (3,5 GB según Docker Hub; el uso real en disco no está medido).
- Memoria: del orden de 2 a 3 GB con el modelo cargado, y más con un contexto de 8192 tokens (sin respaldo medido).
- Latencia en CPU: decenas de segundos por petición, con una primera petición más lenta mientras se carga el modelo (sin respaldo medido).
- Caben o no 12 000 caracteres más el *prompt* y la respuesta en `AI_NUM_CTX` = 8192 tokens: sin medir.
- Calidad: un modelo de 1,7B puede devolver JSON inválido, citas erróneas o ideas pobres; al descartarse entera una respuesta inválida, la tasa de fallos puede ser alta.

### Dentro y fuera de HU-04

Queda fuera de HU-04 (KAN-12):

- Historial de sugerencias y sugerencias que combinen varias formaciones.
- Reintentos automáticos.
- Nivel o tiempo estimado de los proyectos.
- Aceleración por GPU (la primera verificación es en CPU).
- Proveedores de IA en la nube y claves de API.
- Recortar o resumir el contenido que supera el tope.
- Sugerencias o acciones de sugerencias en las tarjetas de «Mis formaciones».

Estas exclusiones delimitan la historia; no fijan por sí solas qué queda fuera del MVP.

## Capabilities

### New Capabilities

- `suggestions`: la operación de la API que genera de 1 a 3 ideas de proyecto a partir de las lecciones completadas de una formación, los datos que se envían a la IA y su tope, la validación y el descarte entero de una respuesta inválida, el límite de peticiones y su conteo, la generación única, los errores y la ausencia de persistencia.
- `suggestions-ui`: la sección de sugerencias del detalle: pedirlas, estado de carga, ideas con sus citas y el aviso, estado vacío, contenido demasiado grande, límite, IA no disponible, error con reintento manual, una sola petición a la vez, retirada de las ideas cuando cambia el temario o el marcado, teclado y roles de estado.
- `local-ai`: el entorno local de la IA: servicio de Ollama en Compose solo local, en un puerto configurable distinto del 11434, con volumen, `make ai-setup`, la integración con `make start` y el aislamiento cuando la IA no está lista.

### Modified Capabilities

- `syllabus-ui`: el detalle deja de prohibir las sugerencias y las admite según `suggestions-ui`; sigue sin mostrarlas hasta que el usuario las pide.
- `progress-ui`: el escenario «Sin sugerencias» del detalle deja de exigir que no haya ninguna sección de sugerencias.

`formation-registry-ui` **no** se modifica: las tarjetas de «Mis formaciones» siguen sin mostrar sugerencias ni acciones de sugerencias.

## Impact

- **API:** una operación nueva y sus errores (`404`, `422` con dos motivos, `409`, `429`, `503`, `502`) y una consulta del límite configurado. Se documenta en OpenAPI y en README §4.
- **Datos:** ninguno. No hay migración.
- **Código:** `backend/src/` (módulo `suggestions/`), `frontend/src/lib/api/` y `frontend/src/features/` (sección de sugerencias integrada en el detalle), `docker-compose.yml`, `Makefile`, `.env.example`, `backend/.env.example` y `frontend/.env.example`, y las pruebas.
- **Configuración nueva:** `AI_BASE_URL`, `AI_MODEL`, `AI_TIMEOUT_MS`, `AI_RATE_LIMIT_MAX`, `AI_RATE_LIMIT_WINDOW_MS`, `AI_MAX_INPUT_CHARS`, `AI_NUM_CTX` y `VITE_AI_TIMEOUT_MS` (aplicación) y `OLLAMA_PORT` (Compose), con los valores acordados de más abajo.
- **Dependencias:** ninguna nueva de npm (el adaptador usa `fetch`). La imagen de Ollama de Docker es una dependencia de ejecución local.
- **Documentación:** `readme.md` (§1.2, §1.3, §1.4, §2.2, §2.5, §2.6, §4 y §5), `AGENTS.md`, `docs/prd/` y el registro final de IA (KAN-16).
- **Specs vigentes en conflicto:** `syllabus-ui` («MUST NOT mostrar sugerencias») y `progress-ui` («no hay ninguna sección de sugerencias») se contradicen con HU-04 y se modifican de forma expresa en este cambio.

## Decisiones

**Resueltas por el usuario (2026-12-26, KAN-12).**

1. Datos enviados a la IA (1A), contenido de una idea con resultado esperado (2B) y tratamiento de los fallos (3C).
2. La respuesta inválida se descarta entera, sin ideas parciales ni reintentos automáticos.
3. Una lección puede respaldar varias ideas; las referencias duplicadas se rechazan solo dentro de una misma idea.
4. Cuentan para el límite las peticiones que llegan al proveedor, aunque fallen.
5. Las referencias temporales se definen en el diseño. Las sugerencias solo van en el detalle.
6. Proveedor: Ollama local en Docker, Qwen3 1.7B cuantizado; Compose solo local con volumen; `make ai-setup`; `make start` sin descargas y sin fallar; aislamiento de HU-01 a HU-03; primera verificación en CPU; GPU fuera de esta entrega.
7. **Valores aceptados:** modelo `qwen3:1.7b-q4_K_M`; espera de **300 s en el backend** y **315 s en el navegador** (cambiados el 2026-12-26 desde los 90 s y 100 s iniciales tras la comprobación con el modelo real; son valores iniciales); 10 peticiones de generación por hora, globales y en memoria. El aviso habla de peticiones y se documenta que reiniciar el backend borra el contador.
8. **Aceptado:** una generación simultánea en el backend, el perfil `ai` de Compose y las pruebas sin red con un servidor Ollama falso.
9. **Ajustes:** puerto local 11435 configurable para el contenedor (el 11434 está ocupado por el Ollama del propio equipo, que no se detiene); tope inicial de 12 000 caracteres configurable (sin llamar, sin consumir límite y sin recortar); las sugerencias visibles se retiran cuando cambia el temario o el marcado de la formación.

**Decisiones de implementación derivadas (se avisa de ellas).**

- El tope se mide en puntos de código Unicode del texto enviado como contenido de la formación y de las lecciones; el *prompt* del sistema y el esquema no cuentan. El motivo se distingue del de «sin lecciones completadas» con un campo `reason` en el `422` (`NO_COMPLETED_LESSONS` o `CONTENT_TOO_LARGE`).
- `AI_NUM_CTX` (por defecto 8192) fija el contexto por petición, porque el predeterminado de Ollama es de 4k tokens. **8192 es una estimación sin medir.**
- El adaptador envía `think: false`, parámetro documentado; si funciona con este modelo se comprueba en el criterio 14.
- El `429` solo informa del tiempo restante (`retryAfterSeconds`). El máximo y la ventana se publican aparte, con `GET /suggestions/limit` (solicitado por el usuario el 2026-12-26 para mostrarlos junto al botón); la interfaz no calcula ni muestra peticiones restantes.
- Las ideas se retiran al cambiar lo que muestra el detalle (el temario o el marcado), no por cada operación; una operación rechazada o que no cambia nada no las retira. Si el cambio llega mientras se generan, el resultado se descarta al llegar y se avisa.

**Pendientes (se resuelven fuera de este cambio).**

- La descarga del modelo y la primera llamada real las autoriza el usuario para el criterio 14.
- Presupuesto: sin coste monetario; el presupuesto de recursos del equipo se fija cuando se midan.
