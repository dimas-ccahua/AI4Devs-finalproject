# Tasks

Antes de empezar: el usuario ha revisado la especificación y el diseño, y la rama es `final-project-dg`. Los grupos 1 a 3 corresponden a KAN-4, los grupos 4 y 5 a KAN-5 y el grupo 6 a KAN-6.

Reglas para todas las tareas:

- No se cambia el comportamiento de HU-01 (alta y listado de formaciones). Los tests actuales deben pasar con sus casos sin modificar, salvo los que comprueban «Sin temario» (tarea 4.2).
- No se aplica ninguna migración sin que el usuario haya revisado su SQL, ni se acepta un *reset* de Prisma.
- No se añaden dependencias npm sin consultarlo.
- No se crean commits, push ni PR, ni se cambia el estado de las incidencias de Jira, salvo que el usuario lo pida.
- Las pruebas del backend y de Playwright comparten la base de prueba: se ejecutan una detrás de otra, no a la vez.
- Si una suposición del diseño no se cumple (por ejemplo, `ParseUUIDPipe` con 404), se aplica la alternativa que describe el diseño; si cambia el alcance o el contrato, se consulta antes.

## 1. Modelo y migración

- [x] 1.1 Añadir `Block` y `Lesson` a `backend/prisma/schema.prisma` (D1) y generar la migración con `npx prisma migrate dev --create-only --name create_blocks_and_lessons`, sin aplicarla; verificar que existe el SQL nuevo y que `git diff` no muestra cambios en `create_formations`
- [x] 1.2 Añadir al SQL los cuatro `CHECK` (título no vacío en bloques y lecciones, y `position >= 0` en ambas) con la expresión de `formations_name_not_blank_check`, y presentar el SQL al usuario; verificar que el usuario lo aprueba antes de continuar
- [x] 1.3 Aplicar la migración en desarrollo y, con `DATABASE_URL=$DATABASE_URL_TEST`, en pruebas, y ejecutar `npx prisma generate`; verificar con `npx prisma migrate status` en ambas bases («Database schema is up to date!») y con una segunda `migrate dev --create-only` que sale vacía y se retira sin aplicar, y con una consulta de solo lectura que los cuatro `CHECK` siguen en el catálogo
- [x] 1.4 Añadir `test/syllabus-integrity.e2e-spec.ts` con SQL directo parametrizado (spec `syllabus`, «Integridad de los datos del temario»); verificar con `npm run test:e2e` bloque sin formación, lección sin bloque, título vacío y en blanco con cada carácter que `trim` elimina, posición duplicada y negativa, y la cascada formación → bloques → lecciones y bloque → lecciones

## 2. Código compartido (sin cambio de comportamiento)

- [x] 2.1 Mover `trim`, `trimToNull`, `NO_LONE_SURROGATES`, `NULL_CHARACTER` y `MaxCodePoints` a `backend/src/common/` y actualizar el DTO de formaciones; verificar con `npm test` y `npx tsc --noEmit -p tsconfig.json` sin editar ningún caso existente
- [x] 2.2 Extraer el *guard* JSON parametrizable por claves permitidas y hacer que `CreateFormationRequestGuard` lo use; verificar con `request-checks.e2e-spec.ts` y las pruebas del DTO sin editar sus casos, y con una prueba unitaria nueva que repita para otras claves el 415, el 400 por clave no prevista (`__proto__`, `constructor`) y por valores anidados

## 3. API del temario

