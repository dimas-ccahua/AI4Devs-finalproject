# Design

## Context

Ver `proposal.md` (motivación). Estado observado el 2026-11-30:

- `frontend/` tiene React 19, React Router 8, Tailwind 4 y shadcn/ui (estilo `new-york`) con un único componente, `Button`. La ruta `/` es un marcador «Inicio»; `layout.test.tsx` y `layout.spec.ts` dependen de él.
- No hay cliente HTTP ni `frontend/.env`; `.env.example` documenta `VITE_API_URL=http://localhost:3001`.
- Pruebas: Vitest con jsdom y Testing Library (sin `user-event`); Playwright arranca solo Vite en 5173.
- `npm run build` del backend borra `backend/dist` (`deleteOutDir`), que usa un `start:dev` en marcha.
- Contrato: `openspec/specs/formation-registry/spec.md` y README §4. La API devuelve los errores `400` como `message: string | string[]` en inglés, sin campo estructurado.
- Reglas del backend que el cliente replica: `backend/src/formations/dto/create-formation.dto.ts` y `validators/`.

## Goals / Non-Goals

**Goals:** cumplir la spec con el mínimo de piezas, separando la interfaz, las reglas del formulario y el acceso HTTP.

**Non-Goals:** biblioteca de estado de servidor o de formularios, caché, código compartido entre `frontend/` y `backend/`, generación de tipos desde OpenAPI, internacionalización y cambios en el backend.

## Decisions

### D1. Rutas y navegación

- `/`: «Mis formaciones». `/formations/new`: «Añadir formación». El título y la barra lateral usan «Mis formaciones»; «Nivelia», en el encabezado, enlaza a `/`.
- Una ruta `*` dentro del layout muestra «Página no encontrada»; un `errorElement` en la ruta raíz cubre los fallos al mostrar una vista. Ambos enlazan a `/`.
- Guardar navega a `/` reemplazando la entrada del historial; cancelar navega a `/` con una entrada nueva. Al montarse, el listado vuelve a pedir los datos. Pulsar un enlace a la vista actual no la vuelve a montar.
- Alternativa: un diálogo sobre el listado. Exige gestionar cierre y refresco, y componentes adicionales; una vista propia es más simple. En ambos casos el foco se gestiona a mano (D8).

### D2. Organización

| Ubicación | Contenido |
|---|---|
| `src/lib/api/` | Tipos del contrato, `listFormations`, `createFormation` y `ApiError` |
| `src/features/formations/` | Etiquetas de tipo, validación pura del formulario, asignación de errores, hook del listado y las dos vistas |
| `src/components/ui/` | `input`, `label` y `native-select` generados con shadcn |
| `src/app/` | Rutas y layout |

### D3. Cliente HTTP

- `fetch`, sin dependencias. URL base en `VITE_API_URL`, sin las barras finales (`//formations` no existe en la API). No hay valor por defecto, que podría apuntar a otro servidor: si falta, no se envía la petición, se avisa en consola y la vista muestra un error.
- `frontend/.env.example` documenta ambas variables y el README, la copia a `frontend/.env`. La copia local se crea solo si no existe.
- Tiempo límite en `VITE_API_TIMEOUT_MS`: entero entre 1 y 2147483647 (máximo de `setTimeout`); si falta o no es válido, 15000. Se aplica con `AbortController` y `setTimeout`, controlables con los temporizadores simulados de Vitest. Cubre la espera de la respuesta y, en el listado, la lectura del cuerpo.
- `POST` con `Content-Type: application/json`. Un 201 es éxito sin leer el cuerpo, porque el listado vuelve a pedir los datos.
- `ApiError` distingue cuatro casos: configuración ausente (no se envió), rechazo (`4xx`, con estado y mensajes), resultado incierto (sin respuesta, tiempo límite, `5xx` u otro estado) y respuesta incompatible. En el listado todos llevan al estado de error.
- **Estructura del listado:** `listFormations` comprueba la respuesta completa antes de devolverla: es un array y cada elemento es un objeto (no `null` ni array) con `id`, `name` y `type` de texto, `type` entre los siete valores y `category`, `institution` y `url` de texto o `null` (un campo ausente es incompatible). Los campos adicionales se ignoran. Un elemento incompatible invalida todo el listado: error con reintento, nunca un listado parcial ni vacío. No se comprueban `createdAt` ni `updatedAt`, que la vista no usa, ni el contenido de los textos.
- No hay reintentos automáticos.
- Estado del listado en un hook propio (carga, datos, error y reintento) que cancela la petición al desmontarse e ignora esa cancelación. Alternativa descartada: *loaders* de React Router, que reparten esos estados entre la ruta y la vista.

