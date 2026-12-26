# Design

## Context

Ver `proposal.md` (motivación) y `specs/` (requisitos). Estado observado el 2026-12-26 por lectura del código y de las specs vigentes; no se ha ejecutado nada para este documento.

**Backend** (`backend/`)
- `SyllabusModule` (bloques y lecciones) y `FormationsModule`. `lessonSelect` expone `id`, `title` y `description` y se devuelve tal cual desde las altas, las ediciones y `FormationsService.findOne`. La API no expone `position`.
- `FormationsService.findAll` devuelve las formaciones sin temario; `findOne` incluye los bloques y las lecciones ordenados por `position`.
- `createJsonRequestGuard(allowedKeys)` (`common/`) ya impone solo JSON, claves permitidas y 413. Los DTO usan `ValidationPipe` global sin convertir tipos. Las eliminaciones concurrentes se resuelven con P2025 → 404 (`rethrowAsNotFound`).
- `Lesson` no tiene columna de estado. README §3.2 prevé `completed_at` (`NULL` = pendiente); la spec `syllabus` rechaza `completedAt` en altas y ediciones.
- `openapi.ts` fija `FORMATION_SCHEMAS`; `test/openapi.e2e-spec.ts` compara el documento generado, completo, con el bloque OpenAPI de README §4 (8 rutas y 12 esquemas hoy) y detecta solo desalineación documental.

**Frontend** (`frontend/`)
- `syllabus.ts` (cliente): `send(method, path, success, body)` con `POST`/`PATCH`/`DELETE`; un `4xx` es `rejected` y cualquier otra cosa `uncertain` (incluidos los `5xx`). `parseFormationDetail` y `parseFormationList` tratan una estructura inesperada como `invalid`.
- `syllabus-errors.ts` ya distingue `rejected`, `uncertain` y `stale` (404/409), con `UNCERTAIN_MESSAGE` («No sabemos si el cambio se guardó…»). `syllabus-editor.tsx` ejecuta cada operación con una sola a la vez (`busyRef`, `aria-disabled`), recarga el detalle tras cada éxito, no recarga tras un fallo incierto y ofrece volver a cargar.
- «Mis formaciones» pide el listado al entrar. La tarjeta no muestra nada del temario (HU-02).
- Pruebas: Vitest con `src/test/syllabus-fake-api.ts`, Playwright con su backend (3002) y Vite (5174).

## Goals / Non-Goals

**Goals:**
- Cumplir `specs/` con el mínimo de piezas nuevas: una columna, una operación, una función de cálculo y un control por lección.
- Una sola implementación del cálculo del avance y de la próxima lección, usada por el detalle y por el listado, para que coincidan.
- Reutilizar sin duplicar las reglas de HU-02: una operación a la vez, recarga tras el éxito, tratamiento de errores inciertos.

**Non-Goals:**
- Fecha de completado visible, historial, estadísticas, marcado de un bloque entero y sincronización con plataformas.
- Cambios en la edición del temario ni en el `POST /formations`.
- Cambios optimistas, caché de servidor o paginación del listado.
- Sugerencias (HU-04).

## Decisions

### D1. Una columna aditiva y una migración revisable

`Lesson.completedAt DateTime? @map("completed_at") @db.Timestamptz(3)` (mismo tipo que `createdAt`). La migración es un `ALTER TABLE "lessons" ADD COLUMN "completed_at" TIMESTAMPTZ(3);` sin valor por defecto ni `CHECK`: las filas existentes quedan en `NULL`, es decir, pendientes (spec: «Lecciones existentes»). Se genera con `--create-only`, se presenta el SQL al usuario y solo entonces se aplica en desarrollo y en pruebas, sin *reset*. Revertirla exigiría una migración nueva; no se edita ninguna aplicada.

Alternativa descartada: un booleano `completed`. Pierde la fecha, que README §3.2 prevé, y no ahorra nada.

### D2. Una operación propia: `PUT /lessons/{lessonId}/completion`

Cuerpo `{ "completed": boolean }`, respuesta `200` con la lección. Es idempotente: repetir el mismo valor devuelve `200`.

- **Por qué no `PATCH /lessons/{id}`:** el `PATCH` de edición exige `title`, rechaza claves no previstas (`completedAt` incluido, por spec) y su semántica es editar el contenido; mezclar estados lo complicaría y obligaría a cambiar una spec que no hay motivo para tocar.
- **Por qué no dos rutas (`/complete` y `/uncomplete`):** duplican la validación y no son idempotentes de forma natural.
- Un `ProgressModule` con controlador y servicio, un *guard* `createJsonRequestGuard(['completed'])` y un DTO con `@IsBoolean()` sin conversión. Reutiliza `IdParam('lessonId')` (404 con formato no UUID) y `ApiErrors(400, 404, 413, 415, 500)`.
- **Marcar** conserva la fecha original si ya estaba completada: `updateMany({ where: { id, completedAt: null }, data: { completedAt: ahora } })` y después se lee la lección; si no existe, 404. **Desmarcar** usa `update` con `completedAt: null` y P2025 → 404. Si otra petición borra la lección entre medias, la lectura devuelve nada y la respuesta es 404, no 500. No hay bloqueo de filas: no se tocan posiciones.

