# Design

## Context

Ver `proposal.md` (motivación) y `specs/` (requisitos). Estado observado el 2026-12-21, solo por lectura del código y de los `.d.ts` instalados; no se ha ejecutado nada para este documento.

**Backend** (`backend/`)
- `FormationsModule` (controlador, servicio, DTO, *guard*, validadores) sobre `PrismaModule`. `configureApp` registra el `ValidationPipe` global (`whitelist`, `forbidNonWhitelisted`, `transform`), CORS con `origin: FRONTEND_ORIGIN` y OpenAPI.
- `CreateFormationRequestGuard` (solo `POST /formations`) exige `application/json`, rechaza claves no previstas y valores objeto o array. Sus claves permitidas están escritas en el propio archivo.
- El DTO define localmente `trim`, `trimToNull`, `NO_LONE_SURROGATES` y `NULL_CHARACTER`; `MaxCodePoints` está en `formations/validators/`.
- Migración única, `create_formations`, con un `CHECK` de nombre no vacío escrito a mano. El esquema solo tiene `Formation`.
- `openapi.ts` fija `additionalProperties: false` solo en `CreateFormationRequest`. `test/openapi.e2e-spec.ts` compara el documento generado, completo, con el bloque OpenAPI de README §4: espera exactamente la ruta `/formations` y cuatro esquemas.
- Las pruebas e2e usan la base de prueba y limpian con `formation.deleteMany()`.

**Frontend** (`frontend/`)
- React 19, React Router 8, `radix-ui` 1.8.1 ya instalado. Componentes de shadcn/ui: `button`, `input`, `label` y `native-select`.
- Cliente HTTP en `src/lib/api/` (`request()` con tiempo límite de 15 s, `ApiError` con cuatro `kind`); solo admite `GET` y `POST`. Hook de datos con `AbortController` en `features/formations/use-formations.ts`.
- El layout lleva el foco a `main h1` al cambiar de ruta. «Mis formaciones» pinta `Sin temario` fijo en cada tarjeta (`formations-page.tsx`), y `formations-page.test.tsx` lo comprueba.
- Playwright arranca su propio backend (3002) y Vite (5174) contra la base de prueba.

## Goals / Non-Goals

**Goals:**
- Cumplir `specs/` con el mínimo de piezas nuevas, siguiendo las capas controlador → servicio → Prisma y las convenciones de HU-01.
- Reutilizar sin duplicar la lógica de seguridad de las entradas (*guard*, recorte, Unicode).
- Que el orden del temario sea siempre coherente, incluso con peticiones simultáneas.

**Non-Goals:**
- Actualizaciones optimistas, biblioteca de estado de servidor o de formularios, arrastrar y soltar, paginación del temario.
- Columnas o endpoints de HU-03 (`completed_at`, avance) y de HU-04.
- Cambiar el comportamiento de `POST /formations`, `GET /formations` ni del límite de 15 s.

## Decisions

### D1. Modelo y migración

| Elemento | Decisión |
|---|---|
| `Block` | `id` (UUID, `gen_random_uuid()`), `formationId` → `formations` con `ON DELETE CASCADE`, `title` `VarChar(200)`, `position` `Int`, `createdAt`, `updatedAt`. Tabla `blocks`; `@@unique([formationId, position])` |
| `Lesson` | `id`, `blockId` → `blocks` con `ON DELETE CASCADE`, `title` `VarChar(200)`, `description` `Text?`, `position`, `createdAt`, `updatedAt`. Tabla `lessons`; `@@unique([blockId, position])` |
| `Formation` | Gana `blocks Block[]`; no cambia su tabla |
| Restricciones a mano | `blocks_title_not_blank_check` y `lessons_title_not_blank_check`, con la misma expresión que `formations_name_not_blank_check`; `blocks_position_check` y `lessons_position_check` (`position >= 0`) |
| Nombres | `@@map`/`@map` en snake_case, como en HU-01 |

- La unicidad compuesta ya sirve de índice para las consultas por padre; no se añaden otros índices.
- **`completed_at` no se crea.** README §3.2 lo describe como parte de `Lesson`, pero sin HU-03 nada lo usa y la spec rechaza `completedAt` como campo no previsto. HU-03 lo añadirá en su migración (columna nula, sin reescribir datos). Alternativa: incluirlo ahora y evitar esa migración, con una columna sin uso.
- Flujo idéntico al de HU-01: `prisma migrate dev --create-only --name create_blocks_and_lessons`, añadir los `CHECK`, revisar el SQL con el usuario, aplicar en desarrollo y, con `DATABASE_URL=$DATABASE_URL_TEST`, en pruebas; después `prisma generate`. No se edita `create_formations`.
- Los `DELETE` de formaciones de las pruebas existentes siguen funcionando: la cascada elimina el temario.

