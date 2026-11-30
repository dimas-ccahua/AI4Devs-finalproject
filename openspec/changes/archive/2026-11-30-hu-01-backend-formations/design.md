# Design

## Context

Ver `proposal.md`. Estado observado:

- `backend/` es un proyecto NestJS 12.6.0 CommonJS con `PrismaModule`/`PrismaService` (adaptador `pg`) y el `AppController` de ejemplo.
- Prisma 7.10.1: esquema sin modelos, sin `prisma/migrations/`, cliente generado en `src/generated/prisma/`.
- `main.ts` carga `.env`, activa los *shutdown hooks* y escucha en `PORT`. No configura validación ni CORS.
- Nest registra por defecto los analizadores JSON y `urlencoded`.
- `test/setup-env.ts` fuerza `DATABASE_URL = DATABASE_URL_TEST`. Las pruebas e2e crean la app sin pasar por `main.ts`.
- No están instalados `class-validator`, `class-transformer` ni `@nestjs/swagger`.

### Comprobaciones de la planificación

Ninguna usó la base de datos ni las dependencias finales instaladas en el proyecto. La implementación MUST repetirlas con las dependencias reales.

| Comprobación | Versiones usadas | Observado |
|---|---|---|
| Reproducción de A1–A3 (revisión adversarial) | NestJS 12.6.0 del proyecto, Node 24.22.3, `class-validator` **0.14.0** y `class-transformer` 0.5.1 de una instalación global ajena (n8n) | Claves `constructor`, `__proto__`, `prototype`, `toString`, `hasOwnProperty` y `valueOf` aceptadas con 201; `urlencoded` desde otro origen, 201; cuerpos no objeto, ausentes o mal formados, 400 sin código propio |
| *Guard* de la petición (D4) | NestJS 12.6.0 del proyecto, Node 24.22.3, sin validadores ni `ValidationPipe` | Ve las claves especiales del cuerpo original y responde 400; 415 para otros `Content-Type` o su ausencia; JSON mal formado, 400 |
| `isURL`, `isLength`, `contains` | `validator` 13.15.35 extraído en un directorio temporal | `isURL` acepta `http:example.com` y U+0001 y rechaza `mi_host.com`; `isLength` da por válidos 300 puntos de código con selectores de variación para un máximo de 200; `contains` detecta U+0000 |
| Tipos de OpenAPI (D6) | `@nestjs/swagger` 12.1.2, lectura de sus `.d.ts` y del documento base; sin compilar | `ApiSchemaOptions` solo admite `name` y `description`; la versión por defecto es `3.0.0` |
| `NotContains` | `class-validator` 0.15.1, lectura del código | Se apoya en `validator.contains` |

## Goals / Non-Goals

**Goals:**

- Cumplir `specs/formation-registry/spec.md` con las capas controlador → servicio → Prisma.
- Usar el comportamiento del framework siempre que cumpla el requisito.
- Que las pruebas e2e ejerciten la misma configuración HTTP que la aplicación real.

**Non-Goals:**

- Repositorios, filtros de excepciones propios, interceptores de serialización o un módulo de configuración.
- Retirar el `AppController` de ejemplo.

## Decisions

### D1. Modelo y migración

| Elemento | Decisión |
|---|---|
| `id` | `@default(dbgenerated("gen_random_uuid()")) @db.Uuid`: la base asigna el UUID, también en escrituras directas |
| `name`, `category`, `institution`, `url` | `@db.VarChar(200/100/150/2048)` |
| `type` | Enum Prisma `FormationType`, mapeado a `formation_type` en PostgreSQL |
| `createdAt` | `@default(now()) @db.Timestamptz(3)` |
| `updatedAt` | `@default(now()) @updatedAt @db.Timestamptz(3)` |
| Nombres | `@@map("formations")`, `@map("created_at")`, `@map("updated_at")` |
| `name` no vacío | Restricción `formations_name_not_blank_check` añadida al SQL de la migración |