- [x] 3.1 Implementar `GET /formations/:formationId` con el temario ordenado y `ParseUUIDPipe` con 404 (D2, D3); verificar con `npm run test:e2e` los escenarios de la spec `formation-registry`: sin temario, con temario reordenado, descripción nula, formación inexistente, identificador mal formado con `statusCode` 404, y que `GET /formations` sigue sin `blocks`
- [x] 3.2 Crear `SyllabusModule`, los DTO de título y descripción y las altas de bloque y de lección, con bloqueo del padre y posición al final (D3, D4); verificar con pruebas unitarias del DTO (recorte, vacío, solo espacios, ausente, nulo, tipo incorrecto, 200 y 201 caracteres, 200 emojis, U+0000, suplente suelto, descripción vacía a `null`) y con e2e: primer bloque, al final del orden, persistencia con otra instancia de la aplicación, bloque y formación inexistentes con 404, y el 415, 400 por campo no previsto o cuerpo no válido y 413
- [x] 3.3 Implementar la edición de bloques y de lecciones; verificar con e2e título nuevo sin cambiar la posición, título no válido sin cambios, campo omitido que conserva la descripción, descripción vaciada a `null` y 404
- [x] 3.4 Implementar subir y bajar con intercambio en transacción (D4); verificar con e2e subir, bajar, persistencia, extremo con 409 sin cambios, 404, lecciones que no cambian de bloque, el intercambio de posiciones (los dos elementos intercambian su posición exacta, a través de `max + 1`, sin tocar las posiciones de los demás ni las de otros padres y sin dejar posiciones duplicadas, también con saltos en la numeración), y dos movimientos simultáneos que dejan un orden coherente
- [x] 3.5 Implementar la eliminación de bloques y de lecciones con 204; verificar con e2e el bloque con sus lecciones, el orden de los demás, otras formaciones intactas, una sola lección, el bloque que queda sin lecciones y 404
- [x] 3.6 Comprobar el formato de los errores del temario y CORS de los métodos nuevos; verificar con e2e `ErrorResponse` en 400, 404, 409 y 500 (sin detalles internos) y un *preflight* del origen configurado para `PATCH` y `DELETE`, y que otro origen no queda autorizado
- [x] 3.7 Documentar el contrato en OpenAPI (D5) y actualizar el bloque OpenAPI y el texto de README §4 en la misma tarea; verificar que `openapi.e2e-spec.ts` pasa con las rutas y esquemas nuevos de README, y que todos los esquemas de petición rechazan propiedades adicionales
- [x] 3.8 Cerrar el grupo; verificar con `npm run lint`, `npm run format:check`, `npx tsc --noEmit -p tsconfig.json`, `npm test` y `npm run test:e2e` en `backend/`, y con `npm run build` solo con permiso del usuario si hay un servidor de desarrollo abierto

## 4. Cliente y listado en el frontend

- [x] 4.1 Ampliar `request` con `PATCH` y `DELETE` y crear `src/lib/api/syllabus.ts` con los tipos, la comprobación de estructura y las nueve operaciones (D6, D7); verificar con Vitest métodos, rutas, cuerpos, 200, 201 y 204, un 404 como rechazo con su estado, mensajes del `400`, `409`, estructura incompatible del detalle (bloque o lección con campos ausentes o de otro tipo, `blocks` que no es una lista), tiempo límite, fallo de red y ausencia de reintentos
- [x] 4.2 En «Mis formaciones», retirar el texto «Sin temario» y hacer del nombre un enlace al detalle; actualizar `formations-page.test.tsx` y cualquier prueba de Playwright que lo mencione; verificar con `grep` que «Sin temario» no queda en `frontend/` salvo en aserciones de que no aparece, con Vitest que el nombre enlaza a `/formations/<id>`, que el enlace de la URL original sigue abriéndose en pestaña nueva con `rel="noopener noreferrer"`, que la tarjeta no muestra ningún indicador de temario y que el resto del contenido no cambia, y con `npm test`

## 5. Detalle e interfaz del temario

- [x] 5.1 Crear la ruta `/formations/:formationId`, el hook `useFormationDetail` y la vista del detalle con sus estados (D6, D7); verificar con Vitest nombre y temario en orden, descripción con saltos de línea y sin texto vacío, estado vacío con «Añadir bloque» una sola vez, «no encontrada» con enlace al listado, carga con rol de estado, error con reintento, estructura incompatible sin estado vacío, recarga del detalle, foco en el encabezado al navegar, y que no hay avance ni sugerencias
- [x] 5.2 Crear la validación de títulos y descripciones y el formulario en línea de alta de bloque y de lección (D8); verificar con Vitest desde el estado vacío y con temario previo, título vacío o solo espacios sin petición, 200 emojis aceptado, más de 200 rechazado, corrección del error, `400` del servidor junto al campo, cancelar sin petición, y que el bloque o la lección aparece al final tras recargar los datos
- [x] 5.3 Añadir la edición en línea de bloques y de lecciones; verificar con Vitest el título del bloque, el título y la descripción de la lección, descripción vaciada, cancelar sin cambios y el mismo orden tras guardar
- [x] 5.4 Añadir Subir y Bajar con nombre accesible, extremos deshabilitados, `aria-disabled` durante una operación y el foco descrito en D8; verificar con Vitest subir un bloque, bajar una lección, primero sin Subir, último sin Bajar, un solo elemento sin ninguno, ninguna acción para cambiar una lección de bloque, un solo clic efectivo con una operación en curso y el foco tras mover
- [x] 5.5 Añadir la eliminación con confirmación en línea de bloques (con aviso de sus lecciones) y de lecciones, y el foco posterior; verificar con Vitest confirmar, cancelar, que los demás elementos no cambian, la última lección que deja el bloque sin lecciones y el último bloque que vuelve al estado vacío
- [x] 5.6 Mostrar los errores de las operaciones y comprobar los dos niveles; verificar con Vitest fallo de alta o edición con lo escrito conservado y el detalle anterior, fallo al mover o eliminar sin cambios, 404 que avisa y recarga el detalle, la acción de volver a cargar tras un resultado incierto sin reenvío automático, y que ninguna acción permite anidar bloques ni lecciones
- [x] 5.7 Cerrar el grupo; verificar con `npm run build`, `npm run lint`, `npm run format:check` y `npm test` en `frontend/`

