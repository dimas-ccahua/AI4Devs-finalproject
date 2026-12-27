# CLAUDE.md

Instrucciones para trabajar en Nivelia con Claude Code.

## Estado del repositorio

Nivelia es el proyecto final de AI4Devs. Permite registrar formaciones,
organizar temarios, seguir el avance y recibir sugerencias de proyectos
de práctica con IA.

La Entrega 1 contiene la documentación del producto. El scaffolding de
`frontend/` y `backend/` y el entorno de base de datos (Docker Compose
con PostgreSQL 18, Prisma 7, `PrismaModule` y `.env.example`) existen (ver
«Comandos comprobados»). El backend de HU-01 está implementado (modelo
`Formation`, migración `create_formations`, `POST` y `GET /formations` y
OpenAPI en `/docs`). El frontend de HU-01 está implementado («Mis formaciones» y
«Añadir formación»). Su spec vigente es
`openspec/specs/formation-registry-ui/spec.md` y su cambio está archivado en
`openspec/changes/archive/2026-12-03-hu-01-frontend-formations/`.

HU-02 (organizar el temario, Jira KAN-2) está implementada y probada con
pruebas automáticas: modelos `Block` y `Lesson` (migración
`create_blocks_and_lessons`), módulo `backend/src/syllabus/`, `GET
/formations/:formationId` y el detalle `/formations/:formationId` con el
temario editable en `frontend/src/features/syllabus/`. El usuario la comprobó
manualmente el 2026-12-26 (crear, editar y eliminar bloques y lecciones;
reordenar y conservar el orden; cancelar borrados; crear solo con teclado; no
probó 5 bloques y 20 lecciones ni «no encontrada»; esa comprobación fue anterior a
las correcciones de la revisión adversarial y no se ha repetido) y el usuario la
**aprobó el 2026-12-26** con la evidencia y las limitaciones documentadas. KAN-2 y
KAN-3 a KAN-6 están en «Completado» en Jira. Su cambio de OpenSpec está archivado
en `openspec/changes/archive/2026-12-26-hu-02-syllabus/` y sus specs están
sincronizadas en `openspec/specs/`: `syllabus` y `syllabus-ui` (nuevas),
`formation-registry` (con la consulta de una formación con su temario) y
`formation-registry-ui` (que ya no exige «Sin temario»). HU-03 volvió a
mostrar «Sin temario», pero solo como estado del avance de una formación sin
lecciones.

HU-03 (marcar lecciones y consultar el avance, Jira KAN-7, con subtareas KAN-8 a
KAN-11) está **implementada, probada con pruebas automáticas, comprobada manualmente
y aprobada por el usuario el 2026-12-26** con las limitaciones documentadas: columna
`lessons.completed_at` (migración `add_lesson_completed_at`), módulo
`backend/src/progress/` (`PUT /lessons/{lessonId}/completion` y el cálculo del avance),
`progress` y `nextLesson` en `GET /formations` y en `GET /formations/:formationId`, y
el marcado, el avance y la próxima lección en `frontend/src/features/syllabus/` y
`frontend/src/features/progress/`. «Probada con pruebas automáticas» no significa que
cada criterio tenga prueba en todas las capas: el alcance real de las verificaciones
(qué se probó, dónde y qué no) está en README §2.6, «Verificación de HU-03». El usuario la comprobó manualmente el 2026-12-26
(marcar y desmarcar, próxima lección, persistencia tras F5, 100 %, coincidencia entre
detalle y listado, y Intro y Espacio; todo funcionó; **no** probó «Sin temario», el
recálculo al borrar ni el aviso de resultado incierto; esa comprobación fue anterior a
la corrección del hallazgo 2 de la revisión adversarial y no se repitió). Una revisión
adversarial de solo lectura no halló incumplimientos (README §2.6). KAN-7 y KAN-8 a
KAN-11 están en «Completado» en Jira, y la aprobación consta en un comentario de KAN-7.
Su cambio de OpenSpec está archivado en
`openspec/changes/archive/2026-12-26-hu-03-progress/` y sus specs están sincronizadas
en `openspec/specs/`: `progress` y `progress-ui` (nuevas), `formation-registry`,
`syllabus`, `syllabus-ui` y `formation-registry-ui` (actualizadas). No cambies estados
en Jira sin que el usuario lo pida.