### D2. Contrato HTTP

Rutas planas por identificador; el padre se conoce por el elemento, así que no hace falta anidar ni comprobar cadenas de pertenencia.

| Operación | Ruta | Éxito |
|---|---|---|
| Consultar formación con temario | `GET /formations/:formationId` | 200 |
| Añadir bloque | `POST /formations/:formationId/blocks` | 201 |
| Editar bloque | `PATCH /blocks/:blockId` | 200 |
| Eliminar bloque | `DELETE /blocks/:blockId` | 204 |
| Subir o bajar bloque | `POST /blocks/:blockId/move` | 204 |
| Añadir lección | `POST /blocks/:blockId/lessons` | 201 |
| Editar lección | `PATCH /lessons/:lessonId` | 200 |
| Eliminar lección | `DELETE /lessons/:lessonId` | 204 |
| Subir o bajar lección | `POST /lessons/:lessonId/move` | 204 |

- Cuerpos: bloque `{ title }`; lección `{ title, description? }`; movimiento `{ direction: "UP" | "DOWN" }`. El `title` es obligatorio también al editar, porque la spec rechaza un título ausente; `description` omitida conserva el valor al editar y es `null` al crear.
- Respuestas: bloques `{ id, title, lessons }` y lecciones `{ id, title, description }`, con `select` explícito para no exponer `position` ni fechas. `GET /formations` no cambia ni incluye el temario.
- `:id` se valida con `ParseUUIDPipe({ errorHttpStatusCode: 404 })`: un identificador mal formado es un 404, como pide la spec. La opción existe en el `.d.ts` de Nest; su respuesta real (estado y forma de `ErrorResponse`) se comprobará con una prueba e2e, y de no cumplir se escribe un *pipe* de cuatro líneas.
- Movimiento como acción con `direction` y no como «fijar posición»: la spec rechaza `position` en el cuerpo, la interfaz solo mueve un paso y el servidor no necesita validar saltos arbitrarios. Éxito 204: la interfaz recarga el detalle.
- Alternativas descartadas: rutas anidadas completas (más validación de pertenencia sin beneficio en una app de un usuario); `PUT` de la lista ordenada (reescribe todo el temario y exige reconciliar identificadores).

### D3. Módulos y código compartido

- `FormationsService.findOne` añade la consulta con temario (`include` anidado con `orderBy: position`, una sola consulta lógica) y `FormationsController` el `GET :formationId`.
- Módulo nuevo `src/syllabus/`: `BlocksController`, `LessonsController`, `SyllabusService`, DTO y respuestas para OpenAPI, como indica README §2.3.
- **Se extrae, sin cambiar comportamiento**, lo que ahora es local a HU-01 y el temario necesita: un guard JSON parametrizable por claves permitidas (`CreateFormationRequestGuard` pasa a construirse con él) y las utilidades de texto (`trim`, `trimToNull`, `NO_LONE_SURROGATES`, `NULL_CHARACTER`, `MaxCodePoints`) a `src/common/`. Los tests existentes (`request-checks`, DTO) son la red de seguridad. Alternativa: copiar el guard y los validadores; descartada porque duplicaría la lógica que cierra los casos `__proto__`, objetos anidados y Unicode.
- DTO de título: `@Transform(trim) @IsString @IsNotEmpty @NotContains(NULL) @Matches(NO_LONE_SURROGATES) @MaxCodePoints(200)`. `description`: `@Transform(trimToNull) @IsOptional @IsString @NotContains @Matches`, sin máximo; el tope práctico es el del cuerpo (102400 bytes).
- Errores: se mantiene el formato por defecto de Nest. `NotFoundException`, `ConflictException`.

### D4. Orden: posiciones y concurrencia

- `position` entero, con huecos permitidos. Añadir: `max(position) + 1` entre sus hermanos, o 0 si no hay.
- Subir o bajar intercambia con el hermano contiguo. Como `UNIQUE` no es diferible en Prisma y un intercambio directo viola la restricción, se hace en tres actualizaciones dentro de una transacción: el elemento pasa a `max + 1` (valor libre), el vecino ocupa su posición y el elemento ocupa la del vecino. Sin vecino, `409` sin escribir.
- Todas las escrituras que añaden o mueven bloquean antes la fila del padre en la misma transacción interactiva (`SELECT … FOR UPDATE` con parámetros): la formación para los bloques, el bloque para las lecciones. Sirve además para devolver `404` si el padre no existe. Dos altas o movimientos simultáneos se serializan y no chocan con la unicidad.
- Alternativas: reintentar ante `P2002` (código más largo y 409 espurios); restricciones `DEFERRABLE` escritas a mano (Prisma no las declara y el esquema se desalinea).
- Eliminar no bloquea: no cambia posiciones de otros elementos.
- Ediciones y eliminaciones de un identificador inexistente: error `P2025` de Prisma traducido a `404`. Lo mismo en los movimientos: como eliminar no bloquea al padre, otra petición puede borrar el elemento o su vecino tras leerlos; la transacción se revierte entera y la respuesta es `404` (no `500`).