## 6. Extremo a extremo, verificación y documentación

- [x] 6.1 Añadir `tests/e2e/syllabus.spec.ts` contra el backend real con un temario pequeño (2 bloques y 3 lecciones), con la formación de partida creada por la API y nombres únicos; verificar con `npm run test:e2e` crear, reordenar, recargar y conservar el orden, el estado vacío, «no encontrada», una eliminación cancelada y otra confirmada, y que el listado no muestra «Sin temario» y el nombre abre el detalle
- [x] 6.2 Ejecutar en `frontend/` `npm run build`, `npm run lint`, `npm run format:check`, `npm test` y `npm run test:e2e`, y después, no a la vez, en `backend/` `npm run lint`, `npm run format:check`, `npm test` y `npm run test:e2e`; registrar los resultados y lo no comprobado (lectores de pantalla, navegadores distintos de Chromium)
- [x] 6.3 Comprobación manual del usuario con los servidores de desarrollo: crear, editar y eliminar bloques y lecciones; reordenar y conservar el orden tras recargar; cancelar borrados sin perder datos; y crear solo con teclado; registrar lo observado y lo que no se comprobó manualmente
  - Resultado (2026-12-26): el usuario completó esa comprobación y declaró que todo funcionó, sin detalle por punto y sin indicar el navegador. **No comprobó manualmente** un temario de 5 bloques y 20 lecciones ni el caso «no encontrada» (este último solo está cubierto por pruebas automáticas), ni el resto de flujos por teclado. En ese momento no declaró la historia aprobada; la aprobó después (2026-12-26, consta en KAN-2). La comprobación manual fue anterior a las correcciones de la revisión adversarial y no se ha repetido después.
- [x] 6.4 Actualizar README (§1.3, §1.4, §2.3, §2.6, §3.2 con la nota de `completed_at` diferido, y §5 con los criterios de HU-02 de KAN-2 en lugar de los de la Entrega 1), `AGENTS.md` (estado, rutas y comandos) y `docs/prd/` (cerrar las contradicciones y decisiones que esta historia resuelve); recoger el resultado y las decisiones para el registro final de IA; verificar que los comandos documentados funcionan tal como están escritos
- [x] 6.5 Contrastar la implementación con las specs de `hu-02-syllabus` y con los 11 criterios de KAN-2 mediante la trazabilidad de abajo, y entregar los resultados al usuario

## Trazabilidad de criterios de KAN-2

| Criterio | Tareas | Prueba o evidencia |
|---|---|---|
| 1. Entrada al detalle y formación inexistente | 3.1, 4.2, 5.1, 6.1 | e2e del backend, Vitest y Playwright |
| 2. Temario vacío con «Añadir bloque» | 5.1, 6.1 | Vitest y Playwright |
| 3. Añadir bloque | 3.2, 5.2, 6.1 | e2e del backend, Vitest y Playwright |
| 4. Añadir lección | 3.2, 5.2, 6.1 | e2e del backend, Vitest y Playwright |
| 5. Editar | 3.3, 5.3 | e2e del backend y Vitest |
| 6. Reordenar con Subir y Bajar | 3.4, 5.4, 6.1 | e2e del backend, Vitest y Playwright |
| 7. Eliminar un bloque | 3.5, 5.5, 6.1 | e2e del backend, Vitest y Playwright |
| 8. Eliminar una lección | 3.5, 5.5, 6.1 | e2e del backend, Vitest y Playwright |
| 9. Título obligatorio | 3.2, 3.3, 5.2 | Unitarias y e2e del backend, y Vitest |
| 10. Solo dos niveles | 5.6 | Vitest |
| 11. Listado sin texto fijo | 4.2, 6.1 | Vitest y Playwright |

## Workflow follow-up

- Archivar el cambio cuando el usuario apruebe la revisión final.
- Verificar el resultado archivado y las specs vigentes que genera.
- Commit, push y PR solo cuando el usuario los pida; cambiar el estado de KAN-2 a KAN-6 solo cuando lo pida.