### D4. Formulario y validación

- Estado local y una función pura `validate(values)` que devuelve el cuerpo normalizado o los errores por campo. Sin biblioteca de formularios: son cinco campos.
- Replica las reglas del backend: `trim`, longitud con `[...value].length`, U+0000, `\p{Surrogate}` y la comprobación de URL (esquema y host, sin espacios ni control, `URL.canParse`, sin credenciales).
- `noValidate` en el formulario y sin atributo `maxlength`, que cuenta unidades UTF-16 y limitaría textos que la API admite.
- La URL usa `type="text"` con `inputMode="url"`. Un campo de texto de una línea elimina los saltos de línea de su valor (comprobado en Chromium 159); se acepta, y la validación actúa sobre el valor del campo.
- **Diferencias del analizador de URL** (comprobado con `URL.canParse` en Chromium 159 y Node 24.22.3):

  | URL | Chromium | Node (API) | Efecto |
  |---|---|---|---|
  | `https://exa%20mple.com` | acepta | rechaza | Se envía; el `400` aparece junto al campo |
  | `https://a%20b.com` | acepta | rechaza | Igual |
  | `https://％41` (U+FF05) | acepta | rechaza | Igual |
  | `https://a<U+0870>b.com` | rechaza | acepta | Excepción: se envía y decide la API (abajo) |

  La lista no es exhaustiva y puede cambiar con las versiones; Firefox y Safari no se han comprobado. Vitest usa el analizador de Node, también con jsdom, así que no detecta estas diferencias.
