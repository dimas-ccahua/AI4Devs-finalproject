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
  `FRONTEND_ORIGIN`, `DATABASE_URL` y `DATABASE_URL_TEST`. No introduzcas
  otros nombres para lo mismo.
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

Las tareas se gestionan en un gestor externo, hoy Jira
(proyecto Nivelia, clave `NIV`), mediante el MCP `atlassian`.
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

## Objetivo inmediato: Entrega 2

Implementar HU-01: registrar y listar formaciones.

Criterio de terminado: crear una formación desde «Añadir formación»,
recargar y comprobar que sigue apareciendo en «Mis formaciones».

La demo será local, de un solo usuario y sin inicio de sesión.

No implementar todavía temarios, avance, sugerencias de IA, importación
desde URL, landing ni autenticación.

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

- Rama de Entrega 2: `feature/entrega-2-dg`.
- Conservar los cambios existentes del usuario.
- No crear commits, hacer push ni abrir PRs salvo que el usuario lo pida
  o invoque explícitamente un workflow que lo autorice.
- La entrega del curso se realiza mediante rama y Typeform.

## Reglas de proceso

El commit, el push y el PR requieren autorización explícita del usuario
(ver «Git»). Las reglas de cierre siguientes se aplican solo cuando la dé.

- Antes de tocar código: comprobar que estás en la rama
  feature/entrega-2-dg. Nunca commitear directamente en main.
- Al cerrar la tarea: usar la skill /commit, luego gh pr create
  con una descripción completa de los cambios en el cuerpo del PR.
- Después de abrir el PR: usar el subagente adversarial-reviewer
  sobre él, antes de darlo por terminado.
- No repitas ese resumen en el chat: la sesión se va a perder,
  el PR no. Responde solo con la URL del PR.