### D5. OpenAPI y README §4

- Decoradores como en HU-01 (`@ApiSchema` con nombres `CreateBlockRequest`, `UpdateBlockRequest`, `CreateLessonRequest`, `UpdateLessonRequest`, `MoveRequest`, `Block`, `Lesson`, `FormationDetail`), `@ApiConsumes`, y todas las respuestas de la spec. `adjustSchemas` pasa a fijar `additionalProperties: false` en todos los esquemas de petición, no solo en uno.
- **`openapi.e2e-spec.ts` falla al añadir cualquier operación si README §4 no cambia a la vez**, porque compara el documento completo. Por eso el bloque OpenAPI de README §4 se actualiza en la misma tarea que la API (KAN-4), no en la de documentación (KAN-6). La prueba se mantiene tal cual, salvo los recuentos fijos de rutas y esquemas, que son los de README. Alternativa: relajar la prueba a «contiene»; descartada porque pierde la detección de desalineación entre el documento y README §4. Esa comparación es solo documental: no comprueba las respuestas reales, que verifican las pruebas de comportamiento.

### D6. Frontend: rutas y estructura

- Ruta `/formations/:formationId` dentro del layout, con el detalle en `src/features/syllabus/`. Las rutas fijas (`/formations/new`) tienen prioridad sobre las dinámicas en React Router.
- En «Mis formaciones», el nombre de cada tarjeta pasa a ser un `<Link>` al detalle y se elimina el texto «Sin temario». Hay que adaptar `formations-page.test.tsx` y las pruebas e2e que lo mencionen.
- El `<h1>` del detalle es el nombre de la formación (o «Formación no encontrada»); lo recoge el foco del layout al navegar, sin cambios.

| Ubicación | Contenido |
|---|---|
| `src/lib/api/syllabus.ts` | Tipos del contrato, comprobación de estructura de la respuesta y las nueve operaciones |
| `src/lib/api/http.ts` | `request` admite además `PATCH` y `DELETE` |
| `src/features/syllabus/` | Hook del detalle, vistas del temario, formularios en línea, validación de títulos, textos de error |

### D7. Frontend: datos y operaciones

- Hook `useFormationDetail(id)` con estados `loading`, `notFound` (404), `error` y `success`, y recarga. Una respuesta con estructura incompatible es `error`, como en el listado.
- Toda operación correcta se sigue de recargar el detalle (sin actualizaciones optimistas): la interfaz nunca muestra un cambio que el servidor no confirmó, que es lo que pide la spec. Durante la recarga se conservan los datos anteriores para que no parpadee el estado de carga.
- Una sola operación a la vez: mientras hay una pendiente, los controles del temario usan `aria-disabled` y ignoran los clics (con `disabled` perderían el foco). Evita movimientos concurrentes sobre un estado ya antiguo.
- Un fallo muestra un aviso, conserva lo escrito y ofrece volver a cargar el temario; no recarga solo, para no presentar como realizado un cambio incierto. Un `404` en una operación sí recarga y avisa, como pide la spec. El tiempo límite de 15 s del cliente compartido se aplica también aquí; no se añade requisito.
- Los `400` con mensajes del título o la descripción se asignan al campo por su primera palabra, como en HU-01 (D6 de ese diseño), con textos fijos en español.

### D8. Frontend: edición, confirmación, orden y foco