- Precisión de milisegundos: es la que conservan `Date` y el JSON.
- El `@default(now())` de `updatedAt` permite una inserción directa con solo `name` y `type`.
- Alternativa descartada: `@default(uuid())`, que genera el id en el cliente.
- El esquema de Prisma no declara restricciones `CHECK`: se escribe a mano en el SQL **antes** de aplicar la migración. La expresión debe tratar como espacio los mismos caracteres que `String.prototype.trim`; `btrim` solo quita el espacio y `[[:space:]]` depende de la configuración regional. SQL aprobado por el usuario y aplicado en desarrollo (estado de la verificación en «Open Questions»):

  ```sql
  ALTER TABLE "formations" ADD CONSTRAINT "formations_name_not_blank_check"
    CHECK ("name" ~ '[^\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]');
  ```

- La restricción no impide espacios al principio o al final en escrituras directas: de eso se encarga la API.
- `VARCHAR(n)` trunca sin error un exceso formado solo por espacios finales (U+0020) y rechaza cualquier otro. Se acepta para las escrituras directas (decisión del usuario; ver «Evidencia y resoluciones»).
- Flujo: `prisma migrate dev --create-only --name create_formations`, editar y revisar el SQL con el usuario, aplicar y `prisma generate` (Prisma 7 no lo ejecuta al migrar). La base de prueba se migra con `prisma migrate deploy` y `DATABASE_URL=$DATABASE_URL_TEST`.

### D2. Sin índice sobre `created_at`

Decidido por el usuario: no se crea por ahora. La demo es de un usuario y el listado lee todas las filas; no se ha medido. Se puede añadir en una migración posterior, por ejemplo al introducir paginación.

### D3. Normalización y validación en el DTO

- `ValidationPipe` global con `whitelist`, `forbidNonWhitelisted` y `transform`, **sin** `enableImplicitConversion`.
- Un `@Transform` recorta con `String.prototype.trim` solo si el valor es string; en los tres opcionales, además, `""` pasa a `null`. Cualquier otro tipo llega intacto a los validadores.
- Validadores del framework: `@IsString`, `@IsNotEmpty` (`name`), `@IsEnum` (`type`), `@IsOptional` (opcionales), `@NotContains('\0')` y `@Matches(/^\P{Surrogate}*$/u)` contra suplentes sueltos.
- El servicio convierte los opcionales omitidos en `null` y pasa a Prisma campo a campo.
- Solo dos validadores propios, porque el framework no cumple:
  - **Longitud en puntos de código** (`[...value].length`): `@MaxLength` descuenta selectores de variación y dejaría pasar valores que `VARCHAR` rechaza.
  - **URL:** `@IsUrl` acepta `http:example.com` y caracteres de control, y rechaza hosts válidos como `mi_host.com`. El validador exige:

    | Regla | Justificación |
    |---|---|
    | Empieza por `http://` o `https://`, sin distinguir mayúsculas | URL absoluta `http`/`https` (decisión del usuario) |
    | Tras `//` hay un host: no sigue `/`, `\`, `?`, `#` ni el final | Una URI `http` exige host no vacío (RFC 9110 §4.2); `new URL()` reinterpreta `https:///ruta` y `https://\ruta` |
    | Sin espacios ni caracteres de control | No forman parte de una URI (RFC 3986 §2) |
    | `new URL()` la analiza sin error | Descarta host o puerto imposibles |
    | `username` y `password` vacíos según `new URL()` | Decisión del usuario: no guardar ni mostrar credenciales. Una `@` sin ellas se admite |
    | 2048 caracteres como máximo | Límite acordado |

- Cuerpos ausentes, JSON mal formado, cadenas, números o `null`: los resuelve el framework con 400. Los cuerpos array los rechaza el *guard* (D4). Se cubren con pruebas e2e.
- Tamaño: se mantienen los límites por defecto de `body-parser` 2 (102400 bytes ya descomprimidos y 1000 parámetros en `urlencoded`), sin código; se documentan y se fijan con pruebas e2e.

### D4. Comprobaciones de la petición: tipo de contenido y claves

- Un *guard* aplicado solo al manejador de `POST /formations` (ni global ni de controlador), que se ejecuta antes de los *pipes*. No afecta a `GET` ni al preflight `OPTIONS`, que resuelve CORS:
  1. Si el tipo de medio de `Content-Type` (sin parámetros, sin distinguir mayúsculas) no es `application/json`, o falta, responde 415.
  2. Si el cuerpo es un objeto, rechaza con 400 toda clave propia distinta de las cinco admitidas, con el mensaje `property <clave> should not exist`.
  3. Si el cuerpo es un array, o algún campo contiene un objeto o un array, responde 400. Solo mira el primer nivel, sin recorrer el contenido; `null` se sigue admitiendo.