HU-04 (sugerencias con IA local, Jira KAN-12 con subtareas KAN-13 a KAN-16) está
**implementada y aprobada por el usuario el 2026-12-26** para la entrega local, con la
evidencia y las limitaciones de README §2.6, y «Completado» en Jira. Módulo
`backend/src/suggestions/`, `frontend/src/features/suggestions/` y servicio `ollama` de
Compose (perfil `ai`). Su cambio de OpenSpec está archivado en
`openspec/changes/archive/2026-12-26-hu-04-suggestions/` y sus specs sincronizadas
(`suggestions`, `suggestions-ui` y `local-ai`; `syllabus-ui` y `progress-ui` actualizadas).

OpenSpec (CLI 2.1.1) está inicializado: existe `openspec/config.yaml`
con el schema `spec-driven`. La spec vigente del backend de HU-01 es
`openspec/specs/formation-registry/spec.md`. Su cambio está archivado en
`openspec/changes/archive/2026-11-30-hu-01-backend-formations/`. OpenSpec se
usa en la etapa 2 (ver «Flujo de implementación»), no para preparar la base técnica.

Comprueba los archivos reales antes de afirmar que una herramienta,
configuración o comando existe. No inventes comandos de build, lint
o pruebas. Documenta los comandos reales conforme se implementen.

## Comandos comprobados

Node `24.22.3` (`.nvmrc`) y npm. `frontend/` y `backend/` son
independientes: ejecuta cada comando dentro de su carpeta, con su
propio `package-lock.json`. Instala con `npm ci`; no uses `--force`
ni `--legacy-peer-deps` para ocultar conflictos de dependencias.

| Comando | `frontend/` | `backend/` |
|---|---|---|
| `npm ci` | Instalación reproducible | Instalación reproducible |
| `npm run dev` / `npm run start:dev` | Vite en 5173 (`strictPort`) | Nest en 3001 (`PORT`) |
| `npm run build` | `tsc -b` + Vite | Nest CLI |
| `npm run lint` | ESLint, solo comprueba | ESLint con tipos, solo comprueba |
| `npm run lint:fix` | Correcciones automáticas | Correcciones automáticas |
| `npm run format:check` / `npm run format` | Prettier | Prettier |
| `npm test` | Vitest | Jest (`src/**/*.spec.ts`) |
| `npm run test:e2e` | Playwright (Chromium) | Jest + Supertest (`test/`) |

`nvm use` en la raíz activa la versión de `.nvmrc` (comprobado con nvm 0.40.3).
Antes de la primera ejecución de Playwright: `npx playwright install chromium`
en `frontend/`. Playwright arranca siempre sus propios servidores
(`reuseExistingServer: false`): un backend de pruebas en el 3002 (base
`DATABASE_URL_TEST`, compilado en `backend/node_modules/.cache/`) y Vite
en el 5174. Falla si alguno de esos puertos está ocupado y necesita
`db-test` levantado y migrado; no usa los puertos de desarrollo. El puerto
3000 puede estar ocupado por otros proyectos locales; no detengas ni
modifiques sus contenedores.

Versiones relevantes: TypeScript ~6.0.3 en ambas aplicaciones (TypeScript 7
rompe los peers de `typescript-eslint`, `ts-jest` y Nest). El proyecto
Nest es CommonJS (`--type cjs`) para usar Jest. shadcn/ui usa el paquete
`cn` en lugar de `clsx` y `tailwind-merge`.

Jest necesita `--experimental-vm-modules` (incluido en los scripts); no lo
quites. Los paquetes de NestJS 12 son solo ESM y, sin el flag, las pruebas
fallan con `Must use import to load ES Module`. `jest-runtime` 30.5.2 solo
permite `require(esm)` si existe `vm.SourceTextModule.prototype.hasAsyncGraph`,
y Node 24 solo expone `vm.SourceTextModule` con ese flag.

### Base de datos y Prisma

- `docker compose up -d --wait` (raíz) levanta PostgreSQL 18: `db` en
  127.0.0.1:5432 (desarrollo) y `db-test` en 127.0.0.1:5433 (pruebas),
  con credenciales en el `.env` raíz (`.env.example`). Para parar usa
  `docker compose down`; no uses `-v` ni borres volúmenes, que eliminan
  los datos.
- Variables del frontend (`frontend/.env.example`, se copia a
  `frontend/.env`): `VITE_API_URL`, obligatoria y sin valor por defecto, y
  `VITE_API_TIMEOUT_MS` (15000 por defecto).
