# Tasks

Antes de empezar: el usuario ha revisado la propuesta, las specs y el diseño, y la rama es `final-project-dg`. Los grupos 1 a 3 corresponden a KAN-9, los grupos 4 y 5 a KAN-10 y el grupo 6 a KAN-11 (KAN-8 es esta planificación). Los criterios son los 13 de KAN-7.

Reglas para todas las tareas:

- No se cambia el comportamiento de HU-01 ni de HU-02, salvo lo que las specs modifican de forma expresa: el listado y la consulta de una formación añaden `progress` y `nextLesson`, las lecciones añaden `completed`, y el detalle y la tarjeta dejan de prohibir el avance. Las pruebas que lo comprueban se adaptan en la tarea que lo exige, no se borran.
- No se aplica ninguna migración sin que el usuario haya revisado su SQL, ni se acepta un *reset* de Prisma, ni se edita una migración aplicada.
- No se añaden dependencias npm sin consultarlo.
- No se crean commits, push ni PR, ni se cambia el estado de las incidencias de Jira, ni se edita `prompts.md`, salvo que el usuario lo pida.
- Las pruebas del backend y de Playwright comparten la base de prueba: se ejecutan una detrás de otra, no a la vez. No se ejecuta `npm run build` del backend con un servidor de desarrollo abierto.
- Si cambia el alcance o el contrato, se consulta antes.

## 1. Modelo y migración

- [x] 1.1 Añadir `completedAt` a `Lesson` en `backend/prisma/schema.prisma` (D1) y generar la migración con `npx prisma migrate dev --create-only --name add_lesson_completed_at`, sin aplicarla; verificar que el SQL nuevo contiene solo el `ADD COLUMN "completed_at" TIMESTAMPTZ(3)` y que `git diff` no muestra cambios en las migraciones existentes
- [x] 1.2 Presentar el SQL al usuario; verificar que lo aprueba antes de continuar
- [x] 1.3 Aplicar la migración en desarrollo y, con `DATABASE_URL=$DATABASE_URL_TEST`, en pruebas, y ejecutar `npx prisma generate`; verificar con `npx prisma migrate status` en ambas bases («Database schema is up to date!»), que una segunda `migrate dev --create-only` sale vacía (y se retira sin aplicar) y, con una consulta de solo lectura, que la columna existe, es nula y admite `NULL`
- [x] 1.4 Añadir `test/progress-integrity.e2e-spec.ts` con SQL directo (spec `progress`, «Conservar el estado de completado de forma íntegra»); verificar con `npm run test:e2e` que una lección insertada sin indicar el estado queda con `completed_at` `NULL`, que el valor se guarda y se borra, que ninguna tabla tiene una columna de porcentaje y que eliminar una lección o su bloque elimina su estado

## 2. Cálculo del avance y contrato

- [x] 2.1 Crear `backend/src/progress/progress.calculator.ts` con `summarizeProgress` (D3); verificar con pruebas unitarias en `npm test`: 0 de N, 1 de 3 (33), 2 de 3 (66), 4 de 10 (40), 199 de 200 (99), todas (100), sin bloques, solo bloques vacíos (`percentage` `null` y `nextLesson` `null`), primera pendiente con completadas después, bloque vacío antes de otro con una pendiente, todas completadas sin próxima lección y que el título del bloque acompaña a la próxima lección
- [x] 2.2 Añadir `completedAt` a `lessonSelect`, el convertidor `toLessonView` y las respuestas con `completed` (D4): alta y edición de una lección, bloques que las contienen y `LessonResponse`; verificar con `npx tsc --noEmit -p tsconfig.json` y adaptando las pruebas de HU-02 que comparan la forma exacta de una lección, más una prueba nueva de que la alta devuelve `completed` `false`, que editar conserva `true` y que ninguna respuesta incluye una fecha de completado
- [x] 2.3 Incluir `progress`, `nextLesson` y `completed` en `GET /formations/{id}` y `progress` y `nextLesson` en `GET /formations` (sin `blocks`) mediante `summarizeProgress`, con los esquemas `Progress`, `NextLesson`, `FormationListItem` y `FormationDetail` ampliado; `POST /formations` no cambia; verificar con e2e (`formations-detail`, `formations-list` y uno nuevo) sin lecciones, con bloques vacíos, 4 de 10, todas completadas, el mismo valor en el listado y en el detalle y que el alta de formación mantiene sus ocho campos

## 3. API de marcado y cierre del backend