- Formularios en línea, un único formulario abierto a la vez (alta de bloque, alta de lección en un bloque o edición de un elemento). Sin diálogos modales.
- Validación pura de título y descripción (`validate-syllabus.ts`), duplicando deliberadamente las reglas del servidor como en HU-01: `trim`, longitud en puntos de código, U+0000 y suplentes; `noValidate` y sin `maxlength`.
- **Confirmación en línea**, no modal: al pedir eliminar, el elemento muestra un aviso con «Eliminar» y «Cancelar» (en bloques, indicando que se borrarán sus lecciones), con el foco en «Cancelar». Alternativa: `AlertDialog` de Radix (ya instalado con `radix-ui`), con trampa de foco y Escape, pero exige generar el componente con `shadcn add` (consulta un registro externo, riesgo ya anotado en HU-01) y probarlo en jsdom. Es reversible si se prefiere un modal.
- Subir y Bajar son botones con nombre accesible que incluye el elemento («Subir bloque Módulo 1»). En los extremos se deshabilitan; tras mover, el foco permanece en el mismo botón si sigue disponible y, si no, pasa al contrario del mismo elemento. Las claves de lista son los `id`, para que React conserve el elemento.
- Tras eliminar, el foco va al encabezado de la sección que contenía el elemento (el bloque o el nombre de la formación).
- Estado vacío y «Añadir bloque»: el botón del estado vacío abre el mismo formulario de alta que se usa con temario.

### D9. Pruebas

- **Backend unitarias:** DTO de bloque y lección con el mismo `ValidationPipe`, las utilidades extraídas y el guard parametrizable (los casos actuales de `__proto__`, anidados y tipo de contenido se repiten para uno de los nuevos).
- **Backend e2e:** un archivo por área (añadir, validar, editar, mover, eliminar, errores, integridad con SQL directo como en HU-01, CORS de los métodos nuevos, OpenAPI). Se limpian con `formation.deleteMany()`. El movimiento se prueba también con dos peticiones simultáneas.
- **Frontend Vitest:** hook, cliente (los métodos nuevos), validación y vistas con Testing Library; roles, atributos y foco, no el uso real del teclado.
- **Playwright:** una prueba con temario pequeño (2 bloques y 3 lecciones): crear, reordenar, recargar y comprobar el orden; más el estado vacío, «no encontrada» y una eliminación con cancelación. La formación de partida se crea llamando a la API. Los 5 bloques y 20 lecciones son una comprobación manual de ejemplo, no una prueba ni un límite.
- Prisma: tras aplicar la migración, una segunda `migrate dev --create-only` debe salir vacía (los `CHECK` no se pierden); se retira sin aplicar, como en HU-01.

## Risks / Trade-offs

- [`ParseUUIDPipe` no responde 404 con el formato esperado] → Prueba e2e desde el principio; *pipe* propio si no.
- [El movimiento en tres escrituras deja un estado intermedio si falla] → Una sola transacción; en caso de error se revierte entera.
- [El bloqueo de fila serializa operaciones del mismo padre] → Aceptado: un usuario y temarios pequeños.
- [Recargar todo el detalle tras cada operación] → Un temario de cientos de lecciones se pide y se pinta completo en cada cambio; sin paginación en el MVP. Se mide si ocurre.
- [Una operación incierta (tiempo límite) pudo aplicarse] → El aviso lo dice y ofrece recargar; no se reenvía sola.
- [Extraer el guard y las utilidades de HU-01 puede romper su comportamiento] → Cambio sin lógica nueva, protegido por los tests de HU-01, que deben pasar sin modificar sus casos.
- [`description` sin máximo] → Solo la limita el tamaño del cuerpo (100 KiB); se acepta hasta que se decida un tope.
- [`@@unique` y el intercambio de posiciones dependen de que `max + 1` esté libre] → Garantizado por el bloqueo del padre.
- [Confirmación en línea menos conspicua que un modal] → Texto explícito y foco en «Cancelar»; reversible.
- [`openapi.e2e-spec` y README §4 deben cambiar juntos] → Una sola tarea (KAN-4).
- [Las pruebas actuales del listado y Playwright esperan «Sin temario»] → Se actualizan en la tarea de la interfaz.
- [No se comprueba con lectores de pantalla ni más navegadores que Chromium] → Pendiente registrado, igual que en HU-01.

## Migration Plan

1. Con `db` y `db-test` levantados, generar la migración sin aplicarla, añadir los cuatro `CHECK` y revisar el SQL con el usuario.
2. Aplicar en desarrollo y en pruebas; `prisma generate`.
3. Reversión o corrección: como en HU-01. Sin aplicar, se edita o descarta el borrador; aplicada en alguna base, no se edita ni se borra, y se crea una migración nueva que corrija o revierta (si elimina tablas o datos, requiere autorización). Si Prisma propone un *reset*, no se acepta sin permiso expreso.
4. Orden de despliegue local: migración, backend, frontend. El frontend nuevo requiere el backend nuevo; el backend nuevo es compatible con el frontend anterior.

## Open Questions

Se pueden resolver más adelante sin cambiar las specs ni el enfoque:

- Textos exactos en español de los avisos y los botones del temario.
- Si, tras eliminar un elemento, el foco debe ir al encabezado de la sección o al elemento vecino (se decide al probar con teclado).
