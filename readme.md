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

**Convención de este documento.** Este README documenta el producto desde la Entrega 1 y se actualiza durante la implementación. A 2026-12-03 están implementados y probados el backend y el frontend de HU-01, y el usuario comprobó manualmente el flujo con los servidores de desarrollo; falta el despliegue. A 2026-12-26, HU-02 (organizar el temario, [KAN-2](https://technanobig.atlassian.net/browse/KAN-2)) está implementada en el backend y en el frontend y probada con pruebas automáticas; el usuario completó una comprobación manual el 2026-12-26 (alcance exacto en la sección 2.6, anterior a las últimas correcciones y no repetida después) y **aprobó la historia ese mismo día** con la evidencia y las limitaciones documentadas. Cada decisión se marca así:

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

Referencia del alcance del MVP, con lo implementado, lo previsto, lo que queda fuera y las decisiones pendientes: [docs/prd/alcance-mvp.md](docs/prd/alcance-mvp.md).

Funcionalidades imprescindibles del MVP **[Acordado]**:

1. **Registrar y consultar formaciones** (HU-01)
   - Nombre y tipo obligatorios.
   - Categoría temática, institución o plataforma y URL opcionales.
   - Se puede guardar una formación sin temario y completarlo después.
   - Si la formación tiene URL, el usuario puede abrir la formación original.
   - En la interfaz: «Mis formaciones» (listado) y «Añadir formación» (alta).

2. **Organizar el temario manualmente** (HU-02)
   - Se entrega un detalle de formación al que se llega desde el enlace en el nombre, en «Mis formaciones». Muestra el nombre y el temario, o un estado vacío con la acción «Añadir bloque». Con HU-03 muestra también el avance, la próxima lección y un control para marcar cada lección; las sugerencias corresponden a HU-04.
   - Alta, edición, borrado con confirmación y reordenación (Subir y Bajar) de bloques y lecciones. Eliminar un bloque elimina sus lecciones.
   - Estructura de dos niveles: Formación → Bloques → Lecciones.
   - El bloque admite cualquier nombre («Módulo 1», «Nivel 1 — Fundamentos»).
   - Los subtítulos internos de una lección van en su descripción.
   - Fuera de HU-02: mover lecciones entre bloques y editar o borrar la formación.
   - Criterios de aceptación completos: [KAN-2](https://technanobig.atlassian.net/browse/KAN-2).
   - Una maestría o un doctorado se pueden registrar, pero el MVP no modela jerarquías académicas adicionales (semestre → asignatura → unidad).

3. **Marcar lecciones y consultar el avance** (HU-03)
   - Marcar y desmarcar lecciones como completadas.
   - Avance = lecciones completadas / total de lecciones de la formación.
   - Si la formación no tiene lecciones, se muestra «Sin temario».
   - Se muestra la próxima lección pendiente según el orden del temario.
   - **Implementada, probada con pruebas automáticas, comprobada manualmente y aprobada por el usuario** (2026-12-26, con las limitaciones documentadas en §2.6); «Completado» en Jira. Marcar y desmarcar se hace en el detalle; el avance y la próxima lección se ven en el detalle y en «Mis formaciones».
   - Fuera de HU-03: fecha de completado visible, historial y estadísticas, marcar un bloque entero y sincronizar el progreso con otras plataformas.
   - Criterios de aceptación completos: [KAN-7](https://technanobig.atlassian.net/browse/KAN-7).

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

La interfaz de HU-01 («Mis formaciones» y «Añadir formación») está implementada. HU-02 añade el detalle de formación (`/formations/:formationId`) con el temario editable: está implementada, probada con pruebas automáticas, comprobada manualmente por el usuario el 2026-12-26 (alcance exacto en la sección 2.6) y aprobada por el usuario el mismo día. [POR COMPLETAR: capturas o vídeo del flujo]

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
- **Detalle de formación**: datos de la ficha, temario editable, avance, próxima lección pendiente y sección de sugerencias. Se entrega por fases: HU-02 (implementada) aporta el nombre y el temario editable; HU-03 (implementada) aporta el avance, la próxima lección y el marcado de cada lección; las sugerencias llegan con HU-04.

### **1.4. Instrucciones de instalación:**

Estado: están creados el scaffolding, el entorno de base de datos y HU-01: el backend (modelo `Formation`, su migración, `POST /formations` y `GET /formations`) y el frontend («Mis formaciones» en `/` y «Añadir formación» en `/formations/new`). No hay datos de ejemplo; la demo local está descrita más abajo. El usuario comprobó el flujo manualmente el 2026-12-03 (sin detalle por punto). HU-02 añade las tablas `blocks` y `lessons` (migración `create_blocks_and_lessons`: tras actualizar el código, `npx prisma migrate deploy` en cada base y `npx prisma generate`; `make setup` lo hace), las operaciones del temario de la sección 4 y el detalle de formación en `/formations/:formationId`.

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
4. Corrige la URL a `https://example.com` y guarda. Vuelves a «Mis formaciones» y la formación aparece arriba, con su enlace a la formación original (se abre en una pestaña nueva) y su nombre enlazado al detalle. Cada tarjeta muestra su avance: «Sin temario» mientras la formación no tenga lecciones (HU-03).
5. Recarga la página (F5): la formación sigue en el listado, porque viene de la API y de PostgreSQL.
6. Opcional: `curl http://localhost:3001/formations` muestra el mismo registro, y `http://localhost:3001/docs` la documentación OpenAPI.

**Demo local del flujo de HU-02**

Con los dos servidores arrancados y al menos una formación creada:

1. En «Mis formaciones», pulsa el **nombre** de una formación: se abre su detalle (`/formations/<id>`), con el nombre y, si no tiene bloques, el estado vacío con «Añadir bloque».
2. Pulsa «Añadir bloque», escribe «Módulo 1» y guarda (con el título vacío se indica el campo y no se envía nada). Añade un segundo bloque.
3. En «Módulo 1», pulsa «Añadir lección»: escribe un título y, si quieres, una descripción en varias líneas. Añade dos lecciones y una en «Módulo 2».
4. Usa «Subir» y «Bajar» en un bloque y en una lección (el primero no puede subir ni el último bajar) y recarga la página (F5): el orden se conserva.
5. Edita el título de un bloque y el título y la descripción de una lección.
6. Elimina una lección y, después, un bloque: ambas acciones piden confirmación, y al cancelar no cambia nada. Eliminar un bloque elimina sus lecciones.
7. Abre `/formations/00000000-0000-4000-8000-000000000000`: aparece «Formación no encontrada» con un enlace a «Mis formaciones».
8. Vuelve al listado: cada tarjeta muestra su avance (HU-03): «Sin temario» si la formación no tiene lecciones.

**Demo local del flujo de HU-03**

Con los dos servidores arrancados y una formación con al menos dos bloques y cinco lecciones (por ejemplo, la del flujo de HU-02):

1. Abre el detalle de la formación: arriba, la sección «Avance» muestra «0 %», la barra y la «Próxima lección» con el título de su bloque. Cada lección tiene un botón «Completada» y, al lado, «Pendiente».
2. Pulsa «Completada» en la primera lección: pasa a «Completada», el porcentaje sube (con 5 lecciones, «20 %») y la próxima lección es la segunda. Recarga (F5): se conserva.
3. Marca la tercera lección y deja la segunda sin marcar: la próxima lección sigue siendo la segunda (la primera pendiente según el orden).
4. Desmarca la primera: vuelve a «Pendiente», sin pedir confirmación, y vuelve a ser la próxima lección.
5. Con el teclado: enfoca el botón con el tabulador y pulsa Intro (marca) y después Espacio (desmarca).
6. Marca todas las lecciones: «100 %» y ya no hay «Próxima lección».
7. Vuelve a «Mis formaciones»: la tarjeta muestra el mismo avance y la misma próxima lección (como texto, sin enlace propio).
8. Crea una formación sin lecciones, o con solo bloques vacíos: su detalle y su tarjeta muestran «Sin temario» en lugar de un porcentaje.

**Guion del vídeo de 2–3 minutos [POR GRABAR: no existe ninguna grabación]**

| Tiempo | Qué se ve | Qué se dice |
|---|---|---|
| 0:00–0:20 | Terminal con `docker compose ps` (ambos servicios sanos) y los dos servidores arrancados | Nivelia registra las formaciones que sigues; esta demo es local, de un solo usuario y sin inicio de sesión. |
| 0:20–0:40 | «Mis formaciones» en `localhost:5173` | La página inicial lista las formaciones que devuelve la API real. |
| 0:40–1:10 | «Añadir formación» enviado vacío y con una URL inválida | La validación del cliente señala el campo y no envía la petición. |
| 1:10–1:50 | Formulario completo (nombre, tipo, URL válida) y «Guardar» | La formación se crea mediante `POST /formations` y aparece en el listado con su enlace en pestaña nueva y su nombre enlazado al detalle. |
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
│   │   │   ├── formations/           # Listado, formulario, validación y errores (HU-01)
│   │   │   ├── syllabus/             # Detalle de formación, temario editable y marcado de lecciones (HU-02, HU-03)
│   │   │   └── progress/             # Avance y próxima lección: barra, textos y tarjeta (HU-03)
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
│   │   ├── progress/                 # HU-03: marcar lecciones, cálculo del avance y próxima lección
│   │   │   ├── dto/
│   │   │   ├── progress.calculator.ts
│   │   │   ├── progress.controller.ts
│   │   │   ├── progress.service.ts
│   │   │   └── progress.module.ts
│   │   ├── syllabus/                 # HU-02: bloques y lecciones
│   │   │   ├── dto/
│   │   │   ├── blocks.controller.ts
│   │   │   ├── lessons.controller.ts
│   │   │   ├── syllabus.service.ts
│   │   │   └── syllabus.module.ts
│   │   ├── common/                   # Texto, *guard* JSON y errores compartidos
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
  agrupa el controlador HTTP, el servicio y los DTO de entrada; `syllabus/`
  hace lo mismo con los bloques y las lecciones (HU-02), `progress/` con el marcado y el cálculo del avance (HU-03), y `common/` reúne lo
  que comparten. El módulo `prisma/` proporciona el servicio compartido de
  acceso a datos.
- `backend/prisma/` contiene el esquema de Prisma y el historial de
  migraciones de PostgreSQL.

El árbol representa la estructura prevista del MVP. Para la Entrega 2,
se implementó primero HU-01: registrar y listar formaciones. HU-02 (temario) y
HU-03 (avance) están implementadas. La demo local abre directamente «Mis formaciones», sin
inicio de sesión.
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

**Verificación de HU-03, 2026-12-26 (sobre el árbol de trabajo, sin commits).** El backend y Playwright se ejecutaron uno detrás de otro, con `db-test` levantado y migrado. Se reutilizaron los resultados recientes de lo que no cambió y se repitió solo lo afectado:

| Comando | Dónde | Resultado |
|---|---|---|
| `npm run build`, `npm run lint`, `npm run format:check`, `npx tsc -b` | `frontend/` | Sin errores (repetidos tras el último cambio de código) |
| `npm test` (Vitest) | `frontend/` | 652 de 652 (13 archivos) en siete ejecuciones completas seguidas antes de la revisión adversarial; tras su corrección (hallazgo 2), 700 de 700 (14 archivos) |
| `npm run test:e2e` (Playwright, Chromium) | `frontend/` | 25 de 25 en la ejecución completa, antes de ampliar `progress.spec.ts`; después, `progress.spec.ts` 9 de 9. Las 23 pruebas restantes no han cambiado desde esa ejecución completa: 32 pruebas en total |
| `npm run lint`, `npm run format:check`, `npx tsc --noEmit -p tsconfig.json` | `backend/` | Sin errores |
| `npm test` | `backend/` | 321 de 321 (6 suites) |
| `npm run test:e2e` | `backend/` (`db-test`) | 589 de 589 (21 suites) |

- **Migración** `add_lesson_completed_at` (`ADD COLUMN "completed_at" TIMESTAMPTZ(3)`, revisada por el usuario antes de aplicarla): aplicada con `prisma migrate deploy` en desarrollo y en pruebas (`migrate status`: «up to date»). Una segunda `migrate dev --create-only` salió vacía y se retiró sin aplicar. Las lecciones que ya existían (2 en desarrollo y 8 en pruebas) quedaron con `completed_at` en `NULL`.
- **Compilación del backend:** comprobada en una carpeta temporal (`tsc -p tsconfig.build.json --outDir …`) tras el último cambio del backend; `backend/dist` no se tocó.
- **Hallazgo en el navegador real:** el primer diseño del control (texto visible «Completada» más un `span` solo para lectores de pantalla con el título) pasaba en jsdom, pero Chromium calculaba el nombre como «Completada : Lección A». Se sustituyó por un `aria-label` explícito `Completada: {título}`.
- **Pruebas adaptadas, no borradas:** las de HU-01 y HU-02 que comprobaban que no había avance ni «Sin temario» (listado, detalle, estado vacío y Playwright) esperan ahora el avance; las que comparaban la forma exacta de una lección o de un elemento del listado incluyen `completed`, `progress` y `nextLesson`.
- **Fallos sin causa confirmada:** una prueba nueva de Vitest (`progress-marking`, la primera del archivo) falló una vez en la primera ejecución completa, a los 1,6 s y pasa sola; sospecha de arranque en frío con las suites en paralelo (el `findBy` espera 1 s). Se amplió a 5 s la espera de esa apertura, pero la hipótesis **no se reprodujo**: sin la ampliación, cuatro ejecuciones completas seguidas pasaron. Se tratan como una intermitencia de causa no confirmada, como la de `new-formation-page.test.tsx` de HU-01.
- **Mutación:** sin el 404 del servicio, 3 de las 4 pruebas de `progress-races` fallan; sin el mensaje propio del rechazo, 7 de `progress-marking` fallan.

**Contraste de los criterios de KAN-7 con la evidencia (automática):**

| Criterio | Backend (Jest) | Vitest | Playwright |
|---|---|---|---|
| 1. Marcar y conservar | `progress-completion` (marcar, persistencia con otra instancia) | `progress-marking` | `progress` (marcar, recargar) |
| 2. Desmarcar sin confirmación | `progress-completion` | `progress-marking` | `progress` (sin diálogo) |
| 3. 40 % / 33 % | `progress.calculator.spec`, `progress-contract` | `formation-detail-page`, `formations-page` | `progress` (20 %, 40 %) |
| 4. «Sin temario» (también bloques vacíos) | `progress.calculator.spec`, `progress-contract` | `formation-detail-page`, `formations-page`, `progress-marking` | `progress` («Sin temario» ×2) |
| 5. Próxima lección | `progress.calculator.spec`, `progress-contract`, `progress-recalc` | `formation-detail-page`, `progress-marking` | `progress` (primera pendiente) |
| 6. 100 % sin próxima | `progress.calculator.spec`, `progress-contract` | `formation-detail-page`, `progress-marking` | `progress` (100 %) |
| 7. Listado y detalle coinciden | `progress-contract` (coherencia) | `formations-page` (sin enlace propio), `progress-marking` | `progress` (mismo avance) |
| 8. Recalcular tras cambiar el temario | `progress-recalc` | `progress-marking` | `progress` (borrar una completada) |
| 9. Una lección nace pendiente | `progress-contract`, `progress-integrity`; lecciones previas a la migración, solo verificadas con una consulta de solo lectura | — | — |
| 10. Rechazo 4xx y 404 | `progress-completion` (400, 404, 413, 415) | `progress-marking`, `syllabus-errors`, `syllabus.test` | — |
| 11. Resultado incierto | `progress-completion` (500 sin detalles) | `progress-marking` (red, 500, 502, 503, 504 y 2xx inesperado), `syllabus-errors`, `syllabus.test` (15 s en el cliente) | — |
| 12. Una operación a la vez | — | `progress-marking` | — |
| 13. Control accesible y teclado | — | `progress-marking` (nombre, `aria-pressed`, símbolo y texto) | `progress` (Intro, Espacio y tabulador) |

- **Comprobación manual de HU-03, 2026-12-26, hecha por el usuario** (tarea 6.3, con los pasos de la demo local de HU-03). Confirmó que marcar y desmarcar, la actualización de la próxima lección, la persistencia tras F5, la llegada al 100 %, la coincidencia entre el detalle y el listado, y el uso con Intro y Espacio **funcionaron**, sin detalle por punto ni indicación del navegador. **No comprobó manualmente** «Sin temario» (ni los bloques vacíos), el recálculo al borrar, el aviso de resultado incierto (red o 5xx) ni el límite de 15 s: solo tienen pruebas automáticas. La comprobación fue posterior a todos los cambios de código de HU-03 (no se ha tocado código después).
- **Cierre de HU-03 (2026-12-26).** El usuario **aprobó HU-03** con la evidencia y las limitaciones documentadas; la aprobación consta en un comentario de KAN-7. KAN-7 y sus subtareas KAN-8 a KAN-11 pasaron por «En revisión» y están en «Completado» en Jira. El cambio de OpenSpec está archivado en `openspec/changes/archive/2026-12-26-hu-03-progress/` y sus specs se sincronizaron con `openspec/specs/` (nuevas `progress` y `progress-ui`; `formation-registry`, `syllabus`, `syllabus-ui` y `formation-registry-ui` actualizadas); no hay commits. Se conservan las limitaciones: lo que el usuario no probó a mano («Sin temario» y bloques vacíos, el recálculo al borrar, el aviso de resultado incierto); su comprobación manual fue anterior a la corrección del hallazgo 2 y no se repitió; el límite de 15 s solo en el cliente HTTP; solo Chromium y sin lectores de pantalla; y los hallazgos 1, 3 (no comprobado) y 4 de la revisión adversarial sin cambios.
- **Limitaciones documentadas:** solo Chromium; sin lectores de pantalla ni conformidad de accesibilidad declarada; el nombre accesible `Completada: {título}` no repite el texto visible «Pendiente», que está fuera del botón y oculto a los lectores; el límite de 15 s solo se comprobó en el cliente HTTP, no en la interfaz; que las lecciones anteriores a la migración queden pendientes no tiene prueba automática (la columna se añadió sin valor por defecto y se comprobó con una consulta); el listado lee todas las lecciones de todas las formaciones (sin paginación) y no se ha medido; la comparación OpenAPI–README sigue siendo documental.

**Revisión adversarial de HU-03 (2026-12-26).** Una revisión de solo lectura (agente `adversarial-reviewer`) contrastó la implementación con los 13 criterios de KAN-7 y las specs, y no encontró ningún incumplimiento. Señaló cinco puntos menores, con este tratamiento:

| # | Hallazgo | Estado | Tratamiento |
|---|---|---|---|
| 2 | `parseProgress` no comprobaba la coherencia interna (más completadas que el total, porcentaje distinto del cálculo, próxima lección sin lecciones pendientes) | Confirmado leyendo el código | **Corregido.** El cliente lo rechaza como `invalid` (`parseProgress` y `parseProgressSummary`), con pruebas de esos casos y una mutación que las hace fallar. No cambia el contrato de la API. No se rechaza la combinación contraria (sin próxima lección aunque queden pendientes): no se pidió y no está en la spec del cliente |
| 5 | `AGENTS.md` agrupa en «probada con pruebas automáticas» verificaciones de alcance muy distinto | Duda de redacción | **Corregido.** `AGENTS.md` remite a esta sección para el alcance real |
| 1 | Todo 4xx distinto de 404 se muestra como «el cambio no se aplicó» y sin recargar (un 408 o un 429 de un proxy, por ejemplo, podría haber llegado a procesarse) | Confirmado leyendo el código; el backend propio solo emite 400, 404, 413 y 415 aquí | **Sin cambios.** Es lo que pide el criterio 10 (un 4xx es un rechazo) |
| 3 | `findAll` y `findOne` leen formación, bloques y lecciones con un `include` anidado sin transacción: si Prisma los carga en consultas separadas, una carrera con mover o borrar podría dar durante una petición un avance distinto al del listado | **No comprobado**: no se verificó la estrategia de carga de Prisma 7.10.1 con `@prisma/adapter-pg` | **Sin cambios.** Se corrige solo en la siguiente lectura |
| 4 | Marcar usa `updateMany` y `findUnique` sin transacción; las pruebas de carrera cubren antes y después de la escritura, no el orden entre los dos pasos | Sospecha leve; no se halló ningún fallo (si se borra entre los dos pasos, 404; marcar y desmarcar a la vez es idempotente: gana la última escritura) | **Sin cambios.** |

Tras el cambio del hallazgo 2 se repitió Vitest completo (700 de 700, 14 archivos), lint, formato, compilación y Playwright `progress.spec.ts` y `formations.spec.ts` contra el backend real (20 de 20). La comprobación manual del usuario fue anterior a ese cambio y no se ha repetido; el backend no cambió.

**Verificación de HU-02, 2026-12-26 (sobre el árbol de trabajo, sin commits).** Las pruebas del backend y de Playwright se ejecutaron una detrás de otra, con `db-test` levantado y migrado:

| Comando | Dónde | Resultado |
|---|---|---|
| `npm run build`, `npm run lint`, `npm run format:check` | `frontend/` | Sin errores |
| `npm test` (Vitest) | `frontend/` | 508 de 508 (12 archivos) |
| `npm run test:e2e` (Playwright, Chromium) | `frontend/` | 23 de 23: las 13 de HU-01 y 10 del temario |
| `npm run lint`, `npm run format:check`, `npx tsc --noEmit -p tsconfig.json` | `backend/` | Sin errores |
| `npm test` | `backend/` | 283 de 283 (4 suites) |
| `npm run test:e2e` | `backend/` (`db-test`) | 509 de 509 (15 suites) |

- **Migración** `create_blocks_and_lessons`: aplicada con `prisma migrate deploy` en la base de desarrollo y en la de pruebas (`migrate status`: «up to date»); los cuatro `CHECK` y las dos claves foráneas con `ON DELETE CASCADE` están en el catálogo de ambas bases, y una segunda `migrate dev --create-only` salió vacía (Prisma conserva los `CHECK`).
- **Compilación del backend:** comprobada en una carpeta temporal (`tsc -p tsconfig.build.json --outDir …`). No se ejecutó `npm run build` porque había servidores de desarrollo abiertos y borra `backend/dist`.
- **Intermitencia observada:** `new-formation-page.test.tsx` («vuelve al listado… con el foco en el encabezado», de HU-01) falló una vez en nueve ejecuciones de Vitest con la máquina cargada y pasa si se ejecuta sola (parece el límite de 1 s de `waitFor`). No se modificó. Una prueba nueva del temario tenía una carrera parecida con el foco y se corrigió.

**Contraste de los criterios de KAN-2 con la evidencia (automática):**

| Criterio | Backend (Jest e2e) | Vitest | Playwright |
|---|---|---|---|
| 1. Entrada al detalle y «no encontrada» | `formations-detail` | `formations-page`, `formation-detail-page` | `syllabus` (crear/reordenar; formación inexistente ×2) y `formations` |
| 2. Temario vacío con «Añadir bloque» | `formations-detail` (`blocks: []`) | `formation-detail-page` (una sola vez) | `syllabus` (estado vacío) |
| 3. Añadir bloque | `syllabus-create`, `syllabus-integrity` | `syllabus-editing` | `syllabus` (crear/reordenar, teclado) |
| 4. Añadir lección | `syllabus-create`, `syllabus-integrity` | `syllabus-editing` | `syllabus` (crear/reordenar) |
| 5. Editar | `syllabus-edit` | `syllabus-editing` | `syllabus` (editar y recargar) |
| 6. Reordenar con Subir y Bajar | `syllabus-reorder` (intercambio exacto de posiciones, 409, simultaneidad), `syllabus-races` (mover mientras se borra), `syllabus-integrity` | `syllabus-editing` (extremos, un solo clic, foco) | `syllabus` (crear/reordenar/recargar) |
| 7. Eliminar un bloque | `syllabus-delete`, `syllabus-integrity` (cascada) | `syllabus-editing` | `syllabus` (eliminar bloque) |
| 8. Eliminar una lección | `syllabus-delete` | `syllabus-editing` | `syllabus` (eliminar lección) |
| 9. Título obligatorio | DTO (`syllabus.dto.spec`), `syllabus-create`, `syllabus-edit`, `syllabus-integrity` (`CHECK`) | `validate-syllabus`, `syllabus-editing` | `syllabus` (título vacío) |
| 10. Solo dos niveles (evidencia por ausencia, parcial) | `syllabus-create`, `syllabus-edit` (campos no previstos, sin operación para anidar) | `syllabus-editing` («dos niveles») | — |
| 11. Listado sin texto fijo | `formations-detail` (el listado no incluye el temario) | `formations-page` | `formations`, `syllabus` (listado) |

**Cierre de HU-02 (2026-12-26).** El usuario **aprobó HU-02** con la evidencia y las limitaciones documentadas; la aprobación consta en un comentario de KAN-2. KAN-2 y sus subtareas KAN-3 a KAN-6 pasaron por «En revisión» y están en «Completado» en Jira. El cambio de OpenSpec está archivado en `openspec/changes/archive/2026-12-26-hu-02-syllabus/` y sus specs se sincronizaron con `openspec/specs/` (nuevas `syllabus` y `syllabus-ui`; `formation-registry` y `formation-registry-ui` actualizadas); no hay commits.

- **Criterios de KAN-2 contra la evidencia existente.** Los criterios 1 a 9 y 11 tienen evidencia suficiente en la tabla anterior, y se comprobó que todas las pruebas citadas existen. El criterio 6 incluye ahora `syllabus-races` (mover mientras se borra). El criterio 10 tiene evidencia **por ausencia** (no existe ninguna acción ni operación para anidar, y la API rechaza campos no previstos): se considera parcial, porque la ausencia de algo no se puede probar de forma exhaustiva.
- **Correcciones de la revisión adversarial:** las tres del párrafo siguiente (movimiento y borrado simultáneos, formulario cerrado por un guardado pendiente y foco tras eliminar según D8).
- **Comprobación manual.** La comprobación manual del usuario fue **anterior** a las correcciones de la revisión adversarial (2026-12-26) y **no se ha repetido** después de ellas. Por tanto, las correcciones se verificaron solo con pruebas automáticas.
- **Limitaciones documentadas:** la spec `syllabus-ui` no tiene requisitos de teclado ni de accesibilidad; no hay pruebas de uso real con Tab para editar, reordenar ni eliminar; sin lectores de pantalla ni conformidad de accesibilidad declarada; solo Chromium en las pruebas automáticas; el temario de 5 bloques y 20 lecciones y el caso «no encontrada» no se comprobaron manualmente; el límite de 15 s sobre el temario solo se probó en el cliente HTTP; la comparación OpenAPI–README es documental; y el despliegue sigue pendiente.

**Comprobación manual de HU-02, 2026-12-26, hecha por el usuario.** El usuario comprobó manualmente crear, editar y eliminar bloques y lecciones; reordenar y conservar el orden tras recargar; cancelar borrados sin perder datos; y crear solo con teclado. Resultado: todo funcionó (declaración del usuario, sin detalle por punto; no indicó el navegador). **No se comprobó manualmente** un temario de 5 bloques y 20 lecciones ni el caso «no encontrada» (este último solo está cubierto por pruebas automáticas).

**Revisión adversarial y correcciones (2026-12-26).** Una revisión de solo lectura (agente `adversarial-reviewer`) no encontró bloqueantes y señaló dos fallos probables, que se reprodujeron con pruebas de regresión y se corrigieron:

- **Mover mientras se borra.** Borrar no bloquea al padre, así que otra petición podía borrar el elemento o su vecino tras leerlos y el movimiento respondía `500` (el `P2025` de Prisma no se traducía en los movimientos). Ahora responde `404` y la transacción se revierte entera. Pruebas: `backend/test/syllabus-races.e2e-spec.ts` (7). Cuatro simulan el borrado justo tras leer al vecino y devolvían `500` antes de la corrección; las otras tres lanzan peticiones simultáneas reales y pasaban antes y después, porque la ventana es demasiado estrecha para alcanzarla por tiempo natural.
- **Formulario cerrado por un guardado pendiente.** Con un guardado en curso se podía abrir otro formulario y, al terminar, el editor lo cerraba y se perdía lo escrito. Ahora, con una operación en curso, los controles que abren algo son `aria-disabled` y se ignoran, y terminar una operación solo cierra el formulario que la lanzó si sigue siendo el abierto. Pruebas: 4 nuevas en `syllabus-editing.test.tsx`; se comprobó que fallan al revertir cada parte de la corrección.
- **Foco tras eliminar (D8).** Iba al encabezado «Temario»; ahora va al encabezado del bloque tras eliminar una lección y al nombre de la formación tras eliminar un bloque, como dice el diseño.
- **Reejecutado tras los cambios** (sin repetir las suites completas): backend `syllabus-races`, `syllabus-reorder` y `syllabus-delete`, 73 de 73; contrato OpenAPI–README, 4 de 4; Vitest de `features/syllabus`, 129 de 129; Playwright `syllabus.spec.ts`, 10 de 10; build, lint, `format:check` y `tsc` sin errores. Los totales de la tabla anterior son los de la ejecución completa previa a estas correcciones (desde entonces, 7 pruebas e2e del backend y 4 de Vitest más).
- **Alcance de la comparación OpenAPI–README.** `openapi.e2e-spec.ts` detecta desalineación documental entre el documento generado y README §4. No verifica las respuestas reales: README §4 se generó a partir de ese mismo documento y la prueba no compara descripciones ni ejemplos. Las respuestas reales las comprueban las pruebas de comportamiento.

**Teclado y foco en el temario (HU-02): lo probado y sus límites.** No se ha ampliado ningún requisito: la spec `syllabus-ui` no contiene requisitos de teclado ni de accesibilidad (el único es el de HU-01 sobre el alta de formaciones).

- *Probado en Vitest (jsdom), como propiedades del DOM:* nombres accesibles de Subir, Bajar, Editar, Eliminar y Añadir lección; `disabled` en los extremos y `aria-disabled` con una operación en curso; `aria-invalid` y `aria-describedby` en los errores de campo; `role` de alerta, estado y grupo en avisos y confirmaciones; y foco simulado con `toHaveFocus` (al abrir y cerrar formularios, tras mover, tras eliminar y en «Cancelar» de las confirmaciones).
- *Probado en Playwright (Chromium):* un caso, el alta de un bloque con teclado (foco programático en el botón, Intro, escribir, Intro y comprobar el foco).
- *Comprobación manual del usuario:* crear solo con teclado, sin detalle por punto.
- *Límites:* no hay pruebas de uso real con Tab y Mayús+Tab para editar, reordenar ni eliminar, ni para las lecciones; no se verificó con lectores de pantalla; no se declara conformidad de accesibilidad; y solo se probó en Chromium.

**Sin comprobar o pendiente (HU-02):** lectores de pantalla y navegadores distintos de Chromium en las pruebas automáticas; el límite de espera de 15 s sobre las operaciones del temario (solo comprobado en el cliente HTTP, no en la interfaz); los requisitos de teclado y accesibilidad de HU-01 no están extendidos por escrito al temario; y el despliegue. La aprobación del usuario se dio con estas limitaciones a la vista.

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

Relación: una formación tiene de 0 a N bloques (1:N). Si no tiene bloques ni lecciones, la formación es válida. Con HU-03, «Mis formaciones» y el detalle muestran el avance de la formación: un porcentaje o, si no tiene lecciones (con o sin bloques vacíos), «Sin temario» en lugar del porcentaje ([KAN-7](https://technanobig.atlassian.net/browse/KAN-7)). El detalle de una formación sin bloques muestra además el estado vacío con «Añadir bloque».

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

**Implementado en HU-02** (migración `create_blocks_and_lessons`, con `CHECK` de título no vacío y de posición ≥ 0).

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
| `completedAt` / `completed_at` | TIMESTAMPTZ | NULL | Fecha en que se marcó como completada; `NULL` = pendiente. La añadió la migración `add_lesson_completed_at` (HU-03); las lecciones anteriores quedaron pendientes. La API no la expone (solo `completed`, booleano) y el `PATCH` de una lección la sigue rechazando como campo no previsto: se cambia con `PUT /lessons/{lessonId}/completion`. |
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

**[Acordado]** API REST documentada con OpenAPI. El contrato incluye los endpoints de formaciones (HU-01: crear y listar) los del temario (HU-02: consultar una formación con su temario, y crear, editar, reordenar y eliminar bloques y lecciones) y los del avance (HU-03: marcar y desmarcar una lección, y el avance y la próxima lección en el listado y en la consulta de una formación). Los endpoints de sugerencias (HU-04) se especificarán más adelante. [POR COMPLETAR]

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

**Temario (HU-02) [Acordado].** Las operaciones usan el identificador del elemento en la ruta; el temario de una formación se lee con `GET /formations/{formationId}`. El listado `GET /formations` no incluye el temario, pero sí el avance y la próxima lección de cada formación (HU-03).

| Operación | Método y ruta | Cuerpo | Éxito |
|---|---|---|---|
| Consultar una formación con su temario | `GET /formations/{formationId}` | — | `200` |
| Añadir un bloque | `POST /formations/{formationId}/blocks` | `{ title }` | `201` con el bloque |
| Editar un bloque | `PATCH /blocks/{blockId}` | `{ title }` | `200` con el bloque |
| Eliminar un bloque (y sus lecciones) | `DELETE /blocks/{blockId}` | — | `204` |
| Subir o bajar un bloque | `POST /blocks/{blockId}/move` | `{ direction }` | `204` |
| Añadir una lección | `POST /blocks/{blockId}/lessons` | `{ title, description? }` | `201` con la lección |
| Editar una lección | `PATCH /lessons/{lessonId}` | `{ title, description? }` | `200` con la lección |
| Eliminar una lección | `DELETE /lessons/{lessonId}` | — | `204` |
| Subir o bajar una lección | `POST /lessons/{lessonId}/move` | `{ direction }` | `204` |
| Marcar o desmarcar una lección (HU-03) | `PUT /lessons/{lessonId}/completion` | `{ completed }` | `200` con la lección |

- **Respuestas.** Un bloque es `{ id, title, lessons }` y una lección, `{ id, title, description, completed }`, siempre en el orden del temario. La API no expone la posición ni las fechas del temario.
- **Título** (de bloque y de lección): obligatorio; se recorta; 1–200 caracteres Unicode. Vacío, solo espacios, ausente, `null` o de otro tipo se rechaza con `400`. También se exige al editar una lección.
- **Descripción de una lección**: opcional; se recorta; sin longitud máxima propia (la limita el tamaño del cuerpo). Omitida, `null`, `""` o solo espacios se guarda como `null`. Al editar, una descripción omitida conserva su valor y `null` o vacía la borra.
- **Texto.** Las mismas reglas que en las formaciones: un valor que no sea texto se rechaza sin convertirlo, y U+0000 o un carácter suplente suelto se rechazan con `400`.
- **Cuerpo.** Solo `application/json` (otro tipo, `415`); un campo no previsto se rechaza con `400` (también `id`, `position` o `completedAt`); el límite es de 102400 bytes (`413`).
- **Orden.** Lo decide el servidor: un bloque o una lección nueva queda al final. Subir o bajar intercambia el elemento con su vecino, siempre dentro de su formación (bloques) o de su bloque (lecciones); una lección nunca cambia de bloque. Subir el primero o bajar el último responde `409` y no cambia nada.
- **Identificadores.** Un identificador sin elemento, o con un formato que no es de UUID, responde `404`.
- **Eliminar.** Borrar un bloque borra todas sus lecciones; borrar una lección no toca el resto del bloque.
- **Simultaneidad.** Las operaciones que añaden o mueven elementos del mismo padre se serializan: dos peticiones a la vez no producen posiciones repetidas. Si otra petición elimina el elemento o su vecino mientras se mueve, el movimiento responde `404` y no cambia nada.
- **Decisiones aceptadas por el usuario (2026-12-26).** Un identificador no válido responde `404`, igual que uno inexistente; subir o bajar fuera de los extremos responde `409`; la descripción de una lección no tiene máximo propio (solo el del cuerpo); y el temario reutiliza las reglas de texto y el límite de espera de 15 s de HU-01.

**Avance (HU-03) [Acordado].** Marcar y desmarcar es una operación propia (`PUT /lessons/{lessonId}/completion`); el `PATCH` de una lección sigue rechazando `completedAt`.

- **Marcar.** El cuerpo es `{ "completed": boolean }`: `completed` es obligatorio y booleano, sin convertir otros tipos (`"true"`, `1`, `0` o `null` responden `400`). Cualquier otra clave, incluidas `completedAt`, `id` y `position`, se rechaza con `400`; otro `Content-Type`, con `415`; y un cuerpo de más de 102400 bytes, con `413`. Un identificador sin lección, o con formato no válido, responde `404`. La operación es idempotente: marcar una lección completada o desmarcar una pendiente responde `200` sin cambios (marcar conserva la fecha original). Si otra petición elimina la lección mientras se marca, la respuesta es `404`, no `500`.
- **Estado.** Toda lección que devuelve la API lleva `completed` (booleano). Una lección nueva nace pendiente y las que existían antes de la migración quedan pendientes. La API no expone la fecha de completado (`completed_at`).
- **Avance.** `progress` es `{ totalLessons, completedLessons, percentage }`. `percentage` es el entero que resulta de redondear hacia abajo `completedLessons × 100 / totalLessons` y es `null` si no hay lecciones (incluida una formación con solo bloques vacíos). Se calcula en cada consulta y no se guarda.
- **Próxima lección.** `nextLesson` es `{ id, title, blockId, blockTitle }` de la primera lección sin completar según el orden de los bloques y de sus lecciones, aunque haya completadas después, o `null` si no hay ninguna pendiente.
- **Dónde.** `GET /formations` (cada elemento) y `GET /formations/{formationId}` incluyen `progress` y `nextLesson` con el mismo cálculo. `POST /formations` no cambia: devuelve los ocho campos de la formación.
- **Recálculo.** Eliminar una lección o un bloque, o subir y bajar elementos, cambian el avance y la próxima lección en la siguiente consulta. Editar el título o la descripción de una lección no cambia su estado.

```yaml
openapi: 3.0.3
info:
  title: Nivelia API
  version: 0.1.0
  description: >
    Contrato de las formaciones (HU-01), de su temario de bloques y lecciones (HU-02) y del avance de sus lecciones (HU-03).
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
        descendente (las más recientes primero). Cada elemento incluye su avance
        (`progress`) y su próxima lección pendiente (`nextLesson`), pero no su
        temario. Sin paginación en el MVP.
      responses:
        '200':
          description: Listado de formaciones (puede estar vacío).
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/FormationListItem'
              example:
                - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b0c
                  name: AI4Devs
                  type: SPECIALIZED_PROGRAM
                  category: IA
                  institution: LIDR
                  url: null
                  createdAt: '2026-11-16T10:00:00.000Z'
                  updatedAt: '2026-11-16T10:00:00.000Z'
                  progress:
                    totalLessons: 2
                    completedLessons: 1
                    percentage: 50
                  nextLesson:
                    id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b03
                    title: Ejercicio guiado
                    blockId: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b01
                    blockTitle: Módulo 1
        '500':
          $ref: '#/components/responses/InternalError'
  /formations/{formationId}:
    get:
      description: >-
        Devuelve la formación con su avance (`progress`), su próxima lección pendiente (`nextLesson`) y
        sus bloques en orden y, en cada bloque, sus lecciones en orden, con su estado `completed`.
        `blocks` es `[]` si no tiene temario. Un identificador sin formación, o con formato no válido,
        responde 404.
      operationId: getFormation
      parameters:
        - name: formationId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      responses:
        '200':
          description: La formación con su temario.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/FormationDetail'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b00
                name: AI4Devs
                type: SPECIALIZED_PROGRAM
                category: IA
                institution: LIDR
                url: null
                createdAt: '2026-11-16T10:00:00.000Z'
                updatedAt: '2026-11-16T10:00:00.000Z'
                progress:
                  totalLessons: 2
                  completedLessons: 1
                  percentage: 50
                nextLesson:
                  id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b03
                  title: Ejercicio guiado
                  blockId: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b01
                  blockTitle: Módulo 1
                blocks:
                  - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b01
                    title: Módulo 1
                    lessons:
                      - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b02
                        title: Introducción a los prompts
                        description: |-
                          Qué es un prompt
                          Buenas prácticas
                        completed: true
                      - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b03
                        title: Ejercicio guiado
                        description: null
                        completed: false
                  - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b04
                    title: Módulo 2
                    lessons: []
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Consultar una formación con su temario
      tags:
        - Formations
  /formations/{formationId}/blocks:
    post:
      description: >-
        Crea un bloque al final de los bloques de la formación, con o sin temario previo. Se crea sin
        lecciones.
      operationId: createBlock
      parameters:
        - name: formationId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateBlockRequest'
      responses:
        '201':
          description: Bloque creado.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Block'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b01
                title: Módulo 1
                lessons: []
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Añadir un bloque al temario de una formación
      tags:
        - Syllabus
  /blocks/{blockId}:
    patch:
      description: No cambia la posición del bloque ni sus lecciones.
      operationId: updateBlock
      parameters:
        - name: blockId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateBlockRequest'
      responses:
        '200':
          description: Bloque actualizado.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Block'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b01
                title: Módulo 1
                lessons:
                  - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b02
                    title: Introducción a los prompts
                    description: |-
                      Qué es un prompt
                      Buenas prácticas
                  - id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b03
                    title: Ejercicio guiado
                    description: null
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Editar el título de un bloque
      tags:
        - Syllabus
    delete:
      description: Elimina el bloque y todas sus lecciones. Los demás bloques conservan su orden relativo.
      operationId: deleteBlock
      parameters:
        - name: blockId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      responses:
        '204':
          description: Bloque eliminado.
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Eliminar un bloque
      tags:
        - Syllabus
  /blocks/{blockId}/move:
    post:
      description: >-
        Lo intercambia con su vecino. Subir el primero o bajar el último responde 409 sin cambiar
        nada.
      operationId: moveBlock
      parameters:
        - name: blockId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MoveRequest'
      responses:
        '204':
          description: Bloque movido.
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Subir o bajar un bloque una posición
      tags:
        - Syllabus
  /blocks/{blockId}/lessons:
    post:
      description: Crea la lección al final de las lecciones del bloque. `description` es opcional.
      operationId: createLesson
      parameters:
        - name: blockId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateLessonRequest'
      responses:
        '201':
          description: Lección creada.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Lesson'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b02
                title: Introducción a los prompts
                description: |-
                  Qué es un prompt
                  Buenas prácticas
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Añadir una lección a un bloque
      tags:
        - Syllabus
  /lessons/{lessonId}:
    patch:
      description: >-
        `title` es obligatorio. Una `description` omitida conserva su valor; vacía o `null` la borra.
        No cambia su posición ni su bloque.
      operationId: updateLesson
      parameters:
        - name: lessonId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateLessonRequest'
      responses:
        '200':
          description: Lección actualizada.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Lesson'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b02
                title: Introducción a los prompts
                description: |-
                  Qué es un prompt
                  Buenas prácticas
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Editar el título y la descripción de una lección
      tags:
        - Syllabus
    delete:
      description: Elimina solo esa lección. Su bloque y las demás lecciones no cambian.
      operationId: deleteLesson
      parameters:
        - name: lessonId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      responses:
        '204':
          description: Lección eliminada.
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Eliminar una lección
      tags:
        - Syllabus
  /lessons/{lessonId}/move:
    post:
      description: >-
        La intercambia con su vecina dentro del bloque; nunca cambia de bloque. Subir la primera o
        bajar la última responde 409 sin cambiar nada.
      operationId: moveLesson
      parameters:
        - name: lessonId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MoveRequest'
      responses:
        '204':
          description: Lección movida.
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Subir o bajar una lección una posición
      tags:
        - Syllabus
  /lessons/{lessonId}/completion:
    put:
      description: >-
        `completed: true` la marca como completada y `completed: false` la devuelve a pendiente. Es
        idempotente: repetir el mismo valor responde `200` y no cambia nada. No cambia su posición ni
        su bloque. Un identificador sin lección, o con formato no válido, responde 404.
      operationId: setLessonCompletion
      parameters:
        - name: lessonId
          required: true
          in: path
          schema:
            format: uuid
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SetCompletionRequest'
            example:
              completed: true
      responses:
        '200':
          description: La lección.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Lesson'
              example:
                id: 3f1c2b9e-6a4d-4c8e-9b1a-2d5e7f8a9b03
                title: Ejercicio guiado
                description: null
                completed: true
        '400':
          $ref: '#/components/responses/BadRequest'
        '404':
          $ref: '#/components/responses/NotFound'
        '413':
          $ref: '#/components/responses/PayloadTooLarge'
        '415':
          $ref: '#/components/responses/UnsupportedMediaType'
        '500':
          $ref: '#/components/responses/InternalError'
      summary: Marcar o desmarcar una lección como completada
      tags:
        - Progress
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
    Progress:
      type: object
      properties:
        totalLessons:
          type: integer
          minimum: 0
        completedLessons:
          type: integer
          minimum: 0
        percentage:
          type: integer
          minimum: 0
          maximum: 100
          nullable: true
          description: >-
            Lecciones completadas sobre el total, redondeado hacia abajo. `null` si la formación no
            tiene lecciones.
      required:
        - totalLessons
        - completedLessons
        - percentage
    NextLesson:
      type: object
      properties:
        id:
          type: string
          format: uuid
        title:
          type: string
        blockId:
          type: string
          format: uuid
        blockTitle:
          type: string
      required:
        - id
        - title
        - blockId
        - blockTitle
    FormationListItem:
      type: object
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
        progress:
          $ref: '#/components/schemas/Progress'
        nextLesson:
          nullable: true
          description: >-
            Primera lección pendiente según el orden del temario; `null` si no hay ninguna pendiente.
          type: object
          allOf:
            - $ref: '#/components/schemas/NextLesson'
      required:
        - id
        - name
        - type
        - category
        - institution
        - url
        - createdAt
        - updatedAt
        - progress
        - nextLesson
    Lesson:
      type: object
      properties:
        id:
          type: string
          format: uuid
        title:
          type: string
        description:
          type: string
          nullable: true
        completed:
          type: boolean
          description: Si la lección está marcada como completada.
      required:
        - id
        - title
        - description
        - completed
    Block:
      type: object
      properties:
        id:
          type: string
          format: uuid
        title:
          type: string
        lessons:
          type: array
          items:
            $ref: '#/components/schemas/Lesson'
      required:
        - id
        - title
        - lessons
    FormationDetail:
      type: object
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
        progress:
          $ref: '#/components/schemas/Progress'
        nextLesson:
          nullable: true
          description: >-
            Primera lección pendiente según el orden del temario; `null` si no hay ninguna pendiente.
          type: object
          allOf:
            - $ref: '#/components/schemas/NextLesson'
        blocks:
          type: array
          items:
            $ref: '#/components/schemas/Block'
      required:
        - id
        - name
        - type
        - category
        - institution
        - url
        - createdAt
        - updatedAt
        - progress
        - nextLesson
        - blocks
    CreateBlockRequest:
      type: object
      properties:
        title:
          type: string
          minLength: 1
          maxLength: 200
          pattern: \S
          description: >-
            Se recortan los espacios iniciales y finales; la longitud se comprueba tras recortar. Vacío
            o solo espacios → 400.
      required:
        - title
      additionalProperties: false
    UpdateBlockRequest:
      type: object
      properties:
        title:
          type: string
          minLength: 1
          maxLength: 200
          pattern: \S
          description: >-
            Se recortan los espacios iniciales y finales; la longitud se comprueba tras recortar. Vacío
            o solo espacios → 400.
      required:
        - title
      additionalProperties: false
    CreateLessonRequest:
      type: object
      properties:
        title:
          type: string
          minLength: 1
          maxLength: 200
          pattern: \S
          description: >-
            Se recortan los espacios iniciales y finales; la longitud se comprueba tras recortar. Vacío
            o solo espacios → 400.
        description:
          type: string
          nullable: true
          description: >-
            Se recorta. Omitida, `null`, `""` o solo espacios se guarda como `null`; al editar, omitida
            conserva el valor actual.
      required:
        - title
      additionalProperties: false
    UpdateLessonRequest:
      type: object
      properties:
        title:
          type: string
          minLength: 1
          maxLength: 200
          pattern: \S
          description: >-
            Se recortan los espacios iniciales y finales; la longitud se comprueba tras recortar. Vacío
            o solo espacios → 400.
        description:
          type: string
          nullable: true
          description: >-
            Se recorta. Omitida, `null`, `""` o solo espacios se guarda como `null`; al editar, omitida
            conserva el valor actual.
      required:
        - title
      additionalProperties: false
    MoveRequest:
      type: object
      properties:
        direction:
          type: string
          enum:
            - UP
            - DOWN
          description: UP sube una posición y DOWN la baja, intercambiando con su vecino.
      required:
        - direction
      additionalProperties: false
    SetCompletionRequest:
      type: object
      properties:
        completed:
          type: boolean
          description: >-
            `true` marca la lección como completada y `false` la devuelve a pendiente. Es obligatorio.
      required:
        - completed
      additionalProperties: false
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
    BadRequest:
      description: >-
        Datos inválidos: falta `title`, queda vacío tras recortar, supera 200 caracteres o no es texto;
        `description` o `direction` no válidos; un texto contiene U+0000 o un carácter suplente suelto;
        se envía un campo no permitido o el cuerpo no es un objeto JSON válido.
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
          example:
            statusCode: 400
            message:
              - title should not be empty
            error: Bad Request
    NotFound:
      description: El elemento indicado no existe. Un identificador con formato no válido se trata igual.
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
          example:
            statusCode: 404
            message: Formation not found
            error: Not Found
    Conflict:
      description: >-
        No se puede mover el elemento más allá de un extremo (subir el primero o bajar el último). No
        cambia nada.
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
          example:
            statusCode: 409
            message: Block is already the first one
            error: Conflict
    PayloadTooLarge:
      description: El cuerpo supera 102400 bytes (100 KiB), ya descomprimido.
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
          example:
            statusCode: 413
            message: request entity too large
    UnsupportedMediaType:
      description: >-
        `Content-Type` ausente o distinto de `application/json`, o codificación de caracteres no
        admitida.
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ErrorResponse'
          example:
            statusCode: 415
            message: Unsupported Media Type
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
7. **Dado que** una formación tiene URL, **cuando** pulso el enlace a la formación original, **entonces** la formación original se abre en una pestaña nueva. (El nombre de la formación enlaza al detalle, ver HU-02.) Si no tiene URL, no se muestra enlace.
8. **[Sustituido por HU-02, KAN-2 criterio 11]** Antes de HU-02, una formación sin temario mostraba «Sin temario» en el listado. Con HU-02 se retiró y, con HU-03, las tarjetas de «Mis formaciones» muestran el avance de la formación, y «Sin temario» solo como estado de ese avance cuando no hay lecciones.
9. **Dado que** no tengo formaciones, **cuando** abro «Mis formaciones», **entonces** veo un estado vacío con la acción «Añadir formación».

**Historia de Usuario 2 — HU-02: Organizar el temario**

> **Como** persona que sigue una formación,
> **quiero** organizar su temario en bloques y lecciones,
> **para** tener una estructura que pueda seguir aunque la plataforma original no la muestre o la haya creado por mi cuenta.

> **Fuente.** Criterios de [KAN-2](https://technanobig.atlassian.net/browse/KAN-2) (2026-12-21); sustituyen a los siete de la Entrega 1. Estado a 2026-12-26: implementada, probada con pruebas automáticas y comprobada manualmente por el usuario (alcance en la sección 2.6); **aprobada por el usuario el 2026-12-26** con la evidencia y las limitaciones documentadas.

Criterios de aceptación:

1. **Entrada al detalle.** En «Mis formaciones», el nombre de cada formación es un enlace. Al pulsarlo se abre el detalle, con el nombre y el temario. El enlace externo a la URL de la formación sigue siendo independiente. Si la formación no existe, se muestra un mensaje de «no encontrada» con un camino de vuelta al listado.
2. **Temario vacío.** Si la formación no tiene bloques, el detalle muestra un estado vacío con la acción «Añadir bloque».
3. **Añadir bloque.** Con o sin temario previo, puedo añadir un bloque con un título libre. El bloque aparece al final del orden actual y sigue ahí tras recargar.
4. **Añadir lección.** Puedo añadir a un bloque una lección con título y, opcionalmente, una descripción. Aparece al final de ese bloque y sigue ahí tras recargar.
5. **Editar.** Puedo editar el título de un bloque y el título y la descripción de una lección. El cambio se ve tras recargar.
6. **Reordenar.** Cada bloque, y cada lección dentro de su bloque, tiene las acciones Subir y Bajar. El primer elemento no puede subir y el último no puede bajar. El nuevo orden se mantiene al recargar.
7. **Eliminar un bloque.** Al eliminar un bloque, la aplicación pide confirmación. Si confirmo, desaparecen el bloque y todas sus lecciones. Si cancelo, no cambia nada.
8. **Eliminar una lección.** Al eliminar una lección, la aplicación pide confirmación. Si confirmo, se elimina solo esa lección y el resto del bloque y del temario queda igual. Si cancelo, no cambia nada.
9. **Título obligatorio.** No se puede guardar un bloque ni una lección con el título vacío o solo con espacios. Se indica qué campo falla. El máximo es de 200 caracteres.
10. **Solo dos niveles.** No existe forma de anidar bloques ni lecciones. Los subtítulos internos se escriben en la descripción de la lección.
11. **Listado sin texto fijo.** En «Mis formaciones», las tarjetas dejan de mostrar el texto fijo «Sin temario» (HU-03 vuelve a mostrarlo, pero como estado del avance: criterio 4 de KAN-7). Si una formación no tiene bloques, su detalle muestra el estado vacío con la acción «Añadir bloque».

Queda fuera de HU-02: mover lecciones entre bloques, editar o borrar la formación, el avance (HU-03), las sugerencias (HU-04) y pegar un índice en texto.

**Historia de Usuario 3 — HU-03: Marcar lecciones y consultar el avance**

> **Como** persona que retoma una formación,
> **quiero** marcar las lecciones que terminé y ver mi avance y la próxima lección pendiente,
> **para** continuar desde donde lo dejé.

Criterios de aceptación (los 13 de [KAN-7](https://technanobig.atlassian.net/browse/KAN-7), que sustituyen a los siete de la Entrega 1):

1. **Dado que** una lección está pendiente, **cuando** la marco como completada, **entonces** se muestra completada y sigue así tras recargar.
2. **Dado que** una lección está completada, **cuando** la desmarco, **entonces** vuelve a pendiente, también tras recargar. Desmarcar no pide confirmación.
3. **Dado que** una formación tiene 10 lecciones y 4 completadas, **cuando** consulto el avance, **entonces** veo «40 %». Con 1 de 3 veo «33 %» (se redondea hacia abajo).
4. **Dado que** una formación no tiene lecciones (incluidas las que solo tienen bloques vacíos), **cuando** consulto el avance, **entonces** veo «Sin temario» en lugar de un porcentaje y no hay próxima lección.
5. **Dado que** hay lecciones pendientes, **cuando** consulto la formación, **entonces** veo como próxima lección la primera pendiente según el orden de bloques y lecciones, aunque haya completadas después. Se muestran su título y el de su bloque.
6. **Dado que** todas las lecciones están completadas, **cuando** consulto la formación, **entonces** veo «100 %» y no se muestra próxima lección pendiente.
7. El avance y la próxima lección pendiente se ven en «Mis formaciones» y en el detalle, y coinciden para la misma formación. En «Mis formaciones» la próxima lección es texto, sin enlace propio.
8. El avance y la próxima lección se recalculan tras cualquier cambio del temario: si borro una lección o un bloque, o muevo una lección, reflejan el temario actual. Editar el título o la descripción de una lección no cambia su estado.
9. Una lección nueva nace pendiente. Las lecciones que ya existían antes de la migración quedan pendientes.
10. **Rechazo de la API y «no encontrada».** **Dado que** la API responde al marcar o desmarcar con un error de cliente (4xx), **cuando** ocurre, **entonces** veo un aviso de que la API rechazó el cambio y el estado mostrado no cambia. Si la respuesta es «no encontrada» (`404`), el detalle se recarga y avisa, como en HU-02.
11. **Resultado incierto.** **Dado que** se pierde la conexión, se agota el tiempo de espera (15 s) o la API responde con un error 5xx al marcar o desmarcar, **cuando** ocurre, **entonces** veo un aviso que dice que no se sabe si el cambio se guardó, con la opción de recargar el detalle. No se reintenta automáticamente, no se recarga solo y no se afirma que el servidor no guardó el cambio.
12. Marcar y desmarcar sigue la regla de una operación a la vez: con una en curso, los controles son `aria-disabled` y abrir otro formulario o confirmación se ignora.
13. Cada lección tiene un control con nombre accesible que indica a qué lección pertenece. Se puede operar con teclado y el estado completado no se comunica solo con el color. (La comprobación se limita a lo probado; no se declara conformidad de accesibilidad.)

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

Esta sección describe el plan de trabajo de HU-01. HU-02 se gestiona en Jira (proyecto `KAN`, historia KAN-2 con las subtareas KAN-3 a KAN-6) y su detalle está en `openspec/changes/archive/2026-12-26-hu-02-syllabus/` (propuesta, especificación, diseño y tareas). Los estados, responsables, prioridades y dependencias operativas de los tickets y las tareas se gestionan en Jira (proyecto Nivelia, clave `NIV`) y se consultan allí; este documento no los replica.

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
  2. Vista «Mis formaciones»: carga `GET /formations`; muestra nombre, tipo (etiqueta en español), institución o plataforma, categoría, el avance y la próxima lección (HU-03; «Sin temario» si no hay lecciones; HU-02 había retirado el texto fijo) y un enlace a la URL si existe (pestaña nueva, `rel="noopener noreferrer"`); estado de carga, estado vacío y estado de error.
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