- Variables del backend (`backend/.env.example`): `PORT`,
  `FRONTEND_ORIGIN`, `DATABASE_URL` y `DATABASE_URL_TEST`, y las de la IA de
  HU-04 (todas opcionales): `AI_BASE_URL`, `AI_MODEL`, `AI_TIMEOUT_MS`,
  `AI_RATE_LIMIT_MAX`, `AI_RATE_LIMIT_WINDOW_MS`, `AI_MAX_INPUT_CHARS` y
  `AI_NUM_CTX`; en el frontend, `VITE_AI_TIMEOUT_MS`; y en el `.env` de la raíz,
  `OLLAMA_PORT` (Compose). No introduzcas otros nombres para lo mismo.
- Ollama (HU-04) es el servicio `ollama` de Compose, bajo el perfil `ai`, solo
  CPU y publicado en `127.0.0.1:${OLLAMA_PORT:-11435}`. **El 11434 es del Ollama
  del equipo del usuario: no lo uses ni lo detengas.** `make ai-setup` es la
  única orden que descarga la imagen y el modelo; `make start` nunca descarga
  (`--pull never`) y no falla sin la IA. Para pararlo:
  `docker compose --profile ai stop ollama`; nunca `-v`. `docker compose down`
  **sin** el perfil NO lo detiene (verificado con Docker real); la imagen ocupa 8,65 GB.
- Prisma 7.10.1, versión exacta (`latest` en npm apunta a la RC de la 8).
  La configuración está en `backend/prisma7.config.ts` y el esquema en
  `backend/prisma/schema.prisma`. Ejecuta los comandos de Prisma desde
  `backend/`.
- El cliente se genera en `backend/src/generated/prisma/` (ignorado por
  Git, ESLint y Prettier) con `npx prisma generate`, también en el
  `postinstall`. Se importa desde `../generated/prisma/client`.
- `npx prisma migrate status` comprueba la conexión sin escribir. Para la
  base de prueba, pasa `DATABASE_URL` con el valor de `DATABASE_URL_TEST`:
  `.env` no sobrescribe las variables ya definidas.
- Migraciones: `npx prisma migrate deploy` aplica las versionadas (para la
  base de prueba, con `DATABASE_URL` como arriba) y después se ejecuta
  `npx prisma generate`. El `CHECK` de `formations.name` está escrito a mano
  en el SQL. No edites una migración aplicada ni aceptes un *reset* sin
  autorización.
- Los tipos del backend se comprueban con
  `npx tsc --noEmit -p tsconfig.json` (incluye `test/`).
- El backend no arranca si `FRONTEND_ORIGIN` falta, está vacía o es `*`.
- `npm run test:e2e` usa siempre `DATABASE_URL_TEST` (`test/setup-env.ts`)
  y necesita `db-test` levantado. Rechaza, antes de ejecutar pruebas, una
  `DATABASE_URL_TEST` ausente, inválida o que apunte a la misma base
  (host, puerto y nombre) que `DATABASE_URL`; no debilites esa protección.
  `test/prisma.e2e-spec.ts` comprueba la
  conexión mediante `PrismaService` (`SELECT 1`) y el rechazo de
  credenciales incorrectas.
- Distingue tres comprobaciones: arranque del backend, conexión por CLI
  y conexión mediante `PrismaService`. Solo la última prueba que el
  backend se conecta. Con Prisma 7.10.1 y `@prisma/adapter-pg` 7.10.1,
  `$connect()` no abrió conexión y el backend arrancó con una contraseña
  incorrecta; no lo generalices a otras versiones o configuraciones.
- No añadas endpoints de diagnóstico ni consultas de comprobación en
  cada petición.
- npm 11 no ejecuta los scripts de instalación de `prisma` ni de
  `@prisma/engines` (no aprobados en `allowScripts`). El usuario decidió
  mantenerlos sin aprobar mientras los comandos necesarios funcionen y
  esta condición siga documentada (README §2.5). Si un comando de Prisma
  falla por falta de un motor, informa antes de aprobar ningún script.

Los avisos de `npm audit` de `minimatch`, `glob` y `effect` son riesgos
pendientes de revisión (README §2.5). `prisma/build/cli.js` empaqueta su
propia copia de `effect`, que `npm audit` no detecta. No los resuelvas con `overrides` ni con
`npm audit fix --force` sin una decisión del usuario.

El hook de `.claude/settings.json` formatea con Prettier los archivos de
`frontend/` tras cada edición; el backend se formatea con `npm run format`.

## Gestión de tareas

Las tareas se gestionan en un gestor externo, hoy Jira, mediante el
MCP `atlassian`. Para la Entrega Final el proyecto vigente es `KAN`
(HU-02 es KAN-2, con subtareas KAN-3 a KAN-6). `NIV` (proyecto Nivelia)
es la referencia histórica de la Entrega 2.
Consulta allí el estado, el orden y las dependencias; no los
copies en este archivo. Antes de usar skills que dependan de
estados o tipos de incidencia, compruébalos en el gestor.