### D3. Cálculo único en una función pura

`summarizeProgress(blocks)` en `backend/src/progress/progress.calculator.ts` recibe los bloques con sus lecciones ya ordenadas (`id`, `title`, `completedAt`) y devuelve `{ progress, nextLesson }`:

- `totalLessons` y `completedLessons` se cuentan; `percentage` = `Math.floor((completed * 100) / total)` con enteros (exacto en todo el rango práctico) o `null` si `total` es 0.
- `nextLesson` es la primera lección con `completedAt === null` recorriendo los bloques y sus lecciones en orden, con `blockId` y `blockTitle`; `null` si no hay ninguna.

`FormationsService.findOne` y `findAll` la usan. No depende de Nest ni de Prisma: se prueba con pruebas unitarias exhaustivas (0 de N, 1 de 3, 2 de 3, 4 de 10, 199 de 200, todas, bloques vacíos, pendiente tras completadas, bloque vacío antes de otro).

Alternativas descartadas: una consulta SQL agregada (duplicaría la regla en SQL y haría falta otra para «la próxima»); guardar el porcentaje en una columna (README §3.2 pide calcularlo al consultar y obligaría a mantenerlo en cada alta, baja y movimiento).

**Coste.** `findAll` pasa a leer, por formación, sus bloques y lecciones (solo `id`, `title`, `completedAt` y el título del bloque), sin paginación. Para el MVP de un usuario es aceptable; se menciona en Riesgos.

### D4. Contrato de las respuestas

| Respuesta | Cambio |
|---|---|
| Lección (alta, edición, marcado, detalle) | `completed: boolean` (nunca la fecha) |
| `GET /formations/{id}` | `+ progress`, `+ nextLesson` |
| `GET /formations` | cada elemento `+ progress`, `+ nextLesson`; sigue sin `blocks` |
| `POST /formations` | sin cambios (`Formation` de ocho campos) |
| `progress` | `{ totalLessons: int, completedLessons: int, percentage: int \| null }` |
| `nextLesson` | `{ id, title, blockId, blockTitle } \| null` |

`lessonSelect` añade `completedAt` y un convertidor `toLessonView` produce `{ id, title, description, completed }`; se aplica en las cuatro salidas de lecciones y en los bloques que las contienen (`blockSelect`). No se usa una extensión de resultados de Prisma para un solo campo derivado. En OpenAPI aparecen los esquemas nuevos `Progress`, `NextLesson` y `FormationListItem`; `LessonResponse` y `FormationDetail` los incorporan. README §4 se regenera desde el documento real, como en HU-02, y los recuentos de `openapi.e2e-spec.ts` se actualizan en la misma tarea.

### D5. Frontend: un control, la misma máquina de operaciones

- **Cliente:** `setLessonCompleted(lessonId, completed)` con `send('PUT', …, 200, { completed })` (se amplía el tipo de método). Reutiliza la clasificación existente: `4xx` rechazo, el resto incierto.
- **Estado de las operaciones:** marcar pasa por el mismo `run` que las demás operaciones del temario (`busyRef`, `aria-disabled`, recarga tras el éxito, sin recarga tras un fallo incierto). No se crea otro mecanismo.
- **Mensajes:** el resultado incierto reutiliza `UNCERTAIN_MESSAGE` y su acción de volver a cargar. Para un rechazo `4xx` distinto de 404 se añade un mensaje propio («No se pudo cambiar el estado de la lección. El cambio no se aplicó.»), porque el genérico dice «Revisa los datos», que no aplica a un interruptor. El `404` conserva el tratamiento de HU-02 (aviso y recarga). Los textos de los avisos de resultado incierto no deben afirmar que no se guardó.
- **Control:** un `<button>` con `aria-pressed`, un símbolo y el texto visible constante «Completada», con un `aria-label` explícito `Completada: {título}`. El nombre accesible empieza por el texto visible e identifica la lección. Se fija con `aria-label` y no con un `span` solo para lectores de pantalla porque, al probarlo en Chromium, el nombre calculado del contenido salió como «Completada : Lección A» (con un espacio que jsdom no reproduce). El estado lo transmite `aria-pressed` y el nombre no cambia con él, para no anunciarlo dos veces. El símbolo cambia entre casilla marcada y vacía, y un texto visible «Completada» / «Pendiente», fuera del botón y oculto a los lectores de pantalla (`aria-hidden`), muestra el estado a quien no depende del color. Un `button` responde a Intro y a Espacio; una casilla nativa solo a Espacio. Tras la operación el control sigue montado (el detalle conserva los datos anteriores durante la recarga) y mantiene el foco; si no fuera así, se restaura con el mecanismo `pendingFocus` existente.
- **Avance:** el detalle muestra «N %» y una barra (`div` con `role="progressbar"`, `aria-valuenow`, `aria-valuemin` y `aria-valuemax`; sin dependencias nuevas), o «Sin temario» y ninguna barra si `percentage` es `null`. La próxima lección se muestra como texto: «Próxima lección: {título} · {bloque}». La tarjeta del listado muestra «N %» o «Sin temario» y la misma línea de próxima lección, sin barra y sin enlace propio.
- **Estructura:** `parseLesson`, `parseFormationDetail` y `parseFormation` exigen los campos nuevos; si faltan o no tienen el tipo esperado, `invalid` y el error ya definido. El tipo del listado pasa a incluir `progress` y `nextLesson`. Además, `parseProgress` y `parseProgressSummary` rechazan como `invalid` una respuesta incoherente con el cálculo del contrato: más completadas que el total, un `percentage` distinto de `floor(completadas × 100 / total)` (o no nulo con total 0), o una `nextLesson` cuando todas están completadas o no hay lecciones. No se comprueba la combinación contraria (sin próxima lección aunque queden pendientes) y la interfaz no corrige ni recalcula nada.