- [x] 3.1 Crear `ProgressModule` con `PUT /lessons/{lessonId}/completion`, su *guard* y su DTO, marcar conservando la fecha original, desmarcar y 404 (D2); verificar con e2e marcar, persistencia con otra instancia de la aplicación, marcar una completada y desmarcar una pendiente (200 en ambas), 404 con identificador inexistente y con formato no UUID, y que las demás lecciones y su orden no cambian
- [x] 3.2 Validar el cuerpo y el tipo de contenido del marcado; verificar con pruebas unitarias del DTO y e2e `completed` ausente, nulo, `"true"`, `1` y `0` (400), `{}`, array, cadena, número, `null` y JSON mal formado (400), claves `completedAt`, `id`, `position`, `__proto__` y `constructor` (400), `Content-Type: text/plain` (415) y más de 102400 bytes (413), sin cambios en la lección
- [x] 3.3 Cubrir las carreras y el recálculo: eliminar la lección durante el marcado (404, no 500; mismo patrón que `syllabus-races`), borrar una lección o un bloque, subir o bajar y editar; verificar con e2e que el avance y la próxima lección se recalculan, que borrar la próxima pasa a la siguiente pendiente o a `null` y que editar no cambia el estado
- [x] 3.4 Documentar el contrato en OpenAPI, actualizar `FORMATION_SCHEMAS`, `ErrorResponse` del marcado y CORS para `PUT`, y actualizar a la vez el bloque OpenAPI y el texto de README §4; verificar con `openapi.e2e-spec.ts` (rutas y esquemas nuevos, `percentage` y `nextLesson` nulables, petición sin propiedades adicionales), un *preflight* del origen configurado para `PUT` y que otro origen no queda autorizado
- [x] 3.5 Cerrar el grupo; verificar con `npm run lint`, `npm run format:check`, `npx tsc --noEmit -p tsconfig.json`, `npm test` y `npm run test:e2e` en `backend/`

## 4. Cliente y listado en el frontend

- [x] 4.1 Ampliar `request`/`send` con `PUT`, crear `setLessonCompleted` y exigir `completed`, `progress` y `nextLesson` en `parseLesson`, `parseFormationDetail` y `parseFormation`, con el tipo del listado ampliado (D5); verificar con Vitest método, ruta y cuerpo, 200, `400`, `404` y `413` como rechazo con su estado, `500` y otros `5xx` como incierto, tiempo límite y fallo de red como incierto, sin reintentos y estructura incompatible (campo ausente, de otro tipo, `percentage` fuera de 0 a 100 o no entero, recuentos negativos) como `invalid`
- [x] 4.2 Mostrar el avance y la próxima lección en las tarjetas de «Mis formaciones»: «N %» o «Sin temario» y una línea de texto sin enlace con el título de la lección y el de su bloque; el nombre sigue enlazando al detalle y la URL original se abre en pestaña nueva; verificar con Vitest 33 %, 0 %, 100 % sin próxima lección, «Sin temario» con y sin bloques, que la línea de la próxima lección no es un enlace, que no aparece «Sin temario» en una formación con lecciones y el error con reintento si falta `progress`, y adaptando `formations-page.test.tsx` y `tests/e2e/formations.spec.ts`, que comprobaban la ausencia de cualquier indicador

## 5. Detalle: marcar y avance