## Documentación y alcance

- `readme.md` define el alcance, la arquitectura prevista, el modelo de
  datos, el contrato OpenAPI, las historias y los tickets. Conserva
  su estructura de la plantilla del curso.
- `prompts.md` registra los prompts y workflows relevantes, herramientas,
  modelos y decisiones humanas. Actualízalo durante el desarrollo.
- La estructura de OpenSpec ya existe. Las especificaciones de HU-01
  (propuesta, diseño, requisitos y tareas) se prepararán en la etapa 2,
  antes de implementar cada tarea. Mantén la coherencia con el README.
  Si hay una contradicción, señálala antes de implementar.

## Entrega Final (vigente)

La rama vigente es `final-project-dg` y el proyecto de Jira es `KAN`.
El alcance del producto está en
[`docs/prd/alcance-mvp.md`](docs/prd/alcance-mvp.md); los criterios de
HU-02 están en KAN-2 y los de HU-03 en KAN-7. HU-02 (temario) está implementada,
comprobada manualmente por el usuario (antes de las últimas correcciones), aprobada
por él el 2026-12-26 y «Completado» en Jira. Su cambio de OpenSpec está archivado y
sincronizado con las specs vigentes; no cambies estados en Jira sin que lo pida.
HU-03 (avance) está implementada, probada con pruebas automáticas, comprobada
manualmente por el usuario, aprobada por él el 2026-12-26 y «Completado» en Jira; su
cambio de OpenSpec está archivado y sincronizado (ver arriba). HU-04
(sugerencias, KAN-12 con subtareas KAN-13 a KAN-16) está **implementada, probada con IA
simulada y con un Ollama falso, comprobada con el modelo real y aprobada por el usuario el
2026-12-26 para la entrega local, con la evidencia y las limitaciones documentadas**
(README §2.6); KAN-12 a KAN-16 están «Completado» en Jira. Su cambio de OpenSpec está
archivado en `openspec/changes/archive/2026-12-26-hu-04-suggestions/` y sus specs están
sincronizadas en `openspec/specs/` (`suggestions`, `suggestions-ui` y `local-ai` nuevas;
`syllabus-ui` y `progress-ui` actualizadas). **No descargues ningún modelo ni hagas ninguna
generación real sin la autorización expresa del usuario.** Ver «Contrato de HU-04». Las
restricciones de abajo sobre importación desde URL, landing y
autenticación siguen vigentes.

## Objetivo de la Entrega 2 (histórico)

Implementar HU-01: registrar y listar formaciones.

Criterio de terminado: crear una formación desde «Añadir formación»,
recargar y comprobar que sigue apareciendo en «Mis formaciones».

La demo será local, de un solo usuario y sin inicio de sesión.

En la Entrega 2 no se implementaban temarios, avance ni sugerencias de IA.
Esa restricción ya no rige para HU-02 (ver «Entrega Final»). Siguen fuera
de alcance la importación desde URL, la landing y la autenticación.

## Arquitectura prevista

Monorepo con dos aplicaciones:

- `frontend/`: React + TypeScript + Vite, Tailwind CSS 4 y shadcn/ui
  configurado con Radix.
  - `src/app/`: rutas y layout del dashboard.
  - `src/features/formations/`: formulario, listado y lógica específica.
  - `src/components/ui/`: componentes de interfaz compartidos.
  - `src/lib/`: cliente HTTP y utilidades compartidas.
- `backend/`: NestJS + TypeScript, organizado como monolito modular.
  - `src/formations/`: controlador, servicio y DTO de HU-01.
  - `src/prisma/`: módulo y servicio compartido de acceso a datos.
  - `prisma/schema.prisma`: esquema de persistencia.
  - `prisma/migrations/`: migraciones versionadas.
- PostgreSQL local mediante Docker Compose.
- API REST documentada con OpenAPI.

Separar responsabilidades. El controlador atiende HTTP, el servicio
aplica las reglas y Prisma accede a PostgreSQL. Evitar capas,
abstracciones y dependencias sin una necesidad concreta.

## Convenciones previstas

- Código y campos de la API en inglés; interfaz en español.
- Modelos Prisma en PascalCase, como `Formation`.
- Campos Prisma en camelCase, como `createdAt`.
- Tablas y columnas PostgreSQL en snake_case mediante `@@map` y `@map`.
- Claves primarias UUID.
- Secretos fuera de Git. Documentar las variables con `.env.example`.

