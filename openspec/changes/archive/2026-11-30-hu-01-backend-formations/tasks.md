# Tasks

Antes de empezar: el usuario ha revisado la especificación y la rama es `feature/entrega-2-dg`.

Reglas para todas las tareas:

- Las pruebas definitivas usan las versiones instaladas en el proyecto (D7); las comprobaciones de la planificación no cuentan como evidencia.
- Los pendientes (preguntas de diseño) se cierran anotando en `design.md` la evidencia y la resolución. Si la resolución exige cambiar el contrato, se consulta al usuario **antes** de implementarla, y la tarea sigue abierta hasta su respuesta.

## 1. Modelo y migración

- [x] 1.1 Levantar las bases con `docker compose up -d --wait`; verificar que `npx prisma migrate status` conecta
- [x] 1.2 Añadir `FormationType` y `Formation` a `backend/prisma/schema.prisma` según D1, sin índice sobre `created_at` (D2), y actualizar su comentario de cabecera; verificar con `npx prisma validate`
- [x] 1.3 Generar con `npx prisma migrate dev --create-only --name create_formations`, añadir el `CHECK` y presentar el SQL al usuario; verificar que este lo aprueba
- [x] 1.4 Aplicar en desarrollo y ejecutar `npx prisma generate`; verificar con `npx prisma migrate status` y resolver si Prisma conserva el `CHECK` (pendiente 2): una segunda `migrate dev --create-only` no debe proponer cambios
- [x] 1.5 Aplicar con `prisma migrate deploy` en una base temporal vacía de `db-test` y en la de prueba; consultar el catálogo de la temporal y verificar tabla, columnas, tipos, nulabilidad, valores por defecto, enum con sus siete valores, `CHECK` y ausencia de índices distintos de la clave primaria; eliminar solo la base temporal
- [x] 1.6 Añadir pruebas e2e con SQL directo (registro mínimo con opcionales `NULL`; sin `name`; sin `type`; enum inválido; cada longitud excedida; `name` vacío) y fijar `maxWorkers: 1`; resolver la coincidencia del `CHECK` con `trim` (pendiente 2) comparando en `db-test` cada carácter que `trim` elimina (rechazado) y otros como U+0085, U+180E y U+200B (aceptados); verificar con `npm run test:e2e`
- [x] 1.7 Añadir comprobaciones de tipos del modelo `Formation` generado (campos, nulabilidad y `FormationType`); verificar con `npx tsc --noEmit -p tsconfig.json`

## 2. Validación y configuración

- [x] 2.1 Instalar las versiones de D7; verificar `npm ci`, `npm run build` y `npm test`, e informar del resultado de `npm audit`
- [x] 2.2 Crear `CreateFormationDto` y los dos validadores propios (D3); verificar con pruebas unitarias los escenarios de nombre, tipo, opcionales, longitudes, URL (válidas e inválidas de la spec), tipos de entrada y U+0000
- [x] 2.3 Crear el *guard* (D4); verificar con pruebas e2e, con las dependencias reales y el `ValidationPipe` global: 400 para `otro`, `id`, `createdAt`, `updatedAt`, `constructor`, `__proto__`, `prototype`, `toString`, `valueOf` y `hasOwnProperty`; 415 para formulario `urlencoded`, `text/plain`, `application/ld+json`, charset no admitido y ausencia de `Content-Type`; aceptación de `Application/JSON; charset=utf-8`; y que `GET` y el preflight `OPTIONS` no reciben 415 (este último, tras la tarea 2.4)
- [x] 2.4 Crear `configureApp` con `ValidationPipe` y CORS (D5) y usarla en `main.ts`; verificar con e2e el preflight de `POST` (autorizado, sin 415), que otro origen no queda autorizado (comparando el valor de la cabecera) y que el arranque falla sin `FRONTEND_ORIGIN`
- [x] 2.5 Resolver las entradas de URL que `new URL()` tolera (pendiente 5): probar barras invertidas, credenciales, puertos, puntos, codificación `%` y caracteres no ASCII; registrar cuáles se aceptan y, antes de añadir cualquier regla, consultar al usuario; verificar con pruebas unitarias del comportamiento resuelto
- [x] 2.6 Resolver `FRONTEND_ORIGIN` vacía o `*` (pendiente 6): comprobar qué cabeceras produce cada valor, proponer el comportamiento al usuario si cambia la spec o el contrato, aplicarlo y verificarlo con e2e

## 3. Endpoints