- **Excepción al rechazo sin petición** (aprobada por el usuario). Con las reglas anteriores, el cliente bloqueaba 566 de unos 2,6 millones de URL generadas que la API admite, como la última de la tabla; con la excepción, ninguna. Orden de las comprobaciones de `validate`:
  1. Esquema `http`/`https` con host, sin espacios ni caracteres de control: siempre, sin excepción.
  2. Si `new URL` analiza el valor: sin usuario ni contraseña.
  3. Si no lo analiza y el *authority* (texto entre `//` y el primer `/`, `\`, `?` o `#`) no contiene caracteres no ASCII, `%` ni `xn--` (sin distinguir mayúsculas): error de formato.
  4. Si no lo analiza y sí los contiene: error solo si hay credenciales, es decir, si lo anterior a la última `@` del *authority* no es vacío ni `:`; en otro caso se envía y decide la API.
- Coste: más URL inválidas con esos hosts llegan a la API (el error sigue junto al campo, pero con petición). Se sigue bloqueando sin petición lo demás: puertos fuera de rango, corchetes, `<` y credenciales. La prueba fue de un solo navegador y de variaciones de un carácter: no es exhaustiva.
- La duplicación con el backend es deliberada: no hay paquete compartido. La API sigue siendo la autoridad.

### D5. Selector de tipo

`NativeSelect` de shadcn/ui (un `<select>` nativo) con una primera opción vacía «Selecciona un tipo». Usa el teclado y la semántica del control nativo, y no depende de las API de puntero que jsdom no implementa. Alternativa: `Select` de Radix, que necesita simular `hasPointerCapture` y `scrollIntoView` en jsdom.

### D6. Errores del servidor

- Cada mensaje de un `400` se asigna al campo cuya clave sea su primera palabra, como en los mensajes actuales (`name should not be empty`, `url must be…`). Se muestra un texto fijo en español por campo, que resume su regla.
- `message` puede ser un texto o una lista. Lo que no encaje (`property X should not exist`, cuerpo no válido, 413, 415 u otro `4xx`) va a un aviso general.
- El resultado incierto tiene su propio aviso: «No sabemos si la formación se guardó. Consulta «Mis formaciones» antes de volver a intentarlo; puede tardar en aparecer», con un enlace a `/` en una pestaña nueva, que no descarta lo escrito.
- Alternativa: que la API devuelva errores estructurados. Cambia el contrato y queda fuera de alcance.

### D7. Pruebas y entorno aislado de Playwright

- Vitest: validación (tabla de casos), asignación de errores, cliente HTTP con `fetch` y temporizadores simulados, y vistas y rutas con Testing Library. Comprueba roles, atributos y foco en jsdom; no el uso real del teclado ni lo que anuncia un lector de pantalla.
- Playwright usa puertos propios, distintos de los de desarrollo, con `reuseExistingServer: false` en ambos servidores. Si un puerto está ocupado, falla.

| Servidor | Puerto | Arranque | Disponible cuando responde |
|---|---|---|---|
| Backend de pruebas, `cwd: ../backend` | 3002 | compilar y ejecutar (abajo), con `PORT=3002` y `FRONTEND_ORIGIN=http://localhost:5174` | `http://localhost:3002/formations` |
| Vite | 5174 | `npm run dev -- --port 5174`, con `VITE_API_URL=http://localhost:3002` y `VITE_API_TIMEOUT_MS=15000` | `http://localhost:5174` |

  ```bash
  rm -rf node_modules/.cache/nivelia-e2e &&
  npx tsc -p tsconfig.build.json --outDir node_modules/.cache/nivelia-e2e --incremental false &&
  node -r ts-node/register -r ./test/setup-env.ts node_modules/.cache/nivelia-e2e/main.js
  ```

- Compilar en `node_modules/.cache/` no toca `backend/dist` ni requiere cambiar archivos del backend.
- `test/setup-env.ts` sustituye `DATABASE_URL` por `DATABASE_URL_TEST` y rechaza que apunten a la misma base; `main.ts` no sobrescribe las variables ya definidas.
- `/formations` consulta la base: sin `db-test` o sin la tabla responde con error y Playwright no la da por disponible (admite estados 200–403). No detecta cualquier migración pendiente: `prisma migrate deploy` contra la base de prueba y `prisma generate` son condiciones previas documentadas.
- Comprobado: `loadEnv` de Vite 8 da prioridad a una variable de entorno sobre `.env`; `tsc` compila el backend en otra carpeta sin crear archivos en las fuentes. Sin comprobar: el arranque desde esa carpeta y el entorno completo (tarea 1.3).
- Aislamiento de datos: una formación con nombre único creada por la prueba debe estar en la base de prueba y no en la de desarrollo (consulta de solo lectura en ambas).
- Cada ejecución usa nombres únicos y no borra datos; las e2e del backend limpian la tabla.
- Casos: alta con teclado, recarga, «atrás», enlace en pestaña nueva, regreso en pantalla pequeña y rechazo de URL solo en la API contra el backend real; listado vacío y con error interceptando `GET http://localhost:3002/formations`.
- El enlace externo se abre con la petición interceptada en el contexto: se comprueba la URL de la nueva pestaña y que no tiene `opener`, sin depender de la red.

### D8. Foco

- El layout lleva el foco al `h1` de la vista (`tabIndex={-1}`) cuando cambia la ruta; compara con la ruta anterior, de modo que la carga inicial no lo mueve, tampoco con el doble efecto de `StrictMode`.
- Reintentar el listado lleva el foco a su encabezado, porque el botón desaparece.
- Un botón deshabilitado pierde el foco: durante el envío pasa al texto «Guardando…» (`role="status"`), que advierte de que salir no impide que se guarde. Al fallar, va al primer campo inválido o, si no hay ninguno, al aviso (`role="alert"`).

### D9. Salir durante un envío

- Cancelar y la navegación siguen activos. La petición no se cancela al salir, porque cancelarla no garantiza que el servidor no la procese.
- La vista recuerda si sigue montada y, si no, ignora la respuesta: sin navegación, estado ni foco.
- Alternativas descartadas: bloquear la salida (retiene al usuario hasta 15 segundos) y cancelar la petición.

## Risks / Trade-offs

Ningún riesgo se considera aceptado sin confirmación del usuario.

- [Los mensajes del backend cambian y D6 deja de asignarlos] → Las pruebas usan los mensajes reales actuales; lo no reconocido cae en el aviso general.
- [Las reglas duplicadas divergen] → Reutilizar en Vitest los casos de las pruebas del DTO.
- [El analizador de URL difiere] → La API decide en lo que el cliente deja pasar. La excepción de D4 evita bloquear URL que la API admite, a costa de enviar algunas que rechazará.
- [Reenviar tras un resultado incierto duplica la formación] → La API no es idempotente y no hay borrado; el aviso pide comprobar el listado. Una petición abandonada puede completarse después de la consulta.
- [Al salir durante un envío, el listado se pide antes de que termine la creación, o el fallo pasa inadvertido] → Se advierte antes de salir; recargar actualiza el listado.
- [El contenido de un campo del listado es inesperado] → La comprobación de estructura (D3) cubre tipos y valores de `type`, no el contenido de los textos; un fallo al mostrar cae en la pantalla de D1.
- [No se comprueba con lectores de pantalla] → Queda registrado como pendiente.
- [Playwright y las e2e del backend comparten la base de prueba] → No ejecutarlas a la vez.
- [`shadcn add` consulta un registro externo y puede modificar `index.css` o añadir dependencias] → Revisar el diff; cualquier dependencia nueva se consulta antes.
- [Enlace con un esquema no admitido guardado directamente en la base] → La vista solo enlaza `http` y `https`.