## Contrato de HU-01

Respetar la sección 4 del README:

- `name`: obligatorio; recortar espacios iniciales y finales;
  rechazar si queda vacío o supera 200 caracteres.
- `type`: obligatorio, con uno de estos valores:
  `COURSE`, `SPECIALIZED_PROGRAM`, `DIPLOMA`, `MASTERS`,
  `DOCTORATE`, `SELF_STUDY_PATH`, `OTHER`.
- `category`: opcional, máximo 100 caracteres.
- `institution`: opcional, máximo 150 caracteres.
- `url`: opcional, URL absoluta http/https, sin usuario ni contraseña,
  máximo 2048 caracteres.
- Normalizar las cadenas vacías de los campos opcionales a `null`.
- Rechazar campos adicionales con HTTP 400, comprobando el cuerpo original
  (incluidas claves como `__proto__` o `constructor`).
- Rechazar el carácter U+0000 y los suplentes sueltos con HTTP 400.
- `POST /formations` solo admite `application/json`: otro `Content-Type`
  devuelve 415; un JSON mal formado, 400.
- Un cuerpo de más de 102400 bytes devuelve 413.
- La base de datos impide con un `CHECK` un `name` vacío o solo con
  espacios. No hay índice sobre `created_at` por ahora.
- El servidor asigna `id`, `createdAt` y `updatedAt`.
- `POST /formations`: devolver HTTP 201 y el recurso creado.
- `GET /formations`: devolver HTTP 200 y un array ordenado por
  `createdAt` descendente, sin paginación.
- Validar las entradas mediante DTO y `ValidationPipe` global.
- Configurar CORS para el origen del frontend.
- Abrir enlaces externos con `target="_blank"` y
  `rel="noopener noreferrer"`.

## Contrato de HU-02

Fuentes: los 11 criterios de KAN-2, la sección 4 del README (contrato
OpenAPI) y las specs vigentes `openspec/specs/syllabus/`,
`syllabus-ui/`, `formation-registry/` y `formation-registry-ui/` (su cambio
archivado está en `openspec/changes/archive/2026-12-26-hu-02-syllabus/`).

- Un bloque es `{ id, title, lessons }` y una lección `{ id, title,
  description }`, siempre en el orden del temario. La API no expone `position`.
- `title`: obligatorio, recortado, 1–200 caracteres Unicode, sin U+0000 ni
  suplentes sueltos. `description` de una lección: opcional, recortada, vacía
  o `null` se guarda como `null`; al editar, omitida conserva su valor.
- Las altas añaden al final. Subir o bajar intercambia con el vecino; el primero
  no sube ni el último baja (`409`). Una lección nunca cambia de bloque. Los
  movimientos y altas del mismo padre se serializan bloqueando su fila. Si otra
  petición borra el elemento o su vecino durante un movimiento, este responde
  `404` y no cambia nada (no `500`).
- Un identificador sin elemento o con formato no UUID responde `404` (decisión
  aceptada por el usuario el 2026-12-26, igual que `409` al mover fuera de los
  extremos, la descripción sin máximo propio y la reutilización de las reglas
  de texto y del límite de 15 s de HU-01).
- Eliminar un bloque elimina sus lecciones. `completed_at` lo añadió HU-03 (ver «Contrato de HU-03»).
- Las posiciones y los `CHECK` de título no vacío están en la migración
  `create_blocks_and_lessons`; no la edites una vez aplicada.
- Las operaciones con cuerpo reutilizan `createJsonRequestGuard`
  (`backend/src/common/`): solo JSON, sin claves no previstas, 413 por encima de
  102400 bytes.
- `openapi.e2e-spec.ts` compara el documento generado con el bloque OpenAPI del
  README §4: cualquier cambio de contrato exige actualizar ambos a la vez. Detecta
  desalineación **documental**; no verifica las respuestas reales (el README se
  generó de ese mismo documento y no se comparan descripciones ni ejemplos), que
  comprueban las pruebas de comportamiento.
- En el frontend, el detalle recarga el temario tras cada operación correcta
  (sin cambios optimistas), solo admite una operación a la vez (con una en curso,
  los controles son `aria-disabled` y abrir un formulario o una confirmación se
  ignora) y confirma los borrados en línea. Tras eliminar, el foco va al
  encabezado de la sección que contenía el elemento (D8): el del bloque para una
  lección y el nombre de la formación para un bloque. Las pruebas de Vitest del temario usan la API falsa de
  `frontend/src/test/syllabus-fake-api.ts`.