- La regla 3 se añadió tras la revisión de la implementación: `class-transformer` recorre los valores de forma recursiva antes de validarlos y unos miles de niveles agotaban la pila (500). Hay pruebas de regresión con 50 000 arrays y 16 000 objetos anidados.
- La regla 2 es necesaria porque Nest elimina `__proto__`, `prototype` y `constructor` antes de validar y `class-transformer` omite claves como `toString`; `forbidNonWhitelisted` no las ve. Se mantiene activado.
- El 415 impide que un formulario de otro origen escriba sin *preflight*.
- Alternativas descartadas: un *pipe* en `@Body()` (se ejecuta después del global) y desactivar el analizador `urlencoded` (por sí solo no da 415).

### D5. Configuración compartida, módulo y errores

- `configureApp(app)` registra el `ValidationPipe`, CORS y OpenAPI. La usan `main.ts` y las pruebas e2e.
- CORS: `origin: FRONTEND_ORIGIN`. Si falta la variable, el arranque falla con un mensaje claro.
- `src/formations/`: `FormationsModule` importa `PrismaModule`; controlador, servicio, DTO y *guard*.
- Orden: `createdAt desc` e `id desc` como desempate.
- La respuesta es el registro de Prisma; `Date` se serializa en ISO 8601.
- Errores: formato por defecto de Nest, compatible con `ErrorResponse` (`error` es opcional).

### D6. OpenAPI

- `@nestjs/swagger` 12.1.2, interfaz en `/docs` y JSON en `/docs-json`.
- `setOpenAPIVersion('3.0.3')`: el valor por defecto es `3.0.0`.
- Decoradores explícitos, sin el plugin de la CLI: `@ApiSchema({ name })` para los nombres de README §4; `@ApiProperty` con `nullable`, `maxLength`, `minLength`, `pattern`, `format`, `enumName: 'FormationType'` y `oneOf` (`ErrorResponse.message`); `@ApiConsumes('application/json')` y respuestas 201, 200, 400, 413, 415 y 500. `Formation.url` no declara `format: uri`.
- La librería envuelve la referencia al enum en un `allOf`; `openapi.ts` la deja como `$ref`, igual que README §4. La ruta `GET /` del scaffolding se excluye del documento.
- `additionalProperties: false` no cabe en `@ApiSchema`. Se asigna sobre `components.schemas.CreateFormationRequest` del documento que devuelve `createDocument`, comprobando que no sea una referencia; el tipo `SchemaObject` lo admite sin *cast* a `any`.
- Una prueba e2e lee el bloque OpenAPI de README §4 y compara con él la versión, el título, las operaciones y los esquemas del documento generado, sin descripciones ni ejemplos. Usa `js-yaml` 5.5.0 (dependencia de desarrollo, la misma versión que ya instalaba `@nestjs/swagger`).

### D7. Dependencias y pruebas

- Versiones exactas: `class-validator` 0.15.1, `class-transformer` 0.5.1 y `@nestjs/swagger` 12.1.2. Sin `--force` ni `--legacy-peer-deps`.
- Unitarias (`src/**/*.spec.ts`): DTO a través de un `ValidationPipe` con las mismas opciones, y validadores.
- E2e (`test/`): base de prueba migrada; limpian `formations` entre casos; `maxWorkers: 1` en `jest-e2e.json`.
- Integridad: con SQL directo parametrizado (`$executeRaw`); el cliente tipado rechazaría los datos antes de llegar a la base.
- Tipos: `isolatedModules` puede hacer que `ts-jest` no compruebe tipos, así que se verifican con `npx tsc --noEmit`.
- Migración sobre base vacía: en una base temporal creada en `db-test` para esta comprobación y eliminada al terminar. No se borran volúmenes ni otras bases.

## Risks / Trade-offs

- [La longitud de OpenAPI se aplica al valor sin recortar] → Documentado; el servidor es la referencia.
- [`@nestjs/swagger` es solo ESM] → Comprobar build, arranque y pruebas al instalarlo.
- [Nuevas dependencias con avisos de `npm audit`] → Ejecutarlo e informar; sin `overrides` ni `--force`.
- [Mensajes de validación en inglés] → Se aceptan; el frontend muestra los suyos.
- [Las pruebas e2e borran filas] → Solo contra `DATABASE_URL_TEST`; se mantiene la protección de `setup-env.ts`.
- [El `CHECK` no figura en `schema.prisma`] → Comprobar que una segunda `migrate dev --create-only` no propone eliminarlo; si genera una migración de comprobación vacía y sin aplicar, retirarla.

