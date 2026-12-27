# HU-01 — Registrar y consultar formaciones

> **Instantánea del backlog para la entrega.** Copia fiel de Jira extraída el **2026-12-27**. Jira sigue gestionando el trabajo y OpenSpec especifica el comportamiento; si algo difiere, mandan Jira (estado y alcance) y las specs vigentes (comportamiento). Ver el [índice](README.md).

| Campo | Valor en Jira |
|---|---|
| Identificador de la historia | **HU-01** |
| Clave de Jira | [**NIV-1**](https://technanobig.atlassian.net/browse/NIV-1) (proyecto `NIV`, «Nivelia», histórico de la Entrega 2) |
| Tipo de incidencia | Flujo de trabajo (el proyecto `NIV` no tenía el tipo «Historia»; esta incidencia la representa y agrupa sus tareas) |
| Estado | **Finalizada** |
| Responsable | technanobig |
| Etiquetas | `HU-01`, `entrega-2` |
| Creada / actualizada | 2026-11-19 21:44 / 2026-12-04 08:36 (hora de Jira, UTC−5) |
| Cierre | Comentario 10017 de NIV-1 («Cierre de HU-01», 2026-12-04) |

## Historia de usuario

> El proyecto no dispone del tipo «Historia»; esta incidencia de tipo «Flujo de trabajo» representa la historia de usuario HU-01 y agrupa sus tareas.

**Como** persona que estudia en varias plataformas,
**quiero** registrar mis formaciones y verlas en un solo listado,
**para** saber qué estoy estudiando y dónde.

## Alcance

Primer flujo de la Entrega 2 de AI4Devs: crear una formación desde «Añadir formación» y listarla en «Mis formaciones», persistida en PostgreSQL.

* Demo local, de un solo usuario y sin autenticación.
* Frontend: React + TypeScript + Vite, Tailwind CSS 4 y shadcn/ui (Radix).
* Backend: NestJS + TypeScript, monolito modular; Prisma + PostgreSQL; API REST documentada con OpenAPI.
* Pruebas: Vitest (frontend), Jest + Supertest con PostgreSQL de prueba (backend), Playwright (flujo completo).

### Contrato (README §3.2 y §4)

* `POST /formations` → `201` con el recurso creado. `GET /formations` → `200` con un array ordenado por `createdAt` descendente, sin paginación.
* `name`: obligatorio; se recortan los espacios iniciales y finales; 1–200 caracteres. **Importante:** un `name` vacío tras el recorte se rechaza con `400`; no se convierte a `null`.
* `type`: obligatorio; uno de `COURSE`, `SPECIALIZED_PROGRAM`, `DIPLOMA`, `MASTERS`, `DOCTORATE`, `SELF_STUDY_PATH`, `OTHER`.
* `category` (≤ 100), `institution` (≤ 150) y `url` (URL absoluta http/https, ≤ 2048): opcionales. **Importante:** la conversión de cadena vacía a `null` se aplica exclusivamente a estos tres campos opcionales.
* Campos adicionales → `400`. `id`, `createdAt` y `updatedAt` los asigna el servidor.
* Validación con DTO y `ValidationPipe` global; CORS para el origen del frontend.

## Exclusiones

Login, usuarios, feedback, temarios (HU-02), avance (HU-03), sugerencias de IA (HU-04), importación desde URL, landing, despliegue, CI/CD, circuit breaker, observabilidad y evals. Se planificarán en trabajos posteriores.

## Criterios de aceptación (README §5, HU-01)

1. Dado que estoy en «Mis formaciones», cuando pulso «Añadir formación», entonces veo un formulario con Nombre y Tipo de formación como obligatorios y Categoría temática, Institución o plataforma y URL como opcionales.
2. Dado que completo solo el nombre y el tipo, cuando guardo, entonces la formación se crea y aparece en «Mis formaciones».
3. Dado que guardé una formación, cuando recargo la página, entonces la formación sigue apareciendo en el listado.
4. Dado que dejo vacío el nombre o el tipo, cuando intento guardar, entonces no se crea la formación y se indica qué campo falta.
5. Dado que escribo una URL que no empieza por `http://` o `https://`, cuando intento guardar, entonces se muestra un error de formato y no se crea la formación.
6. El selector de tipo ofrece exactamente: Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio y Otro.
7. Dado que una formación tiene URL, cuando pulso su enlace, entonces la formación original se abre en una pestaña nueva (`target="_blank"`, `rel="noopener noreferrer"`). Si no tiene URL, no se muestra enlace.
8. Dado que una formación no tiene temario, cuando la veo en el listado, entonces muestra «Sin temario».
9. Dado que no tengo formaciones, cuando abro «Mis formaciones», entonces veo un estado vacío con la acción «Añadir formación».

## Definition of Done (Definición de terminado, documentada en NIV-1)

Crear una formación desde «Añadir formación», verla en «Mis formaciones», recargar la página y comprobar que continúa en el listado porque está persistida en PostgreSQL.

## Etapas, tareas y orden (documentado en NIV-1)

A → B → C → D → E → F. Son tareas hijas de esta incidencia, encadenadas con vínculos «Blocks».

**Etapa 1 — Preparación de la base técnica (sin OpenSpec):**

* NIV-2 — A. [Plan técnico] Preparar y revisar el plan técnico de la base
* NIV-3 — B. [Scaffolding] Inicializar frontend y backend
* NIV-4 — C. [Entorno de BD] Preparar PostgreSQL local, Prisma, conexión y variables de entorno — dependencias previas del Ticket 1 del README §6

**Etapa 2 — Desarrollo de HU-01 con OpenSpec** (cada tarea de implementación empieza preparando y revisando su especificación; el usuario dirige el flujo y revisa cada artefacto):

* NIV-5 — D. [Backend] Crear Formation y su migración e implementar POST /formations y GET /formations — Tickets 1 y 2 del README §6
* NIV-6 — E. [Frontend] Construir «Añadir formación» y «Mis formaciones» — Ticket 3 del README §6
* NIV-7 — F. [Verificación y documentación] Comprobar HU-01 y preparar evidencia

## Dependencias

Documentadas en Jira como vínculos «Blocks» entre las tareas (A bloquea a B, y así sucesivamente) y en la sección «Dependencias» de cada tarea. Cadena verificada en los vínculos de Jira:

`NIV-2` → `NIV-3` → `NIV-4` → `NIV-5` → `NIV-6` → `NIV-7`

| Tarea | Bloqueada por | Bloquea a |
|---|---|---|
| NIV-2 | — (ninguna) | NIV-3 |
| NIV-3 | NIV-2 | NIV-4 |
| NIV-4 | NIV-3 | NIV-5 |
| NIV-5 | NIV-4 | NIV-6 |
| NIV-6 | NIV-5 | NIV-7 |
| NIV-7 | NIV-6 | — |

## Referencias (documentadas en NIV-1)

`readme.md`: §2 Arquitectura (2.1–2.6), §3 Modelo de datos (Formation, FormationType), §4 Especificación de la API, §5 HU-01, §6 Tickets 1–3. `AGENTS.md` (importado por `CLAUDE.md`): Contrato de HU-01 y flujo de implementación.

## Tareas vinculadas

Todas son tareas hijas de NIV-1 (tipo «Tarea», responsable technanobig) y están en **Finalizada**.

| Clave | Título | Estado | Etiquetas |
|---|---|---|---|
| [NIV-2](https://technanobig.atlassian.net/browse/NIV-2) | [Plan técnico] Preparar y revisar el plan técnico de la base | Finalizada | `HU-01`, `entrega-2`, `plan-tecnico` |
| [NIV-3](https://technanobig.atlassian.net/browse/NIV-3) | [Scaffolding] Inicializar frontend y backend | Finalizada | `HU-01`, `entrega-2`, `scaffolding` |
| [NIV-4](https://technanobig.atlassian.net/browse/NIV-4) | [Entorno de BD] Preparar PostgreSQL local, Prisma, conexión y variables de entorno | Finalizada | `HU-01`, `base-de-datos`, `entrega-2` |
| [NIV-5](https://technanobig.atlassian.net/browse/NIV-5) | [Backend] Crear Formation y su migración e implementar POST /formations y GET /formations | Finalizada | `HU-01`, `backend`, `entrega-2` |
| [NIV-6](https://technanobig.atlassian.net/browse/NIV-6) | [Frontend] Construir «Añadir formación» y «Mis formaciones» | Finalizada | `HU-01`, `entrega-2`, `frontend` |
| [NIV-7](https://technanobig.atlassian.net/browse/NIV-7) | [Verificación y documentación] Comprobar HU-01 y preparar evidencia | Finalizada | `HU-01`, `entrega-2`, `verificacion` |

### NIV-2 — [Plan técnico] Preparar y revisar el plan técnico de la base

**Historia:** NIV-1 (HU-01). **Etapa:** 1 — Preparación de la base técnica (sin OpenSpec). **Orden:** A (primera tarea).

#### Objetivo

Preparar y revisar el plan técnico de la base de Nivelia antes de construirla: herramientas, estructura, configuración y comprobaciones del scaffolding (B) y del entorno de base de datos (C).

#### Alcance y actividades

* **Herramientas:** versión de Node, gestor de paquetes, lint y formato, y herramientas de prueba (Vitest y Playwright en el frontend; Jest y Supertest en el backend).
* **Estructura:**
    * `frontend/`: React + TypeScript + Vite, Tailwind CSS 4 y shadcn/ui con Radix; `src/app/`, `src/components/ui/`, `src/features/`, `src/lib/` y `tests/e2e/` (README §2.3).
    * `backend/`: NestJS + TypeScript como monolito modular, con separación controlador → servicio → acceso a datos; `src/`, `test/` y `prisma/` (README §2.3).
    * Qué carpetas se crean en B y C, y cuáles se crean al desarrollar HU-01.
* **Configuración:** puertos de desarrollo, origen del frontend, scripts de desarrollo, build, lint y pruebas; Docker Compose con PostgreSQL, Prisma sin modelos de dominio, variables de entorno y `.env.example`; estrategia de la base de datos de prueba.
* **Comprobaciones:** cómo se verificará que cada aplicación arranca en desarrollo, compila, pasa lint y ejecuta sus pruebas base, y que el backend se conecta a PostgreSQL.
* Señalar contradicciones con README o AGENTS.md antes de construir.

#### Dependencias

Ninguna. Bloquea a B (NIV-3).

#### Criterios de aceptación

* El plan técnico cubre herramientas, estructura, configuración y comprobaciones de B y C.
* Cada decisión queda resuelta o marcada como abierta, con su responsable de resolverla.
* El plan es coherente con README y AGENTS.md, o las contradicciones están señaladas.
* El usuario ha revisado y aprobado el plan antes de comenzar B.

#### Fuera de alcance

Artefactos o validación de OpenSpec; implementar el scaffolding (B) o el entorno de BD (C); instalar dependencias; el modelo `Formation`, su migración y el resto de HU-01; HU-02 a HU-04, login, despliegue y CI/CD.

#### Referencia

README §2.1–§2.6 y §6; AGENTS.md («Arquitectura prevista», «Flujo de implementación»).

*Creada 2026-11-19 21:44; actualizada 2026-11-22 14:39.*

### NIV-3 — [Scaffolding] Inicializar frontend y backend

**Historia:** NIV-1 (HU-01). **Etapa:** 1 — Preparación de la base técnica (sin OpenSpec). **Orden:** B.

#### Objetivo

Implementar el scaffolding de `frontend/` y `backend/` según el plan técnico revisado (A), listo para desarrollar HU-01.

#### Alcance y actividades

* Crear el monorepo según README §2.3, AGENTS.md («Arquitectura prevista») y el plan técnico.
* `frontend/`: React + TypeScript + Vite.
    * `src/app/` con rutas (`router.tsx`) y layout del dashboard (`layouts/dashboard-layout.tsx`).
    * `src/components/ui/` y `src/lib/` (organización por funcionalidad; `src/features/formations/` se completa en E).
    * Configurar Tailwind CSS 4 y shadcn/ui con Radix.
    * Preparar Vitest y Playwright (`tests/e2e/`).
* `backend/`: NestJS + TypeScript como monolito modular.
    * Estructura base de `src/` (`app.module.ts`, `main.ts`) y `test/`. El módulo `src/prisma/` se crea en C y `src/formations/` en D.
    * Preparar Jest y Supertest.
* Scripts reales de desarrollo, build, lint y pruebas en cada aplicación, según el plan técnico.
* Documentar los requisitos (versión de Node, gestor de paquetes) y los comandos comprobados.

#### Dependencias

* Bloqueada por A (plan técnico revisado).
* Bloquea a C.

#### Criterios de aceptación

* `frontend/` arranca en modo desarrollo y compila (build) sin errores.
* `backend/` arranca en modo desarrollo y compila (build) sin errores.
* Los scripts de lint y pruebas existen y se ejecutan (aunque aún no haya pruebas de HU-01).
* Tailwind CSS 4 y al menos un componente de shadcn/ui se renderizan en el layout.
* La estructura de carpetas coincide con el plan técnico y README §2.3, salvo los módulos que se crean en C, D y E.
* Los comandos documentados se han ejecutado y comprobado.
* La conexión real del flujo (BD, API, UI) se completa en C, D y E.

#### Fuera de alcance

PostgreSQL, Prisma y variables de entorno de BD (C); cualquier código de HU-01; HU-02, HU-03 o HU-04 (módulos `syllabus/`, `suggestions/`), autenticación, landing, despliegue y CI/CD.

#### Referencia

Sin ticket original en el README; cubre las dependencias previas de los Tickets 1 y 3 (README §6: «proyecto backend inicializado», «proyecto Vite con Tailwind CSS 4 y shadcn/ui configurado»).

*Creada 2026-11-19 21:44; actualizada 2026-11-22 16:13.*

### NIV-4 — [Entorno de BD] Preparar PostgreSQL local, Prisma, conexión y variables de entorno

**Historia:** NIV-1 (HU-01). **Etapa:** 1 — Preparación de la base técnica (sin OpenSpec). **Orden:** C. **Ticket original:** dependencias previas del Ticket 1 del README §6.

#### Objetivo

Dejar el backend conectado a un PostgreSQL local mediante Prisma, con las variables de entorno documentadas, sin definir todavía modelos de dominio.

#### Alcance y actividades

* Docker Compose con PostgreSQL local para desarrollo.
* Preparar la base de datos de prueba, separada de la de desarrollo, según la estrategia del plan técnico (A).
* Inicializar Prisma en `backend/`: `prisma/schema.prisma` con `datasource` y `generator`, **sin modelos**; carpeta `prisma/migrations/` prevista.
* Módulo y servicio compartidos de acceso a datos en `src/prisma/` (`PrismaModule`, `PrismaService`), integrados en `app.module.ts`.
* Documentar en `.env.example`, sin secretos, `DATABASE_URL`, la URL de la base de prueba y el origen del frontend; los valores reales quedan fuera de Git.
* Documentar los comandos para levantar PostgreSQL y comprobar la conexión.

#### Dependencias

* Bloqueada por B (backend inicializado).
* Bloquea a D.

#### Criterios de aceptación

* PostgreSQL arranca con Docker Compose y acepta conexiones con la `DATABASE_URL` de ejemplo.
* El backend arranca y `PrismaService` se conecta a PostgreSQL sin errores.
* La base de datos de prueba es accesible y está separada de la de desarrollo.
* `schema.prisma` no contiene modelos de dominio.
* `.env.example` documenta las variables necesarias y no contiene secretos; `.env` está fuera de Git.
* Los comandos documentados se han ejecutado y comprobado.

#### Fuera de alcance

El enum `FormationType`, el modelo `Formation` y su migración: **se reubican en D (NIV-5), antes de los endpoints**. Tablas `blocks` y `lessons` (HU-02), usuarios, despliegue y datos de producción.

#### Referencia

README §2.4 (desarrollo local y configuración) y §6, Ticket 1 (dependencias: «proyecto backend inicializado con Prisma y una instancia de PostgreSQL accesible mediante `DATABASE_URL`»).

*Creada 2026-11-19 21:44; actualizada 2026-11-22 19:04.*

### NIV-5 — [Backend] Crear Formation y su migración e implementar POST /formations y GET /formations

**Historia:** NIV-1 (HU-01). **Etapa:** 2 — Desarrollo de HU-01 con OpenSpec. **Orden:** D. **Tickets originales:** Tickets 1 y 2 del README §6.

#### Objetivo

Persistir formaciones en PostgreSQL con Prisma (README §3.2) y exponer en NestJS el contrato de README §4 para crearlas y listarlas.

#### Paso previo: especificación con OpenSpec

Antes de implementar, preparar y revisar la especificación del backend de HU-01 mediante OpenSpec (propuesta, diseño, requisitos y tareas). El usuario dirige el flujo manualmente y revisa cada artefacto antes de generar el siguiente. La implementación empieza solo cuando la especificación está revisada.

#### Alcance y actividades

##### 1. Modelo `Formation` y migración (antes Ticket 1, reubicado desde C)

* Definir el enum `FormationType`: `COURSE`, `SPECIALIZED_PROGRAM`, `DIPLOMA`, `MASTERS`, `DOCTORATE`, `SELF_STUDY_PATH`, `OTHER`.
* Definir el modelo `Formation`:
    * `id` UUID por defecto (PK).
    * `name` `VarChar(200)` NOT NULL; `type` `FormationType` NOT NULL.
    * `category` `VarChar(100)`, `institution` `VarChar(150)`, `url` `VarChar(2048)`: opcionales (NULL).
    * `createdAt` `Timestamptz` con `now()`; `updatedAt` `Timestamptz` con `@updatedAt`.
    * Modelo en PascalCase y campos en camelCase; tabla `formations` y columnas en snake_case con `@@map` y `@map`.
* Generar la primera migración con `prisma migrate dev`, revisar el SQL antes de aplicarla y versionarla en `backend/prisma/migrations/`.
* **Índice sobre** `created_at`: figura como [Propuesta] en el README. Es una decisión de la especificación OpenSpec de esta tarea; no se considera aprobado hasta resolverla allí.

##### 2. Endpoints (Ticket 2)

* Módulo `formations` con controlador (HTTP), servicio (reglas) y DTO; usa el `PrismaService` compartido preparado en C.
* `CreateFormationDto` con `class-validator` y `class-transformer`:
    * `name`: obligatorio; recorte de espacios iniciales y finales; 1–200 caracteres. **Si queda vacío tras recortar, se rechaza con** `400` (no se convierte a `null`).
    * `type`: obligatorio, valor de `FormationType`.
    * `category` (≤ 100), `institution` (≤ 150), `url` (URL absoluta `http`/`https`, ≤ 2048): opcionales. **Solo en estos tres campos opcionales, una cadena vacía se normaliza a** `null`.
* `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted` y `transform`; campos adicionales → `400`.
* `POST /formations`: guarda y devuelve `201` con el recurso creado (`id`, `createdAt`, `updatedAt` asignados por el servidor).
* `GET /formations`: devuelve `200` con todas las formaciones por `createdAt` descendente, sin paginación (array vacío si no hay).
* CORS para el origen configurado del frontend.
* OpenAPI con `@nestjs/swagger`, coherente con README §4.
* Pruebas unitarias del DTO y de integración (Jest + Supertest) contra la base PostgreSQL de prueba preparada en C.

#### Dependencias

* Bloqueada por C (entorno de BD y Prisma preparados).
* Bloquea a E.

#### Criterios de aceptación

##### Especificación

* La especificación OpenSpec del backend de HU-01 está revisada antes de implementar.

##### Modelo y migración

* La migración se aplica sin errores sobre una base de datos vacía y crea la tabla `formations` y el tipo enum.
* Insertar un registro solo con `name` y `type` funciona; `category`, `institution` y `url` quedan en `NULL`.
* Insertar sin `name` o sin `type`, o con un `type` fuera del enum, falla por restricción de la base de datos.
* El cliente de Prisma generado expone el modelo `Formation` con los tipos esperados.

##### Endpoints

* `POST` con solo `name` y `type` devuelve `201` y el cuerpo incluye `id`, `createdAt`, `updatedAt` y `null` en los opcionales.
* `POST` con `category`, `institution` o `url` como cadena vacía guarda `null` en esos campos.
* `POST` sin `name`, con `name` vacío o solo espacios, sin `type`, con `type` inválido, con `url` no http/https, superando una longitud o con un campo no permitido devuelve `400` con el formato `ErrorResponse`, y no se crea ningún registro.
* `GET` devuelve las formaciones creadas, la más reciente primero.
* La documentación OpenAPI generada muestra ambos endpoints con los esquemas de README §4.
* Las pruebas de integración pasan contra la base de datos de prueba (no la de desarrollo).

#### Fuera de alcance

Tablas `blocks` y `lessons` (HU-02); endpoints de temario, avance o sugerencias; edición o borrado de formaciones; autenticación; paginación; despliegue.

#### Referencia

README §6, Ticket 1 — «[Base de datos] Crear el modelo `Formation` y la migración de `formations`» y Ticket 2 — «[Backend] Implementar y validar `POST /formations` y `GET /formations` en NestJS». Modelo: README §3.1–§3.2. Contrato: README §4. Seguridad: README §2.5. Pruebas: README §2.6.

*Creada 2026-11-19 21:45; actualizada 2026-11-30 07:44.*

### NIV-6 — [Frontend] Construir «Añadir formación» y «Mis formaciones»

**Historia:** NIV-1 (HU-01). **Etapa:** 2 — Desarrollo de HU-01 con OpenSpec. **Orden:** E. **Ticket original:** Ticket 3 del README §6.

#### Objetivo

Permitir crear una formación desde la interfaz y verla en el listado, también después de recargar.

#### Paso previo: especificación con OpenSpec

Antes de implementar, preparar y revisar la especificación del frontend de HU-01 mediante OpenSpec (propuesta, diseño, requisitos y tareas). El usuario dirige el flujo manualmente y revisa cada artefacto antes de generar el siguiente. La implementación empieza solo cuando la especificación está revisada.

#### Alcance y actividades

* Cliente HTTP en `src/lib/` (separado de los componentes) con `createFormation` y `listFormations`, y tipos TypeScript coherentes con README §4.
* Vista «Mis formaciones» (página inicial de la demo, sin login):
    * Carga `GET /formations` de la API real.
    * Muestra nombre, tipo (etiqueta en español), institución o plataforma, categoría y «Sin temario» (sin implementar HU-02).
    * Enlace a la URL solo si existe, con `target="_blank"` y `rel="noopener noreferrer"`.
    * Estados de carga, vacío (con la acción «Añadir formación») y error.
* Formulario «Añadir formación» con shadcn/ui:
    * Nombre y Tipo de formación (obligatorios); Categoría temática, Institución o plataforma y URL (opcionales).
    * Selector con exactamente: Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio y Otro.
    * Validación en el cliente coherente con el contrato: `name` recortado y no vacío (≤ 200); opcionales con sus longitudes; URL http/https. Los opcionales vacíos se envían como `null` u omitidos; un nombre vacío no se envía.
    * Estado de envío (botón deshabilitado), errores `400` junto a cada campo y actualización del listado tras el éxito.
    * Etiquetas visibles en español y uso completo con teclado.
* Pruebas del formulario con Vitest.
* Prueba Playwright «crear → recargar → sigue en el listado» (prevista en el Ticket 3 original).

#### Dependencias

* Bloqueada por D (API real). Puede avanzar en paralelo con un mock del contrato, pero se cierra contra la API real.
* Bloquea a F.

#### Criterios de aceptación

* La especificación OpenSpec del frontend de HU-01 está revisada antes de implementar.
* Puedo crear una formación rellenando solo el nombre y el tipo, y aparece en «Mis formaciones» sin recargar.
* Tras recargar la página, la formación sigue en el listado (los datos vienen de la API y PostgreSQL).
* Si dejo vacío el nombre o el tipo, o escribo una URL inválida, se muestra el error en el campo y no se envía la petición.
* El selector ofrece exactamente los siete tipos con sus etiquetas en español.
* Si la formación tiene URL, el enlace abre la formación original en una pestaña nueva con `rel="noopener noreferrer"`; si no, no hay enlace.
* Cada formación muestra «Sin temario».
* Sin formaciones, se ve el estado vacío con la acción «Añadir formación».
* El formulario se completa y envía solo con teclado y cada campo tiene su etiqueta visible.
* Las pruebas de Vitest del formulario y la prueba Playwright pasan.

#### Fuera de alcance

Detalle de formación, temario (HU-02), avance (HU-03), sugerencias (HU-04), importación desde URL, landing, login y edición o borrado.

#### Referencia

README §6, Ticket 3 — «[Frontend] Construir el formulario «Añadir formación» y el listado «Mis formaciones» en React». Criterios: README §5 (HU-01). Diseño: README §1.3 y §2.2.

*Creada 2026-11-19 21:45; actualizada 2026-12-03 08:41.*

### NIV-7 — [Verificación y documentación] Comprobar HU-01 y preparar evidencia

**Historia:** NIV-1 (HU-01). **Etapa:** 2 — Desarrollo de HU-01 con OpenSpec (cierre). **Orden:** F (última tarea).

#### Objetivo

Comprobar HU-01 de extremo a extremo con frontend, backend y PostgreSQL reales, documentarlo y preparar la evidencia de la Entrega 2.

#### Alcance y actividades

* Ejecutar build, lint y las pruebas implementadas en B–E (Vitest, Jest + Supertest, Playwright), **reutilizándolas sin duplicarlas**.
* Contrastar lo implementado en D y E con sus especificaciones de OpenSpec revisadas.
* Comprobar manualmente el flujo completo: crear desde «Añadir formación» → ver en «Mis formaciones» → recargar → sigue en el listado.
* Registrar los comandos ejecutados, sus resultados y las comprobaciones pendientes (sin declarar pruebas aprobadas que no se hayan ejecutado).
* Documentar en el README (§1.4 y las secciones afectadas) la instalación, las variables de entorno, la migración y el arranque.
* Preparar las instrucciones para demostrar el flujo local y grabar un vídeo de 2–3 minutos como evidencia.
* Actualizar `readme.md` y `prompts.md` con lo efectivamente realizado.

#### Dependencias

* Bloqueada por E (y, por tanto, por A–D).

#### Criterios de aceptación

* Build y lint de ambas aplicaciones terminan sin errores; los resultados quedan registrados.
* Las pruebas de B–E se han ejecutado y su resultado (aprobado o pendiente) queda registrado con el comando usado.
* Lo implementado coincide con las especificaciones de OpenSpec de D y E, o las diferencias quedan registradas.
* El flujo de la definición de terminado se ha comprobado con los servicios reales.
* Una persona puede instalar, configurar `.env`, aplicar la migración y arrancar el proyecto siguiendo solo el README.
* Existen las instrucciones de demo y el guion del vídeo de 2–3 minutos.
* README y `prompts.md` reflejan lo realizado, sin afirmar lo que no se ha hecho.

#### Fuera de alcance

Nuevas funcionalidades, despliegue, CI/CD, observabilidad, evals y pruebas nuevas que dupliquen las existentes.

#### Referencia

Sin ticket original en el README. Referencias: README §1.4 (instalación), §2.6 (tests), §6 (definición de terminado del flujo); AGENTS.md («Verificación prevista»).

*Creada 2026-11-19 21:45; actualizada 2026-12-04 08:30.*

## Specs vigentes y archivo de OpenSpec

* Specs vigentes: [`formation-registry`](../../openspec/specs/formation-registry/spec.md) (API) y [`formation-registry-ui`](../../openspec/specs/formation-registry-ui/spec.md) (interfaz). Ambas se actualizaron después con HU-02 y HU-03.
* Cambios archivados de HU-01: [`2026-11-30-hu-01-backend-formations`](../../openspec/changes/archive/2026-11-30-hu-01-backend-formations/) y [`2026-12-03-hu-01-frontend-formations`](../../openspec/changes/archive/2026-12-03-hu-01-frontend-formations/).

## Observaciones de la instantánea

* **No es texto de Jira:** el criterio 8 de NIV-1 («Sin temario» en el listado) fue superado después: HU-02 (KAN-2, criterio 11) retiró ese texto fijo y HU-03 (KAN-7) lo reintrodujo como estado del avance. NIV-1 no se modificó en Jira; las specs vigentes recogen el comportamiento actual.
* NIV-1 es de tipo «Flujo de trabajo» y las tareas son del proyecto histórico `NIV`; las historias posteriores usan el proyecto `KAN`.
* Jira no contiene estimaciones, tallas ni story points para esta historia ni sus tareas, y no se han añadido.