## Contrato de HU-03

Fuentes: los 13 criterios de KAN-7, la sección 4 del README y las specs vigentes
`openspec/specs/progress/`, `progress-ui/`, `formation-registry/`, `syllabus/`,
`syllabus-ui/` y `formation-registry-ui/` (su cambio archivado está en
`openspec/changes/archive/2026-12-26-hu-03-progress/`).

- Marcar y desmarcar es una operación propia: `PUT /lessons/{lessonId}/completion`
  con `{ "completed": boolean }`, `200` con la lección. Es idempotente (marcar
  conserva la fecha original). `completed` es obligatorio y booleano sin convertir
  tipos; otras claves (también `completedAt`) responden `400`, otro `Content-Type`
  `415` y más de 102400 bytes `413`. Un identificador sin lección o con formato no UUID
  responde `404`; si otra petición borra la lección mientras se marca, `404` y no `500`.
- El `PATCH` de una lección no cambia su estado ni acepta `completedAt`. Toda lección
  que devuelve la API lleva `completed` (booleano); la API no expone `completed_at`.
- `progress` es `{ totalLessons, completedLessons, percentage }`, con el porcentaje
  entero redondeado hacia abajo y `null` si no hay lecciones (también con solo bloques
  vacíos). `nextLesson` es `{ id, title, blockId, blockTitle }` de la primera lección
  sin completar según el orden, o `null`. Ambos salen de `summarizeProgress`
  (`backend/src/progress/progress.calculator.ts`), que usan el listado y el detalle, y no
  se guardan. `POST /formations` no los devuelve.
- Los 5xx, la pérdida de conexión y el tiempo de espera de 15 s al marcar son un
  **resultado incierto**: el aviso no afirma que no se guardó, ofrece recargar y no hay
  reintento ni recarga automáticos. Un 4xx distinto de 404 es un rechazo (el cambio no se
  aplicó, sin recargar) y el 404 avisa y recarga.
- El control de marcado es un `button` con `aria-pressed`, texto visible «Completada» y
  `aria-label` `Completada: {título}` (un `span` solo para lectores daba «Completada :
  Lección A» en Chromium). Pasa por la misma máquina de operaciones del temario (una a la
  vez, `aria-disabled`, recarga tras el éxito). Intro y Espacio solo se pueden probar en el
  navegador real (`frontend/tests/e2e/progress.spec.ts`), no en jsdom.
- El cliente del frontend rechaza como `invalid` (error con reintento) un `progress`
  internamente incoherente —más completadas que el total, un porcentaje distinto del
  cálculo acordado, o una `nextLesson` cuando no queda ninguna lección pendiente—
  (`frontend/src/lib/api/progress.ts`). No añade requisitos al contrato de la API: solo
  rechaza lo que su propio cálculo no puede producir.
- «Mis formaciones» muestra el avance y la próxima lección como texto, sin enlace propio.
  El detalle añade una barra con `role="progressbar"`; sin lecciones no hay barra.

## Contrato de HU-04

Fuentes: los 16 criterios de KAN-12, la sección 4 del README y las specs vigentes
`openspec/specs/suggestions/`, `suggestions-ui/` y `local-ai/` (y las modificaciones de
`syllabus-ui` y `progress-ui`); su cambio archivado está en
`openspec/changes/archive/2026-12-26-hu-04-suggestions/`. El contrato es **[Acordado]**. Los
valores son los **iniciales acordados el 2026-12-26**; se midieron con el modelo real (más abajo).

- `POST /formations/{formationId}/suggestions` (sin cuerpo o con `{}`) responde `200`
  con `{ suggestions: [{ title, description, expectedOutcome, lessons: [{ id, title,
  blockTitle }] }] }` (de 1 a 3 ideas; a la IA se le pide **una sola idea breve** y una respuesta cortada —`done: false` o `done_reason: "length"`— se rechaza siempre). Errores: `404`, `422` con `reason`
  (`NO_COMPLETED_LESSONS` o `CONTENT_TOO_LARGE`), `409` (una generación a la vez en todo
  el backend), `429` con `retryAfterSeconds` y `Retry-After`, `503` (IA no disponible:
  Ollama apagado o modelo ausente) y `502` (fallo, espera de 300 s o respuesta
  inválida). `GET /suggestions/limit` devuelve `{ maxRequests, windowSeconds }` y nunca
  cuántas peticiones quedan. Nada se guarda: no hay tablas ni migraciones.