## Migration Plan

1. Con `db` y `db-test` levantados, generar la migración sin aplicarla, añadir el `CHECK` y revisar el SQL.
2. Aplicar en desarrollo y en pruebas.
3. Corrección o reversión:
   - **Sin aplicar en ninguna base:** se edita o descarta el borrador.
   - **Aplicada en alguna base:** no se edita ni se borra, y no se toca `_prisma_migrations`. Se crea una migración nueva que corrige o revierte, se revisa su SQL y se aplica en todas las bases. Si elimina la tabla o datos, requiere autorización del usuario.
   - **Fallida a medias:** detenerse, informar y acordar la recuperación con los comandos de Prisma (`migrate resolve`).
   - Si Prisma propone un *reset*, no se acepta sin autorización expresa.

## Open Questions

Las seis preguntas quedaron resueltas durante la implementación; la evidencia y las decisiones figuran debajo de la tabla.

| Prioridad | Afecta a | Pregunta | Tareas |
|---|---|---|---|
| 1 | Datos | ¿Un carácter suplente suelto (`\ud800`) en un texto o URL produce 500 o se guarda alterado? | 3.3 |
| 2 | Datos | ¿La expresión del `CHECK` coincide con `trim` en PostgreSQL, y Prisma la conserva en migraciones posteriores? | 1.4, 1.6 |
| 3 | Contrato | ¿Una URL con caracteres no ASCII, guardada tal cual, es compatible con `format: uri` de `Formation.url`? | 4.2 |
| 4 | Contrato | Un cuerpo de más de 100 kB devuelve 413 (reproducido), estado no documentado. ¿Se documenta o se cambia? | 3.6 |
| 5 | Contrato | `new URL()` es tolerante (por ejemplo, `\` dentro de la ruta). ¿Hay entradas aceptadas que no deban serlo? Hoy no se añaden reglas. | 2.5 |
| 6 | Configuración | ¿Qué hacer si `FRONTEND_ORIGIN` es `*` o una cadena vacía? | 2.6 |

### Evidencia y resoluciones

**Pendiente 2 (resuelto, sin cambios en la spec ni en el contrato).** Con Prisma 7.10.1 y PostgreSQL 18:

- Consulta de solo lectura en `db-test`, de U+0001 a U+FFFF sin los suplentes: `trim` de JavaScript elimina 25 caracteres y la expresión rechaza exactamente esos 25. La cadena vacía y la formada solo por espacios no cumplen; un texto con espacios alrededor y un emoji sí.
- Tras aplicar la migración en desarrollo (`migrate deploy`), una segunda `migrate dev --create-only` generó una migración vacía: Prisma no propuso eliminar el `CHECK`. Se retiró sin aplicarla y la restricción sigue en el catálogo. **Prisma la conserva** en este caso; no se ha probado con cambios posteriores sobre la tabla.
- Prueba e2e sobre la restricción aplicada (`test/formations-integrity.e2e-spec.ts`): rechaza la cadena vacía, cada uno de los 25 caracteres que `trim` elimina y su combinación; acepta U+0085, U+180E, U+200B y un texto con espacios alrededor. `npm run test:e2e`: 44 de 44.
- Resolución: se mantiene la expresión aprobada.

**Pendiente 6 (resuelto, sin cambios en la spec ni en el contrato).** Cabeceras observadas con la aplicación real:

| `FRONTEND_ORIGIN` | Efecto antes del cambio |
|---|---|
| `""` | Sin cabeceras CORS y preflight 404: el frontend queda bloqueado sin aviso |
| `"*"` | `Access-Control-Allow-Origin: *`: autoriza cualquier origen, contra la spec |
| `" "` | Cabecera vacía |
| Origen con `/` final | La cabecera conserva la barra y no coincide con el `Origin` del navegador |

- Resolución: `configureApp` impide el arranque si falta, queda vacía tras recortar o es `*`. Verificado con e2e.
- No se valida el formato del origen (por ejemplo, la barra final).

**Pendiente 1 (resuelto: rechazar con 400, decisión del usuario).** Contra `db-test`, un suplente suelto (`\ud800`, `\udc00`) en `name`, `category`, `institution` o la ruta de `url` responde 201 y se guarda y devuelve como U+FFFD (el dato se altera, sin 500). En el host de `url` responde 400.

- Resolución: 400 en los cuatro campos de texto; el Unicode válido, incluidas las parejas de suplentes, se conserva. Verificado con pruebas unitarias y e2e.

**Pendiente 3 (resuelto: quitar `format: uri` de `Formation.url`, decisión del usuario).** Respuestas reales validadas contra el esquema `Formation` publicado, con ajv 8.20.0 y ajv-formats 3.0.1 en modo completo (dependencias transitivas, solo para esta comprobación):

- Cumplen: `null`, URL ASCII habituales, `HTTPS://`, `%C3%B1`, `xn--`, `mi_host.com`, `localhost` con puerto e IPv6.
- No cumplen `format: uri`, aunque se aceptan con 201: caracteres no ASCII en host, ruta o consulta; `<`, `>`, `|`, llaves; barra invertida; `%` no seguido de dos hexadecimales.
- Resolución: se retira el formato; el comportamiento no cambia y la URL se sigue guardando tal como se envía.

**Pendiente 4 (resuelto: documentar el 413 y su límite, decisión del usuario).** Un cuerpo de 101 kB `application/json` (válido o mal formado) o `urlencoded` responde 413 `{"statusCode":413,"message":"request entity too large"}`, compatible con `ErrorResponse`; con `text/plain` responde 415. Uno de 99 kB llega a la validación (400). No crea registros.

Medido además: 102400 bytes se validan y 102401 responden 413; el límite se aplica al cuerpo descomprimido; un formulario con más de 1000 parámetros responde 413 y con más de 32 niveles, 400 (`The input exceeded the depth`); un gzip inválido responde 400 y una codificación desconocida en JSON, 415.

- Resolución: sin cambios de comportamiento; documentado en la spec, README §4 y OpenAPI. Verificado con e2e salvo los casos de gzip inválido y codificación desconocida, comprobados con una consulta puntual.

**Pendiente 5 (resuelto: rechazar usuario o contraseña, sin otras restricciones; decisión del usuario).** Resultado del validador implementado:

- Se aceptan: barra invertida tras el host o en la ruta (`https://example.com\ruta`; `new URL()` la lee como `/`); credenciales (`user:pass@`, `@` vacía, varias `@`); puerto 0, vacío o con ceros; hosts `.`, `..`, `example..com`, `.example.com`, `-a.com`, `*`, `a,b`, comillas, IPv4 abreviada o decimal; `%41` en el host; `%` inválido o `%00` en la ruta; caracteres no ASCII, incluidos U+200B y U+202E; `<>|{}^` en la ruta.
- Se rechazan: puerto mayor que 65535 o no numérico; credenciales o puerto sin host; `%` inválido o `%20` en el host; IPv4 imposible; `<`, `|` o espacios en el host.
- Resolución: se rechaza una URL con `username` o `password` no vacíos (incluida `a@b@c.com`). El resto de la lista, incluida una `@` vacía, se sigue aceptando. Verificado con pruebas unitarias y e2e.

**Textos demasiado largos escritos con SQL directo (resuelto: describir el comportamiento de `VARCHAR`, decisión del usuario).**

Comprobado en `db-test` (PostgreSQL 18), en una transacción revertida y con pruebas e2e:

- Si el exceso sobre `VARCHAR(n)` son solo espacios U+0020 al final, la base **no rechaza** la escritura: la trunca a `n` sin error, en los cuatro campos de texto.
- Un tabulador o un espacio no separable sobrantes, o espacios al principio, se rechazan con `value too long`.
- Un `name` que al truncarse queda solo con espacios lo rechaza el `CHECK`.

Nunca se guarda un valor por encima del máximo y la API no se ve afectada, porque recorta y valida antes de escribir.

- Resolución: se ajusta el requisito «Integridad de los datos almacenados» sin cambiar el código ni la migración. Alternativa descartada: columnas `TEXT` con restricciones `CHECK`, que exigía otra migración y cambiar el modelo.