- [x] 3.1 Crear módulo, servicio y controlador con `POST /formations`; verificar con e2e el 201 mínimo y completo, los siete tipos, la normalización, cada límite exacto y excedido, 200 emojis con 201, selectores de variación con 400 y la URL guardada sin modificar (incluida `HTTPS://`)
- [x] 3.2 Verificar con e2e cada caso 400 y 415 de la spec (incluidos array, `null`, cadena, número, cuerpo vacío y JSON mal formado, sin código propio para ellos), que `GET /formations` sin `Content-Type` responde 200, el formato `ErrorResponse` y que no se crea ningún registro
- [x] 3.3 Resolver los caracteres suplentes sueltos (pendiente 1): probar contra `db-test` cada campo de texto, registrar estado y valor guardado, consultar al usuario si hay 500 o alteración del dato, aplicar lo acordado y verificarlo con e2e
- [x] 3.4 Añadir `GET /formations` (D5); verificar con e2e array vacío, orden, ocho campos y persistencia tras cerrar y recrear la aplicación
- [x] 3.5 Añadir una prueba e2e del 500 simulando un fallo del acceso a datos; verificar que no expone detalles internos
- [x] 3.6 Resolver los cuerpos de más de 100 kB (pendiente 4): reproducir el 413 y su formato, consultar al usuario si se documenta o se cambia, aplicar lo acordado y verificarlo con e2e

## 4. OpenAPI

- [x] 4.1 Documentar endpoints y esquemas (D6); verificar con `npm run build`, `npx tsc --noEmit -p tsconfig.json` y una e2e sobre `/docs-json` (versión, rutas, estados, `consumes`, obligatorios, nulables, límites, patrones, enum y `additionalProperties: false`)
- [x] 4.2 Resolver la compatibilidad con `format: uri` (pendiente 3): validar contra el esquema `Formation`, con comprobación de formatos, respuestas reales con URL ASCII y no ASCII; si no cumple, consultar al usuario antes de cambiar el esquema o la forma de guardar; verificar con e2e y revisar `/docs` contra README §4

## 5. Verificación y documentación

- [x] 5.1 Ejecutar en `backend/` `npm run build`, `npm run lint`, `npm run format:check`, `npm test` y `npm run test:e2e`; registrar los resultados
- [x] 5.2 Con `npm run start:dev`, crear y listar una formación con `curl`, reiniciar y volver a listar; verificar que persiste en la base de desarrollo
- [x] 5.3 Actualizar README (instalación, migraciones, estado de §2.5 y §2.6 y servidor en §4), `AGENTS.md` (estado y comandos comprobados) y `prompts.md`; verificar que los comandos documentados funcionan tal como están escritos. En `prompts.md`, registrar la excepción con la que se generaron los cuatro artefactos y completar «[modelo utilizado]» con el dato que confirme el usuario
- [x] 5.4 Contrastar la implementación con la spec y la trazabilidad; verificar que los seis pendientes de `design.md` tienen evidencia y resolución, y entregar al usuario los resultados

## Trazabilidad de criterios de NIV-5

| Criterio | Tareas | Prueba o evidencia |
|---|---|---|
| Especificación revisada antes de implementar | Condición previa | Aprobación del usuario |
| Migración sobre base vacía crea tabla y enum | 1.5 | Consulta del catálogo |
| Registro solo con `name` y `type`; opcionales `NULL` | 1.6, 3.1 | E2e SQL y API |
| Sin `name`, sin `type` o enum inválido falla en la base | 1.6 | E2e con SQL directo |
| Cliente generado con los tipos esperados | 1.7 | `tsc --noEmit` |
| `POST` mínimo 201 con campos del servidor y `null` | 3.1 | E2e |
| Opcionales vacíos guardan `null` | 2.2, 3.1 | Unitarias y e2e |
| Casos inválidos 400 `ErrorResponse`, sin registros | 2.2, 2.3, 2.5, 3.2, 3.3 | Unitarias y e2e |
| Cuerpo demasiado grande 413, sin registros | 3.6 | E2e |
| `GET` lista la más reciente primero | 3.4 | E2e |
| OpenAPI con los esquemas de README §4 | 4.1, 4.2 | E2e y revisión de `/docs` |
| Integración contra la base de prueba | 1.6, 5.1 | `npm run test:e2e` con `setup-env.ts` |
| CORS para el origen del frontend (alcance) | 2.4 | E2e |
| Pruebas unitarias del DTO (alcance) | 2.2 | `npm test` |

## Workflow follow-up

- Commit, push y PR solo con autorización explícita del usuario; entonces se aplican las reglas de cierre de `AGENTS.md`.
- Archivar el cambio cuando el usuario lo pida.