- A la IA solo se envían, por cada lección completada, título, descripción y título de su
  bloque, y de la formación nombre, tipo y categoría; nunca institución, URL, lecciones
  pendientes, fechas ni ids reales (referencias temporales `L1…Ln` por petición, que no
  se guardan ni se devuelven). Una respuesta inválida —estructura, 1 a 3 ideas, campos,
  citas inexistentes o repetidas dentro de una idea— se descarta **entera** (`502`).
- El límite (10 por hora) es global y en memoria: reiniciar el backend lo borra. Cuentan las
  peticiones que llegan al proveedor, aunque fallen; no cuentan la IA no disponible
  (`503`), los dos `422`, el `409`, el `429` ni los rechazos previos. El contenido enviado
  (hasta 12 000 caracteres, `AI_MAX_INPUT_CHARS`) no lo recorta nunca Nivelia; que Ollama no lo trunque por contexto (`AI_NUM_CTX` en tokens, no en caracteres) no está verificado.
- La IA es un puerto (`AiProvider`) con el adaptador de Ollama (`fetch`, `think: false`,
  `options.num_ctx`); las pruebas usan una IA simulada o un servidor Ollama falso (puerto
  11436 en Playwright; nunca el 11434 ni el 11435). No hay ningún interruptor de pruebas
  en el código de producción. El backend arranca sin comprobar la IA.
- En el frontend, la sección de sugerencias (`frontend/src/features/suggestions/`) está
  solo en el detalle, con una espera propia de 315 s (`VITE_AI_TIMEOUT_MS`), el límite
  junto al botón, el aviso del `429` con el tiempo que falta y las ideas retiradas cuando
  cambia el temario o el marcado. La acción es un botón nativo; Intro y Espacio se
  comprobaron en Playwright, no en jsdom.
- **Comprobación manual del usuario (2026-12-26):** recibió una idea en español con descripción,
  resultado esperado y lecciones citadas, y F5 la retiró. **No** comprobó a mano la retirada al
  cambiar el marcado ni el resto de los casos: no se lo atribuyas. La tabla criterio por criterio,
  los hechos verificados, las limitaciones y las decisiones pendientes (A espera, B exclusividad,
  C calidad, D evidencia manual, E batería final, F trámites) están en README §2.6, «Comprobación
  manual del usuario de HU-04 y preparación del cierre». **El 2026-12-26 el usuario mantuvo las esperas de 300 s y 315 s, aceptó la calidad básica del modelo y la evidencia automática de lo no comprobado a mano, y aceptó documentar como limitación que la cancelación durante la lectura del *prompt* no está comprobada (la exclusividad NO está garantizada tras un timeout). La verificación final del código actual pasó (backend 431 unitarias y 671 e2e, Vitest 831, Playwright 44). **El usuario aprobó HU-04 el 2026-12-26 para la entrega local con esta evidencia y estas limitaciones. Se registró la aprobación en KAN-12, se completaron KAN-13 a KAN-16 y KAN-12, se sincronizaron las specs y se archivó el cambio. No se han hecho commits, push ni PR, y `prompts.md` no se ha editado (el usuario lo resumirá al final).**
- **Comprobación con el modelo real (criterio 14), hecha el 2026-12-26** (README §2.6): seis
  generaciones reales con datos sintéticos. Esperas **acordadas** (valores iniciales):
  `AI_TIMEOUT_MS` 300000 y `VITE_AI_TIMEOUT_MS` 315000; el modelo y el máximo de 12 000
  caracteres se mantienen. Con una entrada de 11 898 caracteres y 3 ideas, Ollama necesitó
  **243 s y 335 s** (300 s no bastó siempre); **pidiendo una sola idea breve** tardó **175 s**
  (130,7 s de lectura del *prompt* y 44,5 s de generación; una sola muestra), así que **la
  lectura del *prompt* es el suelo**. `AI_TIMEOUT_MS` por encima de 300000 **no tiene efecto**
  (`fetch` abandona a los ~300 s por `UND_ERR_HEADERS_TIMEOUT`). Medido: memoria 2,5 a 3,2
  GiB con el modelo cargado, disco 8,65 GB de imagen y 1,3 GB de modelos, `truncated = 0` en
  todas, sin `message.thinking` con `think: false` (no se comparó sin el parámetro).
  **Exclusividad:** el backend libera el bloqueo al agotarse la espera. Verificado con Ollama
  0.40.26 que cancelar la petición **durante la generación** lo detiene en ~5 s (una muestra);
  **sin verificar durante la lectura del *prompt*** ni en otras versiones: no des por hecho que
  cancelar HTTP detenga el modelo, y tras un `502` por espera agotada espera a que el
  contenedor esté en reposo antes de otra generación real. Decidir si hace falta una
  salvaguarda está pendiente del usuario. Sigue sin verificar qué ocurre si el texto supera
  el contexto de 8192 tokens y que 12 000 caracteres quepan con texto de otra densidad.