- [x] 5.1 Mostrar el avance y la próxima lección en el detalle (porcentaje con barra o «Sin temario» sin barra, «Próxima lección: título · bloque») y el estado de cada lección (texto «Completada» o «Pendiente» más símbolo); verificar con Vitest 40 %, 0 %, 100 % sin próxima, «Sin temario» con bloques vacíos, próxima lección anterior a una completada, barra con `role="progressbar"` y sus valores, sin sugerencias y el error con reintento si la estructura es incompatible, adaptando las pruebas de `formation-detail-page.test.tsx` que comprobaban la ausencia de avance
- [x] 5.2 Añadir el control de marcado por lección (`button` con `aria-pressed`, texto visible «Completada» y `aria-label` `Completada: {título}`) conectado al `run` de las operaciones del temario (una a la vez, `aria-disabled`, recarga tras el éxito, foco que permanece en el control); verificar con Vitest marcar y desmarcar sin confirmación, el nombre accesible que empieza por el texto visible y contiene el título (distinto en cada lección y sin cambiar con el estado), `aria-pressed` `true` y `false`, que es un `button` nativo (Intro y Espacio por separado con un solo cambio cada uno se comprueban en el navegador real con `tests/e2e/progress.spec.ts`), un solo envío con dos pulsaciones seguidas, controles `aria-disabled` durante cualquier operación del temario, estado distinto por símbolo y por texto visible, foco tras la operación y recarga con avance y próxima lección nuevos
- [x] 5.3 Mostrar los fallos del marcado con mensajes propios (rechazo `4xx` distinto de 404, `404` con recarga, incierto para pérdida de conexión, tiempo de espera y cualquier `5xx`, con la opción de volver a cargar y sin reintento ni recarga automáticos); verificar con Vitest cada caso con el estado mostrado sin cambios, que el aviso incierto no contiene «no se guardó» ni «falló», que no hay peticiones nuevas hasta que el usuario recarga y que recargar muestra el estado de la API
- [x] 5.4 Comprobar que el avance sigue al temario: añadir, eliminar y mover lecciones y bloques recalculan el avance y la próxima lección del detalle, y volver a «Mis formaciones» pide el listado y lo muestra actualizado; verificar con Vitest esos tres casos y que las pruebas existentes de HU-02 siguen en verde con la API falsa ampliada (`syllabus-fake-api.ts`)
- [x] 5.5 Cerrar el grupo; verificar con `npm run build`, `npm run lint`, `npm run format:check` y `npm test` en `frontend/`

## 6. Extremo a extremo, verificación y documentación

- [x] 6.1 Añadir `tests/e2e/progress.spec.ts` contra el backend real con un temario pequeño creado por la API: marcar con Intro y desmarcar con Espacio en el navegador real, recargar y comprobar, 0 de N, 100 % sin próxima lección, «Sin temario», y el mismo avance en el listado y en el detalle; verificar con `npm run test:e2e` en `frontend/`
- [x] 6.2 Ejecutar en `frontend/` `npm run build`, `npm run lint`, `npm run format:check`, `npm test` y `npm run test:e2e`, y después, no a la vez, en `backend/` `npm run lint`, `npm run format:check`, `npm test` y `npm run test:e2e`; repetir `npm test` del frontend al menos tres veces para detectar pruebas intermitentes; registrar los resultados y lo no comprobado (lectores de pantalla, navegadores distintos de Chromium, conformidad de accesibilidad)
- [x] 6.3 Comprobación manual del usuario con los servidores de desarrollo: marcar y desmarcar, recargar, ver el avance y la próxima lección en el detalle y en «Mis formaciones», y «Sin temario»; registrar exactamente lo que el usuario confirme y lo que no comprobó
  - Resultado (2026-12-26): el usuario confirmó que marcar y desmarcar, la actualización de la próxima lección, la persistencia tras F5, la llegada al 100 %, la coincidencia entre el detalle y el listado, y el uso con Intro y Espacio **funcionaron**. No indicó el navegador ni detalle por punto. **No comprobó manualmente** «Sin temario» (ni los bloques vacíos), el recálculo al borrar lecciones o bloques, ni el aviso de resultado incierto (red o 5xx), que solo están cubiertos por pruebas automáticas. La comprobación se hizo sobre el código final (no hubo cambios de código después de la ejecución de pruebas del grupo 6). En ese momento no declaró la historia aprobada.
- [x] 6.4 Actualizar README (§1.3, §1.4, §2.3, §2.6, §3.2 sin «No existe todavía», §4 regenerado desde el OpenAPI real y §5 con los 13 criterios de KAN-7), `AGENTS.md` (estado y «Contrato de HU-03») y `docs/prd/` (RF-14 a RF-17 y decisiones resueltas); verificar que los comandos documentados funcionan tal como están escritos y que `grep` no deja afirmaciones de que el detalle o el listado no muestran avance
- [x] 6.5 Contrastar la implementación con las specs de `hu-03-progress` y con los 13 criterios de KAN-7 mediante una tabla de trazabilidad, y entregar los resultados al usuario; verificar que cada criterio tiene al menos una prueba o una limitación registrada

## Workflow follow-up

- Revisión adversarial del cambio (agente `adversarial-reviewer`) a petición del usuario.
- Registrar la aprobación del usuario en KAN-7 y mover KAN-8 a KAN-11 y KAN-7 a «Completado», solo si el usuario lo pide.
- Sincronizar las specs y archivar el cambio (`/openspec-archive-change hu-03-progress`) solo cuando el usuario lo pida.
- Commit con `/commit` solo cuando el usuario lo autorice.