### D6. Pruebas

- **Backend:** unitarias de `summarizeProgress` y del DTO/guard del marcado; e2e (`progress-*.e2e-spec.ts`): marcar, desmarcar, idempotencia, persistencia con otra instancia, 400/413/415/404, carrera «borrar durante el marcado» con el mismo patrón de `syllabus-races`, efecto de borrar, mover y editar, avance y próxima lección en detalle y en listado (incluido el mismo valor en ambos), migración (existentes pendientes, `completed_at` por defecto `NULL`, sin columna de porcentaje) y CORS con `PUT`. Se adaptan las pruebas de HU-02 que comparan la forma exacta de una lección o de un elemento del listado.
- **Frontend:** Vitest del cliente (método, ruta, cuerpo, 200, 4xx, 404, 5xx como incierto, tiempo límite, estructura incompatible), del detalle y del listado, con la API falsa ampliada para devolver `completed`, `progress` y `nextLesson`. Se adaptan las pruebas de HU-01 y HU-02 que comprueban la ausencia de avance o de «Sin temario».
- **Playwright:** formación con temario pequeño creado por la API: marcar, recargar, desmarcar, 0 de N, 100 % y «Sin temario», y el avance en el listado y en el detalle.
- **No se comprueba:** lectores de pantalla, navegadores distintos de Chromium ni conformidad de accesibilidad; se registra como limitación.

### D7. Documentación

README §1.3, §1.4, §2.3, §2.6, §3.2 (se retira «No existe todavía»), §4 y §5 (los 13 criterios de KAN-7 en lugar de los siete de la Entrega 1), `AGENTS.md`, `docs/prd/alcance-mvp.md` y `nivelia-mvp.md`. El registro final de IA (`prompts.md`) no se edita en este cambio: el usuario lo resumirá al final.

## Risks / Trade-offs

- [El listado lee todas las lecciones de todas las formaciones] → Solo lee tres campos y el título del bloque, sin paginación por acuerdo del MVP. Se mide si ocurre y se pasaría a una consulta agregada manteniendo `summarizeProgress` como referencia de las pruebas.
- [La API falsa del frontend duplica el cálculo] → Las pruebas del backend son la referencia del cálculo; la API falsa solo debe ser lo bastante fiel para las pruebas de la interfaz y no se usa para afirmar el cálculo.
- [Dos fuentes de verdad del avance (detalle y listado)] → Ambos usan `summarizeProgress` y una prueba e2e compara los dos con los mismos datos.
- [Una operación incierta pudo aplicarse] → Aviso con opción de recargar; no se reenvía sola ni se afirma que no se guardó (spec `progress-ui`).
- [Un texto de estado visible fuera del botón («Pendiente») no forma parte de su nombre] → El texto visible del botón es «Completada» y está en su nombre; el estado lo comunica `aria-pressed`. Se registra como límite que no se ha probado con lectores de pantalla, y no se afirma conformidad de accesibilidad.
- [Las specs vigentes `syllabus-ui` y `formation-registry-ui` se modifican] → Es intencionado y está en los deltas; las pruebas que comprobaban la ausencia de avance o de «Sin temario» se cambian de forma explícita, no se borran en silencio.
- [Marcar y borrar a la vez] → 404 en lugar de 500, con prueba determinista como en HU-02.

## Migration Plan

1. Generar la migración con `--create-only` y revisar el SQL con el usuario.
2. Aplicarla en desarrollo y, con `DATABASE_URL=$DATABASE_URL_TEST`, en pruebas; ejecutar `npx prisma generate`; comprobar `migrate status` en ambas.
3. Las lecciones existentes quedan pendientes. No hay datos que migrar.
4. Marcha atrás: una migración nueva que elimine la columna; no se edita una aplicada ni se hace *reset*.