## Flujo de implementación

El trabajo se organiza en dos etapas. Antes, HU-01 y sus tareas se
planifican en el gestor de tareas.

### Etapa 1: preparación de la base técnica (sin OpenSpec)

1. Preparar el plan técnico de la base (herramientas, estructura,
   configuración y comprobaciones) y esperar la revisión del usuario.
2. Crear el scaffolding de frontend y backend según la estructura
   prevista, con scripts de desarrollo, build, lint y pruebas.
3. Preparar PostgreSQL local con Docker Compose, Prisma sin modelos de
   dominio, el módulo de acceso a datos, la conexión y `.env.example`.

### Etapa 2: desarrollo de HU-01 con OpenSpec

Antes de implementar cada tarea, preparar y revisar su especificación
con OpenSpec. El usuario dirige el flujo manualmente: generar un
artefacto cada vez y esperar su revisión antes del siguiente. No
invocar ni encadenar workflows de OpenSpec por iniciativa propia.

4. Backend: definir `Formation`, generar, revisar y aplicar su primera
   migración; después, implementar y verificar los endpoints de la API.
5. Frontend: implementar el formulario y el listado.
6. Verificar el flujo completo, contrastarlo con las especificaciones
   y actualizar README y registro de IA.

## Harness del proyecto

Antes de usar skills, agentes o hooks importados de la demo:

- Revisar sus instrucciones y adaptarlas a Nivelia.
- Comprobar rutas, permisos, comandos y dependencias.
- No dar por configurados los estados o transiciones del gestor de tareas.
- No activar hooks que dependan de herramientas todavía no instaladas.
- Si existe un agente revisor de solo lectura, debe informar hallazgos
  sin modificar los archivos.

## Verificación prevista

- Vitest: validación del formulario.
- Jest y Supertest con PostgreSQL de prueba: creación, listado y
  rechazo de entradas inválidas.
- Playwright: crear una formación, recargar y comprobar su persistencia.

No declarar pruebas aprobadas sin ejecutarlas. Registrar qué se ejecutó,
su resultado y cualquier comprobación pendiente.

## Git

- Rama de la Entrega Final: `final-project-dg`. Rama de la Entrega 2
  (histórica): `feature/entrega-2-dg`.
- Conservar los cambios existentes del usuario.
- No crear commits, hacer push ni abrir PRs salvo que el usuario lo pida
  o invoque explícitamente un workflow que lo autorice.
- La entrega del curso se realiza mediante rama y Typeform. Abrir un PR no es
  obligatorio para la entrega: solo se hace si el usuario lo solicita.

## Reglas de proceso

El commit, el push y el PR requieren autorización explícita del usuario
(ver «Git»). Las reglas de cierre siguientes se aplican solo cuando la dé.

- Antes de tocar código: comprobar que estás en la rama
  final-project-dg. Nunca commitear directamente en main.
- Al cerrar la tarea, y solo con autorización del usuario: usar la skill
  /commit. Antes, revisar el diff y el staging para excluir secretos, `.env`
  y archivos generados.
- El PR es opcional: no se abre salvo que el usuario lo solicite. Si lo
  solicita: `gh pr create` con una descripción completa de los cambios en el
  cuerpo del PR y, después de abrirlo, usar el subagente adversarial-reviewer
  sobre él antes de darlo por terminado.
- Solo cuando se abra un PR: no repitas su resumen en el chat, porque la sesión
  se va a perder y el PR no; responde solo con la URL del PR.

  ## Ejecución y resultados

Estas reglas aplican a todo el trabajo del proyecto:

- Mostrar resúmenes de comandos, evitando archivos o logs completos.
- En pruebas, informar el resultado final y los detalles de los fallos.
- Leer solo las secciones necesarias, ampliando la lectura cuando haga falta.
- Reutilizar verificaciones recientes si el código, las dependencias y la
  configuración relevantes no cambiaron. Indicar cuándo se ejecutaron y
  por qué siguen siendo válidas, sin presentarlas como ejecuciones nuevas.
- Repetir comprobaciones por cambios relevantes, fallos o dudas pendientes.
- No ocultar errores ni omitir verificaciones necesarias.