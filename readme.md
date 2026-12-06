## Índice

0. [Ficha del proyecto](#0-ficha-del-proyecto)
1. [Descripción general del producto](#1-descripción-general-del-producto)
2. [Arquitectura del sistema](#2-arquitectura-del-sistema)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Especificación de la API](#4-especificación-de-la-api)
5. [Historias de usuario](#5-historias-de-usuario)
6. [Tickets de trabajo](#6-tickets-de-trabajo)
7. [Pull requests](#7-pull-requests)

---

## 0. Ficha del proyecto

### **0.1. Tu nombre completo:**

Dimas Gustavo CCahua Cahua

### **0.2. Nombre del proyecto:**

Nivelia

### **0.3. Descripción breve del proyecto:**

Nivelia es una aplicación web para personas que estudian en distintas plataformas o instituciones. Les permite registrar sus formaciones en un solo lugar, organizar el temario en bloques y lecciones, retomar el estudio desde la próxima lección pendiente y recibir sugerencias de proyectos de práctica, generadas con IA, basadas en las lecciones que han marcado como completadas.

**Convención de este documento.** Este README documenta el producto desde la Entrega 1 y se actualiza durante la implementación. A 2026-12-03 están implementados y probados el backend y el frontend de HU-01, y el usuario comprobó manualmente el flujo con los servidores de desarrollo; falta el despliegue. Cada decisión se marca así:

- **[Acordado]**: decisión tomada que guía la implementación.
- **[Propuesta]**: recomendación de este borrador, pendiente de validación.
- **[POR COMPLETAR]**: dato o decisión que falta.

### **0.4. URL del proyecto:**

Aún no hay URL de despliegue. [POR COMPLETAR]

### 0.5. URL o archivo comprimido del repositorio

[POR COMPLETAR]

---

## 1. Descripción general del producto

### **1.1. Objetivo:**

**Problema.** Quien estudia por su cuenta suele tener formaciones repartidas entre varias plataformas e instituciones: un programa especializado en LIDR, cursos en Udemy o Udacity, listas de YouTube o una ruta de autoestudio creada con ayuda de una IA. Cada plataforma muestra su propio progreso, algunas no muestran ninguno, y no existe una vista común. Por eso es fácil perder el hilo, no saber por dónde continuar y acumular teoría sin aplicarla.

**Usuario objetivo.** Personas que aprenden de forma autónoma y siguen al mismo tiempo varias formaciones de distinto tipo (cursos, programas especializados, diplomados, maestrías, doctorados o rutas de autoestudio) en plataformas o instituciones diferentes.

**Valor que aporta Nivelia.**

- **Organizar**: reúne todas las formaciones en «Mis formaciones», sin importar dónde se sigan.
- **Retomar**: muestra el avance de cada formación y la próxima lección pendiente.
- **Aplicar**: sugiere proyectos de práctica y explica qué lecciones completadas respaldan cada sugerencia.

**Conceptos del dominio [Acordado].**

| Concepto | Descripción | Ejemplos |
|---|---|---|
| **Formación** | Concepto principal: cualquier recorrido de aprendizaje que sigue el usuario. | AI4Devs, un curso de Udemy, un plan de tres niveles |
| **Tipo de formación** | Clasificación formal. Valores: Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio u Otro. | AI4Devs → Programa especializado; curso de Udemy → Curso; plan creado con IA fuera de Nivelia → Ruta de autoestudio |
| **Categoría temática** | Área de estudio. | IA, desarrollo de software, finanzas, exportación |
| **Institución o plataforma** | Quién ofrece la formación o dónde se sigue. | LIDR, Udemy, Udacity, YouTube |
| **Bloque** | Agrupación del temario dentro de una formación. | «Módulo 1», «Nivel 1 — Fundamentos» |
| **Lección** | Unidad que se marca como completada. Los subtítulos internos van en su descripción. | «Introducción a los prompts» |

### **1.2. Características y funcionalidades principales:**

Funcionalidades imprescindibles del MVP **[Acordado]**:

1. **Registrar y consultar formaciones** (HU-01)
   - Nombre y tipo obligatorios.
   - Categoría temática, institución o plataforma y URL opcionales.
   - Se puede guardar una formación sin temario y completarlo después.
   - Si la formación tiene URL, el usuario puede abrir la formación original.
   - En la interfaz: «Mis formaciones» (listado) y «Añadir formación» (alta).

2. **Organizar el temario manualmente** (HU-02)
   - Estructura de dos niveles: Formación → Bloques → Lecciones.
   - El bloque admite cualquier nombre («Módulo 1», «Nivel 1 — Fundamentos»).
   - Los subtítulos internos de una lección van en su descripción.
   - Una maestría o un doctorado se pueden registrar, pero el MVP no modela jerarquías académicas adicionales (semestre → asignatura → unidad).

3. **Marcar lecciones y consultar el avance** (HU-03)
   - Marcar y desmarcar lecciones como completadas.
   - Avance = lecciones completadas / total de lecciones de la formación.
   - Si la formación no tiene lecciones, se muestra «Sin temario».
   - Se muestra la próxima lección pendiente según el orden del temario.

4. **Sugerir proyectos de práctica con IA** (HU-04)
   - Las sugerencias se basan en las lecciones que el usuario marcó como completadas.
   - Cada sugerencia indica qué lecciones completadas la respaldan.
   - Se aclara que completar lecciones no demuestra dominio del tema.
   - Si no hay lecciones completadas, se explica qué necesita registrar el usuario para pedir una sugerencia.

#### Pegar un índice en texto [OPCIONAL]

**Pegar un índice en texto**: el usuario pega el índice de una formación como texto plano, revisa cómo quedó organizado en bloques y lecciones, lo corrige y confirma antes de guardar. No es imprescindible: la edición manual de HU-02 basta para el MVP.

#### Importación desde URL [FUTURO]

Se distinguen dos capacidades:

- **Autocompletar la ficha desde una URL**: rellenar nombre, institución o plataforma y tipo a partir del enlace.
- **Importar el temario completo**: obtener bloques y lecciones de la plataforma de origen.

Enfoque propuesto:

1. Empezar con Udemy como primera plataforma para evaluar la importación desde URL.
2. Preferir la API oficial de la plataforma cuando exista.
3. Considerar la extracción de datos públicos de la página solo si la plataforma lo permite (términos de uso, robots.txt).
4. Mostrar siempre una vista previa editable antes de guardar.
5. Conservar el alta manual cuando falten datos o la URL no sea compatible.

#### Fuera del alcance del MVP [Acordado]

- Importación automática desde URL.
- Acceso a contenido que requiera iniciar sesión en la plataforma de origen.
- Extensión de navegador.
- Sincronización del progreso con las plataformas.
- Generación de cursos completos con IA.
- Registro de costos de las formaciones.

### **1.3. Diseño y experiencia de usuario:**

La interfaz de HU-01 («Mis formaciones» y «Añadir formación») está implementada. [POR COMPLETAR: capturas o vídeo del flujo]

**Recorrido previsto [Acordado]:**

```mermaid
flowchart LR
    A["Guardar una formación"] --> B["Añadir el temario<br/>cuando esté disponible"]
    B --> C["Marcar lecciones"]
    C --> D["Consultar avance"]
    D --> E["Solicitar una sugerencia<br/>de proyecto"]
```

1. **Guardar una formación.** Desde «Mis formaciones», el usuario pulsa «Añadir formación», escribe el nombre, elige el tipo y, si quiere, añade la categoría temática, la institución o plataforma y la URL. La formación aparece en el listado aunque no tenga temario.
2. **Añadir el temario cuando esté disponible.** En el detalle de la formación crea bloques y, dentro de cada bloque, lecciones con una descripción opcional. Puede ordenar bloques y lecciones.
3. **Marcar lecciones.** Marca como completada cada lección terminada. Si se equivoca, puede desmarcarla.
4. **Consultar avance.** En el listado y en el detalle ve el porcentaje de avance o «Sin temario» y la próxima lección pendiente.
5. **Solicitar una sugerencia de proyecto.** Pide ideas de proyectos de práctica. Cada idea indica qué lecciones completadas la respaldan y recuerda que completar lecciones no demuestra dominio.

**Pantallas previstas para el MVP**

- **Mis formaciones**: listado con nombre, tipo, institución o plataforma, avance y acceso a la URL original. Muestra un estado vacío con la acción «Añadir formación».
- **Añadir formación**: formulario con validación en línea de los campos obligatorios.
- **Detalle de formación**: datos de la ficha, temario editable, avance, próxima lección pendiente y sección de sugerencias.

### **1.4. Instrucciones de instalación:**

Estado: están creados el scaffolding, el entorno de base de datos y HU-01: el backend (modelo `Formation`, su migración, `POST /formations` y `GET /formations`) y el frontend («Mis formaciones» en `/` y «Añadir formación» en `/formations/new`). No hay datos de ejemplo; la demo local está descrita más abajo. El usuario comprobó el flujo manualmente el 2026-12-03 (sin detalle por punto).

**Requisitos**

- Node.js `24.22.3`, fijado en `.nvmrc`. Con nvm, `nvm use` en la raíz activa esa versión (comprobado con nvm 0.40.3).
- npm 11 (incluido con Node 24). Cada aplicación tiene su propio `package-lock.json`; no hay `package.json` en la raíz.
- Docker con Docker Compose v2 (comprobado con Docker 29.8.2 y Compose v5.6.0) para PostgreSQL.
- Opcional, para el atajo `make`: GNU Make y bash (macOS, Linux y Windows vía WSL).

**Atajo con Make (opcional)**

El `Makefile` de la raíz reúne los pasos de este apartado en dos comandos (`make` sin argumentos muestra la ayuda). Los pasos manuales siguen siendo válidos.

| Comando | Qué hace |
|---|---|
| `make setup` | `npm ci` en `backend/` y `frontend/`; copia `.env.example` a `.env`, `backend/.env` y `frontend/.env` **solo si no existen**; `docker compose up -d --wait`; `npx prisma generate`; `npx prisma migrate deploy` en la base de desarrollo y en la de pruebas. |
| `make start` | Arranca `npm run start:dev` (backend, 3001) y `npm run dev` (frontend, 5173) juntos. **Ctrl+C** detiene ambos, también sus procesos hijos; no toca PostgreSQL ni ningún otro proceso. Si uno de los dos termina por su cuenta (por ejemplo, con el puerto ocupado), detiene el otro y sale con error. |

Notas:

- `make setup` no instala el navegador de Playwright: sigue siendo `npx playwright install chromium` en `frontend/`, solo para `npm run test:e2e`.
- `npm ci` borra y recrea `node_modules`: detén antes los servidores de desarrollo.
- Los `.env` recién creados traen contraseñas de ejemplo (`change-me-*`) y deben coincidir entre `.env` y `backend/.env`; cámbialas antes de ejecutar `make setup` si lo necesitas, porque PostgreSQL las toma del `.env` de la raíz al crear el volumen por primera vez.
- `make start` exige que existan los `.env` y las dependencias; si faltan, indica ejecutar `make setup`. Para parar PostgreSQL: `docker compose down` (sin `-v`).
- `COMPOSE` permite cambiar el comando de Compose, por ejemplo `make setup COMPOSE="docker compose -p otro -f docker-compose.yml -f override.yml"`.
- En Windows, ejecútalo dentro de WSL, con Node, npm y Docker accesibles desde WSL y el repositorio en su sistema de archivos (no en `/mnt/c`).

Comprobado el 2026-12-05 solo en Linux (GNU Make 4.3, bash 5.2, Docker Compose v5.6.0), en un clon aislado de `HEAD` con otro proyecto Compose, puertos 5460/5461/3011/5183 y sin tocar los servicios del usuario: `make setup` completo (y una segunda vez, sin sobrescribir los `.env`, con «No pending migrations»); `make start` con backend y frontend respondiendo 200; Ctrl+C en un terminal real (pty), `SIGTERM` a `make` y fallo de un proceso por puerto ocupado dejaron 0 procesos y 0 puertos del clon, con PostgreSQL en marcha. **No verificado:** macOS (trae GNU Make 3.81 y bash 3.2; el Makefile evita las funciones posteriores, pero no se ejecutó), Windows con WSL, ni `make start` con los puertos por defecto 3001/5173 (estaban ocupados por los servidores del usuario).

**Instalación de dependencias**

```bash
cd frontend && npm ci
npx playwright install chromium   # navegador para las pruebas de extremo a extremo
cd ../backend && npm ci           # su postinstall ejecuta `prisma generate`
```

**Arranque en desarrollo**

| Aplicación | Comando | URL |
|---|---|---|
| Frontend | `cd frontend && npm run dev` | `http://localhost:5173` (falla si el puerto está ocupado) |
| Backend | `cd backend && npm run start:dev` | `http://localhost:3001` (configurable con `PORT`) |

El frontend lee `VITE_API_URL` (URL de la API; obligatoria, sin valor por defecto: sin ella no envía peticiones y muestra un error) y `VITE_API_TIMEOUT_MS` (tiempo máximo de espera, 15000 ms por defecto) de `frontend/.env`, copiado de `frontend/.env.example` (paso 1 de la base de datos, más abajo). Vite lee `.env` al arrancar; `FRONTEND_ORIGIN` del backend debe coincidir con el origen del frontend (`http://localhost:5173`).

**Comprobaciones disponibles en cada aplicación**

| Script | Frontend | Backend |
|---|---|---|
| `npm run build` | Comprueba tipos con `tsc` y genera `dist/` con Vite | Compila con Nest CLI en `dist/` |
| `npm run lint` | ESLint sin modificar archivos (`npm run lint:fix` para corregir) | Igual, con reglas que usan la información de tipos |
| `npm run format:check` | Prettier sin modificar archivos (`npm run format` para aplicar) | Igual |
| `npm test` | Vitest | Jest (pruebas unitarias en `src/`) |
| `npm run test:e2e` | Playwright; arranca siempre sus propios servidores (backend de pruebas en 3002 y Vite en 5174) y falla si un puerto está ocupado; ver abajo | Jest + Supertest (`test/`) |

**Pruebas e2e del frontend.** Playwright no usa los puertos de desarrollo (3001 y 5173), así que puede ejecutarse con los servidores de desarrollo abiertos. Arranca un backend de pruebas en `3002`, compilado en `backend/node_modules/.cache/nivelia-e2e` (sin tocar `backend/dist`), con `DATABASE_URL_TEST`: la base de desarrollo no se usa y `backend/test/setup-env.ts` rechaza que ambas coincidan. Requiere `db-test` levantado y con las migraciones aplicadas (paso 3 de la base de datos); sin la tabla, `GET /formations` falla y Playwright no da el servidor por disponible. Las pruebas crean formaciones con nombres únicos y no las borran; las pruebas e2e del backend vacían la tabla de pruebas, por lo que no deben ejecutarse a la vez.

Jest se ejecuta con `node --experimental-vm-modules` (ya incluido en los scripts): los paquetes de NestJS 12 son solo ESM y Jest necesita las API experimentales de módulos de `vm` de Node para cargarlos desde las pruebas en CommonJS. La aplicación compilada no necesita el flag. La advertencia `ExperimentalWarning: VM Modules` es esperable.

**Base de datos local (PostgreSQL 18 con Docker Compose)**

`docker-compose.yml`, en la raíz, define dos servicios con la imagen `postgres:18-alpine`, credenciales distintas y un volumen nombrado cada uno:

| Servicio | Uso | Puerto | Base de datos | Volumen |
|---|---|---|---|---|
| `db` | Desarrollo | `127.0.0.1:5432` | `nivelia` | `nivelia_db-data` |
| `db-test` | Pruebas | `127.0.0.1:5433` | `nivelia_test` | `nivelia_db-test-data` |

1. Copia los ejemplos de variables y cambia las contraseñas. Los `.env` no se versionan; las credenciales de ambos archivos deben coincidir.

   ```bash
   cp .env.example .env                  # credenciales de los contenedores
   cp backend/.env.example backend/.env  # PORT, FRONTEND_ORIGIN, DATABASE_URL, DATABASE_URL_TEST
   cp frontend/.env.example frontend/.env  # VITE_API_URL, VITE_API_TIMEOUT_MS
   ```

2. Levanta PostgreSQL y espera a que ambos servicios estén sanos (`pg_isready`):

   ```bash
   docker compose up -d --wait
   docker compose ps
   ```

3. Aplica las migraciones desde `backend/` en las dos bases. `migrate deploy` solo aplica las migraciones versionadas que falten.

   ```bash
   cd backend
   npx prisma migrate deploy                                          # desarrollo (DATABASE_URL)
   DATABASE_URL="$(grep '^DATABASE_URL_TEST=' .env | cut -d= -f2-)" npx prisma migrate deploy  # pruebas
   npx prisma generate                                                # Prisma 7 no lo ejecuta al migrar
   ```

4. Comprueba el estado con la CLI de Prisma, que no escribe en la base de datos. Debe responder «Database schema is up to date!»; un error `P1000` indica credenciales incorrectas.

   ```bash
   npx prisma migrate status                                          # desarrollo
   DATABASE_URL="$(grep '^DATABASE_URL_TEST=' .env | cut -d= -f2-)" npx prisma migrate status  # pruebas
   ```

**API en local**

Con las bases migradas y `npm run start:dev` en `backend/`, la documentación interactiva está en `http://localhost:3001/docs` y el documento OpenAPI en `http://localhost:3001/docs-json`. El backend no arranca si `FRONTEND_ORIGIN` falta, está vacía o es `*`.

```bash
curl -X POST http://localhost:3001/formations \
  -H 'Content-Type: application/json' \
  -d '{"name":"AI4Devs","type":"SPECIALIZED_PROGRAM"}'
curl http://localhost:3001/formations
```

**Demo local del flujo de HU-01**

Orden de preparación (una sola vez, con los pasos 1 a 3 de «Base de datos local» hechos). Los comandos de abajo son los de este README; no se ha grabado ningún vídeo.

1. Levanta PostgreSQL: `docker compose up -d --wait` (raíz).
2. Arranca el backend: `cd backend && npm run start:dev` (`http://localhost:3001`).
3. Arranca el frontend: `cd frontend && npm run dev` (`http://localhost:5173`). Si ya estaba abierto antes de crear `frontend/.env`, reinícialo: Vite lee `.env` al arrancar.
4. Abre `http://localhost:5173`: es «Mis formaciones».

Recorrido (el estado vacío solo se ve con la base de desarrollo vacía; no la borres para la demo: está cubierto por las pruebas):

1. En «Mis formaciones», pulsa «Añadir formación».
2. Pulsa «Guardar» con el formulario vacío: aparecen los errores junto a «Nombre» y «Tipo de formación» y no se envía nada.
3. Escribe un nombre, elige un tipo del selector (siete opciones en español) y escribe una URL no válida, por ejemplo `example.com`: el error de URL aparece junto al campo.
4. Corrige la URL a `https://example.com` y guarda. Vuelves a «Mis formaciones» y la formación aparece arriba, con «Sin temario» y su enlace (se abre en una pestaña nueva).
5. Recarga la página (F5): la formación sigue en el listado, porque viene de la API y de PostgreSQL.
6. Opcional: `curl http://localhost:3001/formations` muestra el mismo registro, y `http://localhost:3001/docs` la documentación OpenAPI.

**Guion del vídeo de 2–3 minutos [POR GRABAR: no existe ninguna grabación]**

| Tiempo | Qué se ve | Qué se dice |
|---|---|---|
| 0:00–0:20 | Terminal con `docker compose ps` (ambos servicios sanos) y los dos servidores arrancados | Nivelia registra las formaciones que sigues; esta demo es local, de un solo usuario y sin inicio de sesión. |
| 0:20–0:40 | «Mis formaciones» en `localhost:5173` | La página inicial lista las formaciones que devuelve la API real. |
| 0:40–1:10 | «Añadir formación» enviado vacío y con una URL inválida | La validación del cliente señala el campo y no envía la petición. |
| 1:10–1:50 | Formulario completo (nombre, tipo, URL válida) y «Guardar» | La formación se crea mediante `POST /formations` y aparece en el listado con «Sin temario» y su enlace en pestaña nueva. |
| 1:50–2:20 | Recarga de la página | Tras recargar sigue ahí: está persistida en PostgreSQL. |
| 2:20–2:45 | Terminal con `curl http://localhost:3001/formations` o `/docs` | La misma información sale de la API documentada con OpenAPI. |
| 2:45–3:00 | Salida de `npm run test:e2e` (Playwright) en `frontend/` | El flujo «crear, recargar y sigue» también está cubierto por una prueba automática. |

El guion no se ha ensayado: sus tiempos son una estimación. Los pasos de la demo se comprobaron con la API real y con Playwright, no con una grabación.

`docker compose down` elimina los contenedores y conserva los volúmenes: los datos persisten al volver a levantarlos. No uses `docker compose down -v` salvo que quieras borrar los datos. Desde PostgreSQL 18, la imagen guarda los datos en `/var/lib/postgresql/18/docker` y el volumen se monta en `/var/lib/postgresql`.

**Prisma (7.10.1)**

- `backend/prisma/schema.prisma` define el `datasource`, el generador `prisma-client` (`moduleFormat = "cjs"`), el enum `FormationType` y el modelo `Formation`.
- `backend/prisma/migrations/` contiene la migración `create_formations`. La restricción `CHECK` de `name` está escrita a mano en su SQL, porque Prisma no la declara en el esquema. Una migración nueva se crea con `npx prisma migrate dev --create-only --name <nombre>`, se revisa y se aplica; una ya aplicada no se edita ni se borra. No aceptes un *reset* sin decidirlo.
- `backend/prisma7.config.ts` define la URL de conexión (`DATABASE_URL`) y la carpeta de migraciones. Prisma 7 no carga `.env` por sí mismo; el archivo usa el cargador nativo de Node.
- El cliente se genera en `backend/src/generated/prisma/` (no se versiona) con `npx prisma generate`, que también se ejecuta al instalar con `npm ci`.
- `PrismaModule` y `PrismaService` (`backend/src/prisma/`) dan acceso a la base de datos al resto de módulos.
- Las pruebas e2e del backend usan siempre `DATABASE_URL_TEST` (`backend/test/setup-env.ts`) y necesitan el servicio `db-test` levantado. Fallan antes de ejecutar ninguna prueba si `DATABASE_URL_TEST` falta, no es una URL válida o apunta a la misma base que `DATABASE_URL`. Para decidirlo comparan el host (`localhost`, `127.0.0.1` y `::1` cuentan como el mismo), el puerto y el nombre de la base, e ignoran las credenciales y los demás parámetros. Los errores no muestran las URL.

**Qué demuestra cada comprobación de la base de datos**

| Comprobación | Comando | Qué demuestra |
|---|---|---|
| Arranque del backend | `cd backend && npm run start:dev` | Que Nest inicializa `PrismaModule`. No demuestra la conexión: con Prisma 7.10.1 y `@prisma/adapter-pg` 7.10.1, `$connect()` no abrió ninguna conexión al arrancar y el backend también arrancó con una contraseña incorrecta. La conexión se abre en la primera consulta. |
| Conexión por CLI | `npx prisma migrate status` (paso 4) | Que la URL de `prisma7.config.ts` llega a PostgreSQL con credenciales válidas, sin escribir en la base de datos. No usa `PrismaService`. |
| Conexión mediante `PrismaService` | `cd backend && npm run test:e2e` (`test/prisma.e2e-spec.ts`) | Que `PrismaService`, obtenido del módulo de Nest, ejecuta `SELECT 1` contra `DATABASE_URL_TEST` y cierra sus conexiones. La prueba falla si `db-test` no está disponible, y comprueba que unas credenciales incorrectas se rechazan. |

Las pruebas e2e necesitan la base de prueba migrada y borran las filas de `formations` en ella. Todavía no hay datos de prueba de ejemplo.

---

## 2. Arquitectura del Sistema

### **2.1. Diagrama de arquitectura:**

```mermaid
flowchart LR
    U["Usuario<br/>(navegador)"] --> FE["Frontend SPA<br/>React + TypeScript + Vite<br/>Tailwind CSS 4 + shadcn/ui (Radix)"]
    FE -- "HTTP / JSON (REST)" --> API["API NestJS<br/>TypeScript sobre Node.js<br/>Documentación OpenAPI"]
    API --> ORM["Prisma ORM<br/>(cliente + migraciones)"]
    ORM --> DB[("PostgreSQL")]
    API -. "Sugerencias de proyectos<br/>(previsto, HU-04)" .-> IA["Servicio de IA externo<br/>(proveedor por definir)"]
```

**Patrón [Propuesta].** Aplicación cliente-servidor con una SPA y una API REST organizada como monolito modular en NestJS. Cada módulo de dominio (`formations`, `syllabus`, `suggestions`) sigue la separación de capas controlador → servicio → acceso a datos con Prisma.

**Justificación.**

- El dominio del MVP es pequeño y cohesionado, así que un único backend modular es suficiente y más simple de desarrollar, probar y desplegar que varios servicios.
- NestJS aporta módulos, inyección de dependencias, validación con DTO y generación de OpenAPI.
- Prisma ofrece tipado de extremo a extremo con TypeScript y migraciones versionadas sobre PostgreSQL.
- La IA se encapsula en un módulo del backend: la clave del proveedor nunca llega al navegador y el proveedor se puede cambiar sin tocar el frontend.

**Sacrificios.**

- Un monolito escala como una sola unidad. Es aceptable para el volumen esperado del MVP.
- Tener frontend y backend separados exige gestionar CORS y dos procesos en desarrollo.
- Depender de un servicio de IA externo añade latencia, costo por uso y un punto de fallo que hay que gestionar (ver HU-04).

### **2.2. Descripción de componentes principales:**

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Frontend | React + TypeScript + Vite | Aplicación web con un dashboard personal y vistas para listar formaciones, añadir una formación, consultar su temario, seguir el avance y solicitar sugerencias. Consume la API REST y navega entre vistas en el cliente (SPA). |
| Interfaz | Tailwind CSS 4 + shadcn/ui configurado con Radix | Define el diseño compartido de las vistas principales: encabezado y barra lateral, cuya visibilidad depende de la pantalla. Proporciona los componentes para formularios, diálogos, listas e indicadores de avance. |
| API | NestJS + TypeScript sobre Node.js | Backend organizado como monolito modular. Expone los endpoints REST, valida las entradas, aplica las reglas de negocio —como calcular el avance o identificar la próxima lección pendiente— y documenta el contrato con OpenAPI. |
| Acceso a datos | Prisma | Define el esquema y las migraciones, y proporciona al backend un cliente tipado para acceder a PostgreSQL. |
| Base de datos | PostgreSQL | Almacena las formaciones, sus bloques y lecciones, y el estado de avance de cada lección. |
| Servicio de IA | Proveedor y modelo por definir | Genera sugerencias de proyectos de práctica a partir de las lecciones marcadas como completadas y explica en cuáles se basa. Se invoca desde el backend; el navegador solo se comunica con la API de Nivelia. |

**Decisión pendiente:** elegir el proveedor y el modelo de IA al preparar la
implementación de las sugerencias. Esta elección no bloquea el primer flujo
de la Entrega 2: registrar y listar formaciones.

### **2.3. Descripción de alto nivel del proyecto y estructura de ficheros**

**Estructura prevista del monorepo**

Nivelia se organizará en un solo repositorio con dos aplicaciones:
`frontend/` para el dashboard personal en React y `backend/` para la API
en NestJS. El frontend consume la API REST para registrar y consultar
formaciones.

```text
AI4Devs-finalproject/
├── frontend/                         # Dashboard personal en React + Vite
│   ├── src/
│   │   ├── app/
│   │   │   ├── router.tsx            # Rutas del frontend
│   │   │   ├── page-heading.tsx      # Encabezado de vista (recibe el foco al navegar)
│   │   │   ├── pages/                # Ruta desconocida y fallo de una vista
│   │   │   └── layouts/
│   │   │       └── dashboard-layout.tsx  # Header, sidebar y vista activa
│   │   ├── components/ui/            # Componentes compartidos de shadcn/ui
│   │   ├── features/
│   │   │   └── formations/           # Listado, formulario, validación y errores (HU-01)
│   │   ├── lib/
│   │   │   └── api/                  # Cliente HTTP, tipos del contrato y ApiError
│   │   └── main.tsx                  # Arranque de React
│   └── tests/e2e/                    # Pruebas del flujo desde el navegador
├── backend/                          # API NestJS: monolito modular
│   ├── src/
│   │   ├── formations/               # HU-01: registrar y listar formaciones
│   │   │   ├── dto/
│   │   │   │   └── create-formation.dto.ts
│   │   │   ├── formations.controller.ts
│   │   │   ├── formations.service.ts
│   │   │   └── formations.module.ts
│   │   ├── syllabus/                 # HU-02 y HU-03: temario y avance
│   │   ├── suggestions/              # HU-04: sugerencias con IA
│   │   ├── prisma/                   # Módulo y servicio de acceso a datos
│   │   ├── app.module.ts             # Integra los módulos de NestJS
│   │   └── main.ts                   # Arranque, validación y OpenAPI
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── prisma7.config.ts             # Configuración de la CLI de Prisma
│   └── test/                         # Pruebas de integración de la API
├── docker-compose.yml                # PostgreSQL local: desarrollo y pruebas
├── prompts.md
└── readme.md
```

- `frontend/` agrupa las vistas y la lógica de cada funcionalidad en
  `features/`. Las rutas y el layout del dashboard viven en `app/`;
  los componentes compartidos y el cliente HTTP tienen su propio espacio.
- `backend/src/` se organiza por módulos de NestJS. El módulo `formations/`
  agrupa el controlador HTTP, el servicio y los DTO de entrada. El módulo
  `prisma/` proporciona el servicio compartido de acceso a datos.
- `backend/prisma/` contiene el esquema de Prisma y el historial de
  migraciones de PostgreSQL.

El árbol representa la estructura prevista del MVP. Para la Entrega 2,
se implementará primero HU-01: registrar y listar formaciones. La demo
local abrirá directamente «Mis formaciones», sin inicio de sesión.
### **2.4. Infraestructura y despliegue**

Nivelia aún no está desplegado. El primer flujo de la Entrega 2 se
ejecutará en local.

- **Desarrollo local**: PostgreSQL 18 se ejecuta con Docker Compose en
  dos servicios, desarrollo (`db`, puerto 5432) y pruebas (`db-test`,
  puerto 5433), publicados solo en `127.0.0.1` y con volúmenes propios.
  El frontend y el backend usan sus servidores de desarrollo (ver §1.4).
- **Configuración**: `.env.example` (raíz) documenta las credenciales de
  los contenedores y `backend/.env.example` las variables del backend:
  `PORT`, `FRONTEND_ORIGIN`, `DATABASE_URL` y `DATABASE_URL_TEST`, y
  `frontend/.env.example` las del frontend: `VITE_API_URL` y
  `VITE_API_TIMEOUT_MS`. Los valores de ejemplo no contienen secretos y
  los `.env` reales no se versionan. La clave del servicio de IA se configurará en el backend
  cuando se implemente HU-04.
- **Despliegue**: el hosting del frontend, el backend y PostgreSQL
  se definirá cuando se planifique el primer despliegue.
- **Integración y despliegue continuos**: se prevé ejecutar lint y pruebas
  en cada pull request. Para el despliegue, se prevé aplicar las
  migraciones pendientes con `prisma migrate deploy` antes de iniciar
  la nueva versión del backend. La herramienta de CI/CD queda por definir.

### **2.5. Seguridad**

Estado a 2026-11-30: el backend de HU-01 implementa la validación de
entradas, el acceso a datos con Prisma y CORS. El resto (enlaces externos,
uso de IA y autenticación) aún no está implementado.

- **Validación de entradas**: el backend usa DTO y un `ValidationPipe`
  global con `whitelist` y `forbidNonWhitelisted`. Valida las longitudes
  máximas, rechaza U+0000 y los suplentes sueltos, y solo admite enlaces
  `http` o `https` sin usuario ni contraseña. El cuerpo está limitado a
  102400 bytes. `POST /formations` solo admite `application/json` y comprueba las
  claves del cuerpo original, incluidas las que el framework descarta antes
  de validar (como `__proto__` o `constructor`).
- **Acceso a datos**: se usa el cliente de Prisma para las consultas.
  Si se necesita SQL directo, se usarán parámetros en lugar de concatenar
  datos recibidos del usuario.
- **Secretos**: las credenciales de la base de datos y la clave del
  proveedor de IA se configurarán en el entorno del backend, fuera del
  repositorio.
- **CORS**: la API permite solicitudes del navegador desde el origen
  del frontend configurado y no arranca sin un origen concreto. CORS no sustituye al control de acceso.
- **Enlaces externos**: el enlace a una formación se abre en una
  pestaña nueva con `target="_blank"` y `rel="noopener noreferrer"`, y
  solo se muestra si la URL es `http` o `https`.
- **Uso de IA (HU-04)**: se limitarán las peticiones al endpoint de
  sugerencias para controlar el abuso y los costos. Solo se enviarán al
  proveedor los títulos y las descripciones de las lecciones que sean
  necesarios para generar la sugerencia.
- **Autenticación y multiusuario**: la demo de la Entrega 2 será local,
  de un solo usuario y sin inicio de sesión. Las cuentas y el aislamiento
  de datos se evaluarán antes de habilitar el uso compartido.

**Dependencias añadidas por HU-01 (2026-11-30)**

Se añadieron `@nestjs/swagger` 12.1.2, `class-validator` 0.15.1 y
`class-transformer` 0.5.1. `npm audit` en `backend/` informa los mismos 21
avisos que antes de añadirlas (18 moderados y 3 altos), sobre los mismos
paquetes; no se repitió el resto de la auditoría siguiente. `swagger-ui-dist`
introduce `@scarf/scarf` 1.4.0, cuyo `postinstall` envía analítica de
instalación: npm no lo ejecuta porque no está aprobado y se mantiene así.

**Auditoría de dependencias (2026-11-23)**

Riesgos pendientes de revisión. No están resueltos: se mantienen las
versiones del plan técnico, sin `overrides`, sin `npm audit fix --force`
y sin actualizaciones. Sustituye a la revisión de `npm audit` del
2026-11-22, cuyos avisos se integran aquí.

- **Alcance y versiones analizadas:**
  - Node.js 24.22.3 y npm 11.19.1 (`.nvmrc`).
  - Frontend: `frontend/package-lock.json`, 538 paquetes, con 9 dependencias directas de ejecución y 22 de desarrollo.
  - Backend: `backend/package-lock.json`, 785 paquetes, con 7 directas de ejecución y 22 de desarrollo.
  - Todas las versiones directas instaladas coinciden con su `package.json`.
  - Imagen `postgres:18-alpine` (PostgreSQL 18.7 sobre Alpine 3.24.4), índice `sha256:0115267ab5a509022df9319c77be365cef335adb71556c75f60f5360ee247e71`. Variante amd64: `sha256:68e33adb18d9962952f00d5e3b8644305e10e375f98dd652bf6ee6a1836314ba`, publicada el 2026-11-18.
- **Herramientas:** `npm audit` (todas las dependencias y `--omit=dev`) y `trivy` 0.76.2, solo con el escáner de vulnerabilidades, sobre los dos lockfiles y la imagen local.
- **Fuentes oficiales:**
  - [GitHub Advisory Database](https://github.com/advisories);
  - [versiones de Node.js](https://nodejs.org/dist/index.json), su [calendario de soporte](https://github.com/nodejs/Release) y sus [avisos de seguridad](https://nodejs.org/en/blog/vulnerability);
  - [versiones](https://www.postgresql.org/support/versioning/) y [seguridad](https://www.postgresql.org/support/security/) de PostgreSQL;
  - el tag `18-alpine` en [Docker Hub](https://hub.docker.com/_/postgres) y el [Dockerfile oficial](https://github.com/docker-library/postgres/blob/master/18/alpine3.24/Dockerfile);
  - los [paquetes de Alpine v3.24](https://pkgs.alpinelinux.org/packages?branch=v3.24);
  - el [`SECURITY.md` de `gosu`](https://github.com/tianon/gosu/blob/master/SECURITY.md) y la [FAQ de docker-library](https://github.com/docker-library/faq#why-does-my-security-scanner-show-that-an-image-has-cves).

**Dependencias npm sin corrección compatible**

Estos paquetes solo se usan en desarrollo, salvo el caso de `effect`, que
se explica en su fila. Las herramientas de desarrollo se ejecutan en el
equipo local y lo harían en CI, así que no se descarta el riesgo por ser
de desarrollo.

| Aviso | Paquete afectado | Lo introduce | Condición de exposición | Corrección y estado a 2026-11-23 |
|---|---|---|---|---|
| [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) — moderada, CVSS 4.0 6.9. Consumo excesivo de CPU y memoria (solo disponibilidad) | `minimatch` `>=7.0.0 <11.0.1` (instaladas 9.0.9 y 10.2.6) | Frontend: CLI `shadcn` 4.23.0 → `ts-morph` 26.0.0 → `@ts-morph/common` 0.27.0. Backend: `test-exclude` 7.0.2 (cobertura de Jest 30) y `glob` 10.5.0 | Un patrón glob controlado por un atacante, con `optimizationLevel >= 2`. Aquí los patrones proceden de la configuración del repositorio y de la CLI de shadcn | Corregido en `minimatch` 11.0.1. `shadcn` 4.23.0 es la última versión y exige `ts-morph ^26`; `ts-morph` 28.0.0 ya usa `@ts-morph/common` 0.29.1 con `minimatch ^11.0.1`, pero queda fuera de ese rango, así que solo se podría aplicar con un `override`, que necesita una decisión. `test-exclude` 8.0.0 sigue pidiendo `minimatch ^10.2.2` |
| [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) — moderada, CVSS 4.0 6.3. El recorrido continúa tras abortarlo (solo disponibilidad) | `glob` `>=9.0.0 <=14.0.1` (instaladas 10.5.0 y 13.0.7) | Backend: Jest 30.5.2 (`@jest/reporters`, `jest-config`, `jest-runtime`) y `test-exclude` | Uso de `signal` o `AbortSignal.timeout()` para limitar el recorrido, sobre patrones o directorios influidos por un atacante. No se ha comprobado si Jest usa `signal` | Corregido en `glob` 14.0.2. Jest 30.5.2 es la última versión y `test-exclude` 8.0.0 sigue en `glob ^13`, dentro del rango vulnerable |
| [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) (CVE-2026-121707) — alta, CVSS 4.0 8.7 en la base de datos de GitHub; «Moderate» en el aviso del repositorio de Effect. ReDoS en las expresiones regulares que compila `Schema.TemplateLiteral` (solo disponibilidad) | `effect` `<=3.22.0`: 3.20.0 instalada y una copia empaquetada dentro de `prisma/build/cli.js`, de versión desconocida | Backend: CLI `prisma` 7.10.1, mediante `@prisma/config` 7.10.1 (que fija `effect` 3.20.0) y su propio bundle. Está en el árbol de ejecución por el *peer* opcional de `@prisma/client`, aunque el servidor no lo carga (ver «Análisis de `effect`») | Decodificar entradas no confiables con un `Schema.TemplateLiteral` de dos o más tramos `Schema.String` | Corregido en `effect` 3.22.1. `@prisma/config` 7.10.1 y Prisma 7.10.1 siguen siendo las últimas 7.x; Prisma 8 está en versión candidata (`8.0.0-rc.35`) |

**Sobre las bajadas de versión:** `npm audit fix --force` propone
instalar `shadcn` 1.0.0, `jest` 29.7.0 o `prisma` 6.12.0. Son cambios de
versión mayor, incompatibles con la configuración actual. No se ha
auditado ni probado la configuración resultante, así que no se puede
asumir que eliminen el riesgo ni que no introduzcan otros.

**Análisis de `effect` (2026-11-22, revisado el 2026-11-23; Prisma 7.10.1)**

Fuente: el aviso oficial ([GitHub Advisory Database](https://github.com/advisories/GHSA-7589-6fvf-x4pw) y [Effect-TS](https://github.com/Effect-TS/effect/security/advisories/GHSA-7589-6fvf-x4pw)). Afecta a las aplicaciones que decodifican entradas no confiables (`Schema.decodeUnknown`, `decodeUnknownSync` o `Schema.is`) con un `Schema.TemplateLiteral` de dos o más tramos `Schema.String`. El tiempo crece de forma cúbica: 5.000 caracteres bloquean el proceso unos 15 s. La mitigación que propone es limitar la longitud antes de aplicar el esquema; un `maxLength` encadenado no sirve, porque se aplica después de la expresión regular.

Hechos observados en `node_modules`, por análisis estático del código instalado:

- `@prisma/config` 7.10.1 usa `Schema.Struct`, `String`, `optional`, `NullOr`, `Boolean`, `Array`, `Any`, `NonEmptyString`, `mutable` y `decodeUnknownEither`, pero no `TemplateLiteral`. Decodifica el objeto que exporta `prisma7.config.ts`.
- `prisma/build/cli.js` empaqueta su propia copia del módulo Schema de `effect`, con el comodín `[\s\S]*?` que corrige la 3.22.1. `npm audit` no la detecta. De esa copia, la CLI solo usa `Schema.String`, `Schema.Struct` y `Schema.decodeUnknownSync`. Los constructores `TemplateLiteral` y `TemplateLiteralParser` solo aparecen en su definición y en el objeto que los exporta, sin llamadas ni accesos dinámicos.
- `@prisma/client/runtime`, `@prisma/adapter-pg`, `@prisma/driver-adapter-utils`, el cliente generado, `@prisma/dev` y `@prisma/studio-core` no cargan `effect` ni usan `TemplateLiteral`.

Inferencias, no verificadas en ejecución:

- Los comandos que usamos (`prisma generate`, `prisma migrate status` y, en adelante, `prisma migrate dev`) no parecen llegar a la expresión regular vulnerable. Además, las entradas que decodifican proceden de archivos del repositorio.
- El servidor no parece expuesto. Hay que distinguir dos cosas: en el árbol de dependencias, `effect` aparece entre las de ejecución (`npm audit --omit=dev` y `trivy` lo informan) porque `@prisma/client` declara `prisma` como *peer* opcional; en cambio, el código que carga el servidor no incluye `effect` (hecho observado arriba). Estar en el árbol no implica que se cargue, y no cargarse no elimina el paquete del árbol.

Limitaciones: el análisis es estático, sobre código minificado, y no se ha instrumentado ninguna ejecución. No cubre el motor de esquemas, que es un binario, y solo vale para Prisma 7.10.1. Se desconoce la versión de `effect` empaquetada en `cli.js`, así que una versión corregida de `@prisma/config` no corregiría esa copia y `npm audit` seguiría sin verla. El riesgo sigue pendiente: no se ha aplicado ningún `override` ni ninguna actualización forzada. Sigue siendo relevante si la CLI se ejecuta con configuración o código no confiables, por ejemplo en CI con contribuciones externas.

**Imagen de PostgreSQL (`postgres:18-alpine`, digest indicado arriba)**

El servidor PostgreSQL 18.7 es la versión menor vigente de la 18
(soporte hasta el 2030-11-14). En la página de seguridad no hay ninguna
CVE que se corrija después de la 18.7. Los avisos son de paquetes del
sistema base y de binarios auxiliares de la imagen, según `trivy`:

| Componente | Aviso y severidad | Corrección y fuente | Exposición evaluada | Limitaciones |
|---|---|---|---|---|
| `libxml2` 2.13.9-r2 | CVE-2026-86144, alta (NVD). XInclude no propaga `XML_PARSE_NONET`, lo que permite XXE, SSRF o DoS | 2.13.9-r3, en Alpine v3.24 desde el 2026-11-20 | PostgreSQL se compila con `--with-libxml` (Dockerfile oficial). Solo es explotable si se procesan documentos XML no confiables desde SQL, y Nivelia no usa funciones XML | No se ha comprobado si PostgreSQL llega a invocar XInclude. No se ha confirmado que el tag publicado se compilara a partir del Dockerfile actual de la rama principal |
| OpenSSL (`libssl3` y `libcrypto3`) 3.5.9-r0 | CVE-2026-107496, CVE-2026-95691 y CVE-2026-95692, medias; CVE-2026-88822 y CVE-2026-88823, bajas. Afectan a CMS, a clientes QUIC y a AES-GCM-SIV | 3.5.9-r1, en Alpine v3.24 (compilada el 2026-11-18) | `ssl=off` en el contenedor y puertos publicados solo en `127.0.0.1`. PostgreSQL no usa esas funciones en esta configuración | La evaluación es por funcionalidad, sin análisis de código |
| `gosu` (compilado con Go 1.24.6) | 61 CVE de la biblioteca estándar de Go (1 crítica, 25 altas, 31 medias, 3 bajas y 1 sin clasificar en `golang.org/x/sys`) | Go 1.25.13, 1.26.x o posterior, según cada CVE | Solo se ejecuta en el arranque del contenedor, para bajar privilegios. Sus mantenedores indican que no publican nuevas versiones por CVE de interfaces que `gosu` no invoca y piden comprobarlo con `govulncheck` | **Alcanzabilidad no verificada**: no se ha ejecutado `govulncheck` (Go no está instalado) |

Estado: el tag `18-alpine` local coincide con el publicado. Su variante
amd64 es anterior a los paquetes corregidos de `libxml2` y OpenSSL, así
que **todavía no hay ninguna imagen oficial con esas correcciones**.

**Sin avisos conocidos en las fuentes consultadas**

Esto no garantiza que sean seguros.

- **Node.js 24.22.3:** es la última versión 24.x (LTS de mantenimiento, fin de soporte el 2028-04-30) y ya incluye la publicación de seguridad del 2026-11-11.
- **Dependencias de ejecución del frontend:** 0 avisos con `npm audit --omit=dev` y con `trivy`.
- **Backend:** NestJS 12.6.0, Express 5.3.0, `body-parser` 2.4.0, `path-to-regexp` 8.4.2, `qs` 6.17.1, `multer` 2.5.0, `pg` 8.23.1, `@prisma/client` y `@prisma/adapter-pg` 7.10.1: ningún aviso aparte de `effect`.

**Limitaciones generales**

- La auditoría solo cubre los avisos publicados en las fuentes indicadas; no es una auditoría de código.
- Por defecto, `trivy` no analiza las dependencias de desarrollo de npm; para ellas, la fuente es `npm audit`.
- Las conclusiones valen solo para las versiones y el digest analizados.

**Scripts de instalación no aprobados**

npm 11 no ejecuta los scripts de instalación de `prisma` (`preinstall`) ni de `@prisma/engines` (`postinstall`), porque no están aprobados en `allowScripts`. Se mantienen sin aprobar mientras los comandos necesarios funcionen sin ellos: con Prisma 7.10.1 se ha comprobado que funcionan `prisma --version`, `generate`, `migrate status` y `format`, y el binario del motor de esquemas está presente. Si un comando de Prisma falla por falta de un motor, revisa esta decisión antes de aprobar ningún script.

**Acción pendiente y condiciones de revisión**

No se ha aplicado ninguna corrección. Cuando exista una imagen oficial
`18-alpine` reconstruida con los paquetes corregidos, el lote compatible
será:

1. `docker compose pull` y `docker compose up -d --wait`, sin `-v`.
2. Comprobar que el `system_identifier` no cambia (persistencia).
3. Ejecutar `prisma migrate status` en las dos bases y `npm run test:e2e`.
4. Repetir `trivy image`.

Siguen pendientes de decisión:

- fijar la imagen por digest;
- construir una imagen propia con `apk upgrade`;
- aplicar un `override` de `ts-morph` en el frontend;
- ejecutar `govulncheck` sobre `gosu`.

Revisar estos riesgos:

- cuando se publiquen versiones nuevas y compatibles de las dependencias afectadas (`shadcn`, `ts-morph`, Jest, `test-exclude` o Prisma 7, incluido `@prisma/config`);
- cuando se publique una imagen oficial `postgres:18-alpine` reconstruida con los paquetes corregidos;
- antes del despliegue y antes de ejecutar contribuciones externas en CI.

### **2.6. Tests**

Plan de pruebas del MVP.

**Verificación de NIV-7, 2026-12-03 (sobre el árbol de trabajo, con los cambios de NIV-6 ya commiteados):**

| Comando | Dónde | Resultado |
|---|---|---|
| `npm run build`, `npm run lint`, `npm run format:check` | `frontend/` | Sin errores |
| `npm test` | `frontend/` | 220 de 220 (7 archivos) |
| `npm run lint`, `npm run format:check` | `backend/` | Sin errores |
| `npm test` | `backend/` | 122 de 122 (2 suites) |
| `npm run test:e2e` | `backend/` (`db-test`) | 208 de 208 (8 suites) |
| `npm run test:e2e` | `frontend/` (Playwright, Chromium) | 13 de 13 |

El `npm run build` del backend no se ejecutó sobre el árbol de trabajo, para no tocar `backend/dist` mientras había un servidor de desarrollo abierto; se ejecutó en el clon aislado (siguiente párrafo). Las pruebas del backend y de Playwright se ejecutaron una detrás de otra, no a la vez.

**Instalación en un entorno aislado, 2026-12-03:** se exportó `HEAD` con `git archive` a un directorio temporal (sin ningún `.env` ni `node_modules`) y se siguió este README: `npm ci` en `frontend/` y `backend/`, `cp` de los tres `.env.example`, `prisma migrate deploy` en las dos bases, `prisma generate` y `prisma migrate status` («Database schema is up to date!»). Para no tocar los servicios ni los datos del usuario, las bases fueron dos contenedores desechables de `postgres:18-alpine` en los puertos 5450 y 5451, y los `.env` del clon usaron los puertos 3011 y 5183. Resultado en el clon: build, lint y `format:check` de ambas aplicaciones sin errores; Vitest 220 de 220; Jest 122 de 122; e2e del backend 208 de 208; Playwright 13 de 13; `POST /formations` devolvió 201 con `Access-Control-Allow-Origin: http://localhost:5183`; `GET /formations` devolvió el registro, que seguía ahí tras reiniciar el backend; `/docs` y el frontend respondieron 200. Los contenedores y los servidores del clon se detuvieron al terminar.

**Docker Compose real en aislamiento, 2026-12-03:** con el `docker-compose.yml` del clon, otro nombre de proyecto (`docker compose -p nivelia-verify`) y un override temporal que sustituye los puertos publicados por `127.0.0.1:5460` y `127.0.0.1:5461` (`ports: !override`), `docker compose up -d --wait` levantó `db` y `db-test` hasta quedar sanos, con volúmenes propios (`nivelia-verify_db-data` y `nivelia-verify_db-test-data`). En ellos, `prisma migrate deploy` aplicó la migración en las dos bases, `prisma migrate status` respondió «Database schema is up to date!» y `npm run test:e2e` del backend pasó 208 de 208. Tras `docker compose down` y un nuevo `up -d --wait`, el estado de las migraciones se conservó (los volúmenes persisten). Al terminar se hizo `down` y se borraron solo los dos volúmenes temporales, nombrándolos; el override y el `.env` del clon se eliminaron. Los servicios del usuario (`nivelia-db-1` y `nivelia-db-test-1`, volúmenes `nivelia_db-data` y `nivelia_db-test-data`) siguieron activos y sanos durante y después.

**Contraste con las specs vigentes, 2026-12-03:**

- `formation-registry` (17 requisitos): cada requisito tiene pruebas en `backend/src/` o `backend/test/` (comprobado buscando sus casos en los archivos de prueba; no se releyó el cuerpo de las 208 pruebas). La persistencia tras reiniciar se comprobó además a mano en el clon aislado, y la comparación de OpenAPI con README §4 está en `openapi.e2e-spec.ts`. No se encontraron diferencias.
- `formation-registry-ui` (17 requisitos, 56 escenarios): cada escenario tiene una prueba de Vitest o de Playwright cuyo título lo describe (comprobado comparando los títulos de los 220 Vitest y los 13 Playwright con los escenarios; el cuerpo se revisó en la revisión final de NIV-6, no se repitió). No se encontraron diferencias respecto a la spec.
- Diferencias conocidas entre cliente y API, ya documentadas: la excepción de URL (el cliente deja decidir a la API si el navegador no analiza una URL con host no ASCII, `%` o `xn--`, y solo se probó en Chromium) y los saltos de línea, que el campo de texto elimina antes de validar.
- Pendientes de NIV-6, sin cambios: el enlace «Nivelia» sin nombre accesible que indique su destino, el foco al volver a la misma ruta, el mensaje del listado sin `VITE_API_URL` y la región «Guardando…».

Diferencias respecto a este README tal como está escrito:

- `npx playwright install chromium` no se verificó desde cero: el navegador ya estaba en la caché de la máquina, así que no se comprobó la descarga ni el tiempo de una instalación limpia. Lo que sí se comprobó es que, con el navegador instalado, las pruebas de Playwright pasan en el clon.
- El nombre del proyecto Compose y los puertos de esta verificación se cambiaron con un override temporal; el README sigue describiendo los puertos habituales (5432 y 5433).

**Ejecutado a 2026-12-02 (HU-01):**

- Backend: `npm test`, 122 de 122 (DTO y validadores); `npm run test:e2e`, 208 de 208 contra la base de prueba (restricciones de la base, creación, listado, rechazos, valores muy anidados, errores, CORS y comparación de OpenAPI con la sección 4).
- Frontend: `npm run build`, `npm run lint` y `npm run format:check` sin errores; `npm test` (Vitest), 220 de 220 en 7 archivos (cliente HTTP, validación, asignación de errores, listado, formulario, rutas y layout); `npm run test:e2e` (Playwright con Chromium), 13 de 13 contra el backend real y la base de prueba.
- Sin comprobar: lectores de pantalla y otros navegadores. La comprobación manual del flujo la hizo el usuario el 2026-12-03 y la declaró correcta, sin detalle por punto: confirmó los cinco puntos, incluido el estado de error con el backend detenido, y no comprobó manualmente el estado vacío. Las pruebas del avance de esta sección aún no se han implementado.

La validación de URL del cliente usa el analizador del navegador, que en algunos hosts raros difiere del de la API: el cliente deja decidir a la API en esos casos y muestra su rechazo junto al campo (la prueba se hizo solo con Chromium).

- **Unitarias**:
  - **Backend (Jest)**: comprobar el cálculo del avance y de la próxima
    lección pendiente, incluido el caso de una formación sin temario.
  - **Frontend (Vitest)**: comprobar que el formulario «Añadir formación»
    indique qué campos obligatorios faltan antes de enviar la solicitud.
- **Integración (Jest + Supertest con PostgreSQL de prueba)**:
  - Verificar que `POST /formations` devuelva `201 Created` con datos
    válidos y que `GET /formations` incluya la misma formación creada.
  - Verificar que `POST /formations` devuelva `400 Bad Request` cuando
    falte un campo obligatorio, el tipo no esté permitido o la URL sea
    inválida.
- **Extremo a extremo (Playwright)**: crear una formación desde
  «Añadir formación», recargar la página y comprobar que sigue
  apareciendo en «Mis formaciones».

---

## 3. Modelo de Datos

### **3.1. Diagrama del modelo de datos:**

```mermaid
erDiagram
    FORMATION ||--o{ BLOCK : "contiene"
    BLOCK ||--o{ LESSON : "contiene"

    FORMATION {
        uuid id PK "NOT NULL, default uuid"
        varchar_200 name "NOT NULL"
        FormationType type "NOT NULL, enum"
        varchar_100 category "NULL"
        varchar_150 institution "NULL"
        varchar_2048 url "NULL, http/https"
        timestamptz created_at "NOT NULL, default now()"
        timestamptz updated_at "NOT NULL"
    }

    BLOCK {
        uuid id PK "NOT NULL, default uuid"
        uuid formation_id FK "NOT NULL, ON DELETE CASCADE"
        varchar_200 title "NOT NULL"
        int position "NOT NULL, >= 0, UNIQUE(formation_id, position)"
        timestamptz created_at "NOT NULL, default now()"
        timestamptz updated_at "NOT NULL"
    }

    LESSON {
        uuid id PK "NOT NULL, default uuid"
        uuid block_id FK "NOT NULL, ON DELETE CASCADE"
        varchar_200 title "NOT NULL"
        text description "NULL"
        int position "NOT NULL, >= 0, UNIQUE(block_id, position)"
        timestamptz completed_at "NULL = pendiente"
        timestamptz created_at "NOT NULL, default now()"
        timestamptz updated_at "NOT NULL"
    }
```

Evolución prevista para el uso multiusuario: separar el catálogo de formaciones del seguimiento personal. Los usuarios podrán reutilizar fichas existentes y guardar su avance por lección. Las coincidencias por nombre se mostrarán como sugerencias; la reutilización automática requerirá un identificador fiable.

### **3.2. Descripción de entidades principales:**

**Convenciones [Propuesta].** Los identificadores del código y de la API están en inglés. En Prisma los campos de Prisma usan camelCase (createdAt) y se mapean a columnas en snake_case (created_at) (`Formation.createdAt`) y se mapean a tablas y columnas en snake_case (`formations.created_at`) con `@@map` y `@map`. Las claves primarias son UUID.

#### Formation (tabla `formations`)

Representa una formación del usuario. Solo `name` y `type` son obligatorios **[Acordado]**.

| Campo (Prisma / columna) | Tipo | Restricciones | Descripción | Etiqueta en la interfaz |
|---|---|---|---|---|
| `id` / `id` | UUID | PK, NOT NULL | Identificador. | — |
| `name` / `name` | VARCHAR(200) | NOT NULL, 1–200 caracteres sin espacios iniciales o finales (los recorta la API); `CHECK`: no vacío ni solo espacios | Nombre de la formación. | Nombre |
| `type` / `type` | Enum `FormationType` | NOT NULL | Tipo de formación. | Tipo de formación |
| `category` / `category` | VARCHAR(100) | NULL | Área de estudio, texto libre. | Categoría temática |
| `institution` / `institution` | VARCHAR(150) | NULL | Quién ofrece la formación o dónde se sigue, texto libre. | Institución o plataforma |
| `url` / `url` | VARCHAR(2048) | NULL; si existe, URL absoluta `http` o `https` sin credenciales (lo valida la API) | Enlace a la formación original. | URL |
| `createdAt` / `created_at` | TIMESTAMPTZ | NOT NULL, `now()` | Fecha de alta. Ordena el listado. | — |
| `updatedAt` / `updated_at` | TIMESTAMPTZ | NOT NULL, `@updatedAt` | Última modificación. | — |

**Longitudes en la base de datos.** `VARCHAR(n)` nunca almacena más de `n` caracteres. En una escritura SQL directa, si el exceso está formado solo por espacios finales (U+0020), PostgreSQL trunca el texto a `n` sin error; cualquier otro exceso rechaza la escritura. La API no depende de ese comportamiento: recorta y valida las longitudes antes de escribir (sección 4).

Relación: una formación tiene de 0 a N bloques (1:N). Si no tiene bloques ni lecciones, la formación es válida y se muestra «Sin temario».

**Enum `FormationType`:**

| Valor técnico | Etiqueta en la interfaz |
|---|---|
| `COURSE` | Curso |
| `SPECIALIZED_PROGRAM` | Programa especializado |
| `DIPLOMA` | Diplomado |
| `MASTERS` | Maestría |
| `DOCTORATE` | Doctorado |
| `SELF_STUDY_PATH` | Ruta de autoestudio |
| `OTHER` | Otro |

> La categoría temática y la institución o plataforma son texto libre en el MVP **[Propuesta]**. Convertirlas en catálogos o en entidades propias queda para una evolución futura.

#### Block (tabla `blocks`)

Agrupa las lecciones de una formación (por ejemplo, «Módulo 1» o «Nivel 1 — Fundamentos»).

| Campo (Prisma / columna) | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` / `id` | UUID | PK, NOT NULL | Identificador. |
| `formationId` / `formation_id` | UUID | FK → `formations.id`, NOT NULL, `ON DELETE CASCADE` | Formación a la que pertenece. |
| `title` / `title` | VARCHAR(200) | NOT NULL, 1–200 caracteres | Nombre del bloque. |
| `position` / `position` | INTEGER | NOT NULL, ≥ 0, UNIQUE (`formation_id`, `position`) | Orden dentro de la formación. |
| `createdAt` / `created_at` | TIMESTAMPTZ | NOT NULL | Fecha de alta. |
| `updatedAt` / `updated_at` | TIMESTAMPTZ | NOT NULL | Última modificación. |

Relaciones: N:1 con Formation; 1:N con Lesson.

#### Lesson (tabla `lessons`)

Unidad mínima del temario. Es lo que se marca como completado.

| Campo (Prisma / columna) | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` / `id` | UUID | PK, NOT NULL | Identificador. |
| `blockId` / `block_id` | UUID | FK → `blocks.id`, NOT NULL, `ON DELETE CASCADE` | Bloque al que pertenece. |
| `title` / `title` | VARCHAR(200) | NOT NULL, 1–200 caracteres | Título de la lección. |
| `description` / `description` | TEXT | NULL | Detalle y subtítulos internos de la lección. |
| `position` / `position` | INTEGER | NOT NULL, ≥ 0, UNIQUE (`block_id`, `position`) | Orden dentro del bloque. |
| `completedAt` / `completed_at` | TIMESTAMPTZ | NULL | Fecha en que se marcó como completada; `NULL` = pendiente. |
| `createdAt` / `created_at` | TIMESTAMPTZ | NOT NULL | Fecha de alta. |
| `updatedAt` / `updated_at` | TIMESTAMPTZ | NOT NULL | Última modificación. |

Relación: N:1 con Block. La relación con Formation es indirecta, a través del bloque.

#### Orden del temario

- El orden se guarda explícitamente en `position`, sin depender de la fecha de creación.
- Los bloques se ordenan por `blocks.position` dentro de su formación y las lecciones por `lessons.position` dentro de su bloque.
- Para listar el temario completo de una formación en una sola consulta, se usa `ORDER BY blocks.position, lessons.position`.
- Las restricciones `UNIQUE (formation_id, position)` en `blocks` y `UNIQUE (block_id, position)` en `lessons` evitan posiciones duplicadas dentro del mismo listado. Se permiten saltos en la numeración, por ejemplo `10, 20, 30`.

#### Lecciones completadas, avance y próxima lección

- Una lección se considera completada si `completed_at` contiene una fecha   y hora. Al desmarcarla, el campo vuelve a `NULL`. En el MVP de un solo usuario, el estado de avance se guarda en la propia lección.
- El avance de una formación se calcula como `(lecciones completadas / total de lecciones) × 100` y se redondea hacia
  abajo a un porcentaje entero. Si no hay lecciones, se muestra «Sin temario».
- La próxima lección es la primera pendiente según el orden de los bloques y las lecciones. Si no hay lecciones pendientes, no se muestra una próxima.
- El porcentaje se calcula al consultar la formación; no se guarda en una columna independiente.
- Las sugerencias de IA (HU-04) se muestran al solicitarlas. El historial de sugerencias queda fuera del MVP.

---

## 4. Especificación de la API

**[Acordado]** API REST documentada con OpenAPI. Los dos endpoints siguientes son **el contrato del primer flujo de la Entrega 2** (HU-01): crear una formación y listarla. Los endpoints de temario (HU-02), avance (HU-03) y sugerencias (HU-04) se especificarán más adelante. [POR COMPLETAR]

**Correspondencia de nombres.** Los campos JSON de la API coinciden con los campos del modelo Prisma `Formation` (sección 3.2): `id`, `name`, `type`, `category`, `institution`, `url`, `createdAt`, `updatedAt`. Solo cambia la columna física en snake_case.

**Reglas de validación [Acordado]:**

Se recortan los espacios iniciales y finales solo de los valores de tipo string. Un valor de otro tipo (número, booleano, objeto o array) en un campo de texto se rechaza con `400`; no se convierte a texto. Las longitudes máximas se comprueban sobre el valor ya recortado, en caracteres Unicode. Un campo de texto que contenga el carácter nulo (U+0000) o un carácter suplente suelto (U+D800–U+DFFF sin pareja) se rechaza con `400`; el resto del Unicode válido, incluidos los emojis, se conserva.

`POST /formations` solo admite `Content-Type: application/json` (se aceptan parámetros como `charset=utf-8`). Otro tipo, o su ausencia, devuelve `415`. Un JSON mal formado devuelve `400`.

**Tamaño del cuerpo.** El límite es de 102400 bytes (100 KiB), medidos tras descomprimir: un cuerpo `application/json` o `application/x-www-form-urlencoded` que lo supere devuelve `413`, igual que un formulario con más de 1000 parámetros. En esos dos tipos, los errores de lectura del cuerpo preceden al `415` (un formulario con más de 32 niveles de anidamiento devuelve `400`).

| Campo | Obligatorio | Regla |
|---|---|---|
| `name` | Sí | String; se recorta; 1–200 caracteres. Si queda vacío tras recortar (`""` o solo espacios), se rechaza con `400`; nunca se convierte a `null`. |
| `type` | Sí | Uno de los valores de `FormationType`. |
| `category` | No | Se puede omitir o enviar `null`. Si es string, se recorta; si queda vacío, se guarda como `null`; si no, hasta 100 caracteres. |
| `institution` | No | Se puede omitir o enviar `null`. Si es string, se recorta; si queda vacío, se guarda como `null`; si no, hasta 150 caracteres. |
| `url` | No | Se puede omitir o enviar `null`. Si es string, se recorta; si queda vacío, se guarda como `null`; si no, debe ser una URL absoluta `http` o `https` (sin distinguir mayúsculas), sin usuario ni contraseña, de hasta 2048 caracteres. Se guarda tal como se envía, solo recortada. |
| Otros campos | — | Se rechazan con `400`. `id`, `createdAt` y `updatedAt` los asigna el servidor. |

Un campo opcional omitido, `null` o vacío tras recortar se devuelve como `null` en el recurso creado.

```yaml
openapi: 3.0.3
info:
  title: Nivelia API
  version: 0.1.0
  description: >
    Contrato del primer flujo de la Entrega 2 (HU-01): crear y listar formaciones.
paths:
  /formations:
    post:
      tags: [Formations]
      operationId: createFormation
      summary: Crear una formación
      description: >
        Registra una formación. Solo `name` y `type` son obligatorios.
        La formación se crea sin temario.
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateFormationRequest'
            examples:
              minima:
                summary: Solo campos obligatorios
                value:
                  name: AI4Devs
                  type: SPECIALIZED_PROGRAM
              completa:
                summary: Con campos opcionales
                value:
                  name: AI4Devs
                  type: SPECIALIZED_PROGRAM
                  category: IA
                  institution: LIDR
                  url: https://example.com/ai4devs
      responses:
        '201':
          description: Formación creada.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Formation'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b0c
                name: AI4Devs
                type: SPECIALIZED_PROGRAM
                category: IA
                institution: LIDR
                url: https://example.com/ai4devs
                createdAt: '2026-11-16T10:00:00.000Z'
                updatedAt: '2026-11-16T10:00:00.000Z'
        '400':
          description: >
            Datos inválidos: falta `name` o `type`, `name` queda vacío tras recortar,
            `type` no está en el enum, un campo de texto no es string, se supera
            una longitud máxima, `url` no vacía no es una URL absoluta http/https,
            un texto contiene U+0000 o un carácter suplente suelto, `url` lleva usuario o
            contraseña, se envía un campo no permitido o el cuerpo
            no es un objeto JSON válido.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              example:
                statusCode: 400
                message:
                  - name should not be empty
                  - type must be one of the following values: COURSE, SPECIALIZED_PROGRAM, DIPLOMA, MASTERS, DOCTORATE, SELF_STUDY_PATH, OTHER
                error: Bad Request
        '413':
          description: >
            El cuerpo supera 102400 bytes (100 KiB), ya descomprimido, o un
            formulario `urlencoded` supera 1000 parámetros.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              example:
                statusCode: 413
                message: request entity too large
        '415':
          description: >
            `Content-Type` ausente o distinto de `application/json`,
            o codificación de caracteres no admitida.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              example:
                statusCode: 415
                message: Unsupported Media Type
        '500':
          $ref: '#/components/responses/InternalError'
    get:
      tags: [Formations]
      operationId: listFormations
      summary: Listar formaciones («Mis formaciones»)
      description: >
        Devuelve todas las formaciones registradas, ordenadas por `createdAt`
        descendente (las más recientes primero). Sin paginación en el MVP.
      responses:
        '200':
          description: Listado de formaciones (puede estar vacío).
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Formation'
              example:
                - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b0c
                  name: AI4Devs
                  type: SPECIALIZED_PROGRAM
                  category: IA
                  institution: LIDR
                  url: null
                  createdAt: '2026-11-16T10:00:00.000Z'
                  updatedAt: '2026-11-16T10:00:00.000Z'
        '500':
          $ref: '#/components/responses/InternalError'
components:
  schemas:
    FormationType:
      type: string
      description: >
        COURSE = Curso; SPECIALIZED_PROGRAM = Programa especializado;
        DIPLOMA = Diplomado; MASTERS = Maestría; DOCTORATE = Doctorado;
        SELF_STUDY_PATH = Ruta de autoestudio; OTHER = Otro.
      enum: [COURSE, SPECIALIZED_PROGRAM, DIPLOMA, MASTERS, DOCTORATE, SELF_STUDY_PATH, OTHER]
    CreateFormationRequest:
      type: object
      additionalProperties: false
      required: [name, type]
      properties:
        name:
          type: string
          minLength: 1
          maxLength: 200
          pattern: '\S'
          description: >
            Nombre de la formación. Se recortan los espacios iniciales y finales;
            la longitud se comprueba tras recortar. Vacío o solo espacios → 400.
        type:
          $ref: '#/components/schemas/FormationType'
        category:
          type: string
          nullable: true
          maxLength: 100
          description: >
            Categoría temática. Se recorta; la longitud se comprueba tras recortar.
            Omitida, `null`, `""` o solo espacios se guarda como `null`.
        institution:
          type: string
          nullable: true
          maxLength: 150
          description: >
            Institución o plataforma. Se recorta; la longitud se comprueba tras recortar.
            Omitida, `null`, `""` o solo espacios se guarda como `null`.
        url:
          type: string
          nullable: true
          maxLength: 2048
          pattern: '^\s*$|^\s*[Hh][Tt][Tt][Pp][Ss]?://'
          description: >
            URL de la formación original. Se recorta; la longitud se comprueba tras
            recortar. Omitida, `null`, `""` o solo espacios se guarda como `null`.
            Si no queda vacía, debe ser una URL absoluta `http` o `https`
            (sin distinguir mayúsculas), sin usuario ni contraseña.
    Formation:
      type: object
      required: [id, name, type, category, institution, url, createdAt, updatedAt]
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        type:
          $ref: '#/components/schemas/FormationType'
        category:
          type: string
          nullable: true
        institution:
          type: string
          nullable: true
        url:
          type: string
          nullable: true
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
    ErrorResponse:
      type: object
      required: [statusCode, message]
      properties:
        statusCode:
          type: integer
        message:
          oneOf:
            - type: string
            - type: array
              items:
                type: string
        error:
          type: string
  responses:
    InternalError:
      description: Error inesperado del servidor.
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
          example:
            statusCode: 500
            message: Internal server error
```

> La URL de los ejemplos (`https://example.com/...`) es ilustrativa. En local, el servidor base es `http://localhost:3001` (puerto configurable con `PORT`), y el backend publica este contrato en `/docs` y `/docs-json`. El servidor de un despliegue se definirá más adelante. [POR COMPLETAR]

---

## 5. Historias de Usuario

**Historia de Usuario 1 — HU-01: Registrar y consultar formaciones**

> **Como** persona que estudia en varias plataformas,
> **quiero** registrar mis formaciones y verlas en un solo listado,
> **para** saber en todo momento qué estoy estudiando y dónde.

Criterios de aceptación:

1. **Dado que** estoy en «Mis formaciones», **cuando** pulso «Añadir formación», **entonces** veo un formulario con Nombre y Tipo de formación como obligatorios y Categoría temática, Institución o plataforma y URL como opcionales.
2. **Dado que** completo solo el nombre y el tipo, **cuando** guardo, **entonces** la formación se crea y aparece en «Mis formaciones».
3. **Dado que** guardé una formación, **cuando** recargo la página, **entonces** la formación sigue apareciendo en el listado.
4. **Dado que** dejo vacío el nombre o el tipo, **cuando** intento guardar, **entonces** no se crea la formación y se indica qué campo falta.
5. **Dado que** escribo una URL que no empieza por `http://` o `https://`, **cuando** intento guardar, **entonces** se muestra un error de formato y no se crea la formación.
6. El selector de tipo ofrece exactamente: Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio y Otro.
7. **Dado que** una formación tiene URL, **cuando** pulso su enlace, **entonces** la formación original se abre en una pestaña nueva. Si no tiene URL, no se muestra enlace.
8. **Dado que** una formación no tiene temario, **cuando** la veo en el listado, **entonces** muestra «Sin temario».
9. **Dado que** no tengo formaciones, **cuando** abro «Mis formaciones», **entonces** veo un estado vacío con la acción «Añadir formación».

**Historia de Usuario 2 — HU-02: Organizar el temario**

> **Como** persona que sigue una formación,
> **quiero** organizar su temario en bloques y lecciones,
> **para** tener una estructura que pueda seguir aunque la plataforma original no la muestre o la haya creado por mi cuenta.

Criterios de aceptación:

1. **Dado que** tengo una formación sin temario, **cuando** abro su detalle, **entonces** puedo añadir un bloque con un título libre (por ejemplo, «Módulo 1» o «Nivel 1 — Fundamentos»).
2. **Dado que** existe un bloque, **cuando** añado una lección con título y, opcionalmente, una descripción, **entonces** la lección aparece dentro de ese bloque al final del orden actual.
3. Puedo editar el título de un bloque y el título y la descripción de una lección.
4. Puedo cambiar el orden de los bloques dentro de la formación y de las lecciones dentro de su bloque, y el nuevo orden se mantiene al recargar la página.
5. **Dado que** elimino un bloque, **cuando** confirmo la acción, **entonces** se eliminan también sus lecciones.
6. Un bloque o una lección no se pueden guardar con el título vacío.
7. El temario solo admite dos niveles (bloque → lección); los subtítulos internos se escriben en la descripción de la lección.

**Historia de Usuario 3 — HU-03: Marcar lecciones y consultar el avance**

> **Como** persona que retoma una formación,
> **quiero** marcar las lecciones que terminé y ver mi avance y la próxima lección pendiente,
> **para** continuar desde donde lo dejé.

Criterios de aceptación:

1. **Dado que** una lección está pendiente, **cuando** la marco como completada, **entonces** queda marcada y el cambio se mantiene al recargar la página.
2. **Dado que** una lección está completada, **cuando** la desmarco, **entonces** vuelve a estar pendiente.
3. **Dado que** una formación tiene 10 lecciones y 4 completadas, **cuando** consulto el avance, **entonces** veo 40 %.
4. **Dado que** una formación no tiene lecciones, **cuando** consulto el avance, **entonces** veo «Sin temario» en lugar de un porcentaje.
5. **Dado que** hay lecciones pendientes, **cuando** consulto la formación, **entonces** veo como próxima lección la primera pendiente según el orden de bloques y lecciones, aunque haya lecciones completadas después de ella.
6. **Dado que** todas las lecciones están completadas, **cuando** consulto la formación, **entonces** veo 100 % y no se muestra próxima lección pendiente.
7. El avance y la próxima lección pendiente se ven en «Mis formaciones» y en el detalle de la formación.

**Historia de Usuario 4 — HU-04: Recibir sugerencias de proyectos de práctica**

> **Como** persona que quiere aplicar lo que aprende,
> **quiero** recibir ideas de proyectos basadas en las lecciones que completé,
> **para** practicar con algo concreto y entender por qué se me sugiere.

Criterios de aceptación:

1. **Dado que** una formación tiene al menos una lección completada, **cuando** pido una sugerencia, **entonces** recibo una o más ideas de proyecto, cada una con título y descripción breve.
2. Cada sugerencia indica qué lecciones completadas la respaldan, y todas las lecciones citadas existen en la formación y están marcadas como completadas.
3. Junto a las sugerencias se muestra un aviso: completar lecciones no demuestra dominio del tema.
4. **Dado que** una formación no tiene lecciones completadas, **cuando** intento pedir una sugerencia, **entonces** no se llama al servicio de IA y se explica qué necesito: añadir temario (si no lo hay) y marcar al menos una lección como completada.
5. **Dado que** el servicio de IA falla o no responde, **cuando** pido una sugerencia, **entonces** veo un mensaje de error que me permite reintentar, y mis formaciones y mi progreso no cambian.
6. Al servicio de IA solo se envían los títulos y descripciones de las lecciones completadas y los datos de la ficha de la formación necesarios para la sugerencia.

- **Cantidad:** cada petición devuelve hasta tres sugerencias de proyectos de práctica.
- **Alcance:** las sugerencias se generan para la formación seleccionada, a partir de sus lecciones marcadas como completadas. Cada sugerencia explica en qué lecciones se basa. Si no hay lecciones completadas, se informa al usuario y no se generan sugerencias.
- **Historial:** las sugerencias se muestran al solicitarlas y no se guardan. El historial y las sugerencias que combinan varias formaciones quedan fuera del MVP.

---

## 6. Tickets de Trabajo

Los tres tickets implementan **HU-01** y forman el primer flujo de la Entrega 2. Las tareas previas y de cierre complementan esos tickets: preparan la base técnica (plan, scaffolding y entorno de base de datos) y verifican y documentan el resultado. No modifican el alcance de HU-01.

**Definición de terminado del flujo:** el flujo termina cuando creo una formación desde el formulario «Añadir formación» y compruebo que sigue en «Mis formaciones» después de recargar la página.

**Orden de trabajo de HU-01:** el trabajo se organiza en dos etapas.

*Etapa 1 — Preparación de la base técnica (sin OpenSpec).*

1. **[Tarea previa] Plan técnico de la base.** Decidir y revisar las herramientas, la estructura, la configuración y las comprobaciones del scaffolding y del entorno de base de datos, de forma coherente con las secciones 2.1 a 2.6.
2. **[Tarea previa] Scaffolding de frontend y backend.** Crear `frontend/` (React + TypeScript + Vite, Tailwind CSS 4 y shadcn/ui) y `backend/` (NestJS + TypeScript) con la estructura de la sección 2.3 y los scripts de desarrollo, build, lint y pruebas.
3. **[Tarea previa] Entorno de base de datos.** Configurar PostgreSQL local con Docker Compose, inicializar Prisma sin modelos de dominio, preparar el servicio compartido de acceso a datos y la conexión, y documentar las variables en `.env.example` (dependencias del Ticket 1).

*Etapa 2 — Desarrollo de HU-01 con OpenSpec.* Antes de implementar cada paso, se prepara y revisa su especificación con OpenSpec (propuesta, diseño, requisitos y tareas), coherente con las secciones 3.2, 4 y 5. El flujo de OpenSpec se dirige manualmente y cada artefacto se revisa antes de generar el siguiente.

4. **Backend — Tickets 1 y 2.** Primero, el modelo `Formation` y la migración de `formations`, revisada antes de aplicarla (Ticket 1); después, los endpoints `POST /formations` y `GET /formations` (Ticket 2).
5. **Frontend — Ticket 3.** Formulario «Añadir formación» y listado «Mis formaciones».
6. **[Tarea de cierre] Verificación y documentación.** Ejecutar las pruebas de la sección 2.6 y comprobar el flujo completo «crear → recargar → sigue en el listado»; contrastar lo implementado con las especificaciones revisadas; registrar qué se ejecutó y su resultado; completar las instrucciones de instalación (sección 1.4) y actualizar el registro de IA (`prompts.md`).

Esta sección describe el plan de trabajo. Los estados, responsables, prioridades y dependencias operativas de los tickets y las tareas se gestionan en Jira (proyecto Nivelia, clave `NIV`) y se consultan allí; este documento no los replica.

**Ticket 1 — [Base de datos] Crear el modelo `Formation` y la migración de `formations`**

- **Historia:** HU-01.
- **Objetivo:** persistir formaciones en PostgreSQL con Prisma, según el modelo de la sección 3.2.
- **Dependencias:** proyecto backend inicializado con Prisma y una instancia de PostgreSQL accesible mediante `DATABASE_URL`.
- **Tareas:**
  1. Definir el enum `FormationType` con los siete valores de la sección 3.2.
  2. Definir el modelo `Formation` con `id` (UUID por defecto), `name`, `type`, `category?`, `institution?`, `url?`, `createdAt` y `updatedAt`, con longitudes `@db.VarChar` y mapeo a `formations` en snake_case.
  3. Generar la migración inicial con `prisma migrate dev` y versionarla en `backend/prisma/migrations/`.
  4. Añadir a la migración una restricción `CHECK` que impida un `name` vacío o solo con espacios. No crear por ahora un índice sobre `created_at`. [Acordado]
  5. Comprobar que `DATABASE_URL` sigue documentada en `.env.example` (se documenta al preparar el entorno de base de datos).
- **Criterios de aceptación:**
  - La migración se aplica sin errores sobre una base de datos vacía y crea la tabla `formations` y el tipo enum.
  - Insertar un registro solo con `name` y `type` funciona; `category`, `institution` y `url` quedan en `NULL`.
  - Insertar sin `name` o sin `type`, o con un `type` fuera del enum, falla por restricción de la base de datos.
  - Insertar un `name` vacío o solo con espacios falla por restricción de la base de datos.
  - El cliente de Prisma generado expone el modelo `Formation` con los tipos esperados.
- **Fuera de alcance:** tablas `blocks` y `lessons` (HU-02).

**Ticket 2 — [Backend] Implementar y validar `POST /formations` y `GET /formations` en NestJS**

- **Historia:** HU-01.
- **Objetivo:** exponer el contrato de la sección 4 para crear y listar formaciones.
- **Dependencias:** Ticket 1.
- **Tareas:**
  1. Crear el módulo `formations` con su controlador y su servicio, que usa el `PrismaService` compartido preparado con el entorno de base de datos.
  2. Crear `CreateFormationDto` con `class-validator` y `class-transformer`, según las reglas de validación de la sección 4: `name` obligatorio (recorte y 1–200; vacío tras recortar → `400`), `type` en el enum, `category` (≤ 100), `institution` (≤ 150) y `url` (absoluta http/https, ≤ 2048) opcionales, que aceptan omisión o `null`. Solo se recortan valores string; los de otro tipo se rechazan sin convertirlos a texto. Solo en los tres opcionales, un valor vacío tras recortar se convierte en `null`. U+0000 y los suplentes sueltos se rechazan con `400`, igual que una `url` con usuario o contraseña.
  3. Activar un `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted` y `transform`. En `POST /formations`, admitir solo `application/json` (`415` en otro caso) y rechazar toda clave no permitida del cuerpo original.
  4. `POST /formations`: guarda la formación y devuelve `201` con el recurso creado.
  5. `GET /formations`: devuelve `200` con todas las formaciones ordenadas por `createdAt` descendente (array vacío si no hay).
  6. Configurar CORS para el origen del frontend.
  7. Publicar la documentación OpenAPI con `@nestjs/swagger` y comprobar que coincide con la sección 4.
  8. Escribir pruebas unitarias del DTO y de integración de ambos endpoints.
- **Criterios de aceptación:**
  - `POST` con solo `name` y `type` devuelve `201` y el cuerpo incluye `id`, `createdAt`, `updatedAt` y `null` en los opcionales.
  - `POST` con `category`, `institution` o `url` como `null`, cadena vacía o solo espacios guarda `null` en esos campos.
  - `POST` sin `name`, con `name` vacío o solo espacios, sin `type`, con `type` inválido, con un campo de texto que no es string, con `url` no vacía que no es una URL absoluta http/https, superando una longitud o con un campo no permitido devuelve `400` con el formato `ErrorResponse`, y no se crea ningún registro.
  - `POST` con un texto que contiene U+0000, con claves como `__proto__` o `constructor` o con un JSON mal formado devuelve `400`, y no se crea ningún registro.
  - `POST` con un carácter suplente suelto o con una `url` que lleva usuario o contraseña devuelve `400`, y no se crea ningún registro.
  - `POST` sin `Content-Type: application/json` devuelve `415` y no se crea ningún registro.
  - `POST` con un cuerpo de más de 102400 bytes devuelve `413` y no se crea ningún registro.
  - `GET` devuelve las formaciones creadas, la más reciente primero.
  - La documentación OpenAPI generada muestra ambos endpoints con los esquemas de la sección 4.
  - Las pruebas de integración pasan contra una base de datos de prueba.

**Ticket 3 — [Frontend] Construir el formulario «Añadir formación» y el listado «Mis formaciones» en React**

- **Historia:** HU-01.
- **Objetivo:** permitir crear una formación desde la interfaz y verla en el listado, también después de recargar.
- **Dependencias:** Ticket 2 (o un mock del contrato de la sección 4 para avanzar en paralelo); proyecto Vite con Tailwind CSS 4 y shadcn/ui configurado.
- **Tareas:**
  1. Crear un cliente HTTP con `createFormation` y `listFormations`, y los tipos TypeScript derivados del contrato.
  2. Vista «Mis formaciones»: carga `GET /formations`; muestra nombre, tipo (etiqueta en español), institución o plataforma, categoría, «Sin temario» y un enlace a la URL si existe (pestaña nueva, `rel="noopener noreferrer"`); estado de carga, estado vacío y estado de error.
  3. Formulario «Añadir formación» con componentes de shadcn/ui: Nombre, Tipo de formación (selector con los siete valores), Categoría temática, Institución o plataforma y URL; validación en el cliente coherente con la sección 4.
  4. Al guardar: deshabilitar el botón mientras se envía, mostrar los errores `400` junto a cada campo, y en caso de éxito cerrar o limpiar el formulario y actualizar el listado.
  5. Prueba de extremo a extremo del flujo completo.
- **Criterios de aceptación:**
  - Puedo crear una formación rellenando solo el nombre y el tipo, y aparece en «Mis formaciones» sin recargar.
  - Tras recargar la página, la formación sigue en el listado (los datos vienen de la API).
  - Si dejo vacío el nombre o el tipo, o escribo una URL inválida, se muestra el error y no se envía la petición.
  - Si la formación tiene URL, el enlace abre la formación original en una pestaña nueva.
  - El formulario se puede completar y enviar solo con teclado y cada campo tiene su etiqueta visible.
  - La prueba de extremo a extremo «crear → recargar → sigue en el listado» pasa.

---

## 7. Pull Requests

No aplica para la Entrega 1.
