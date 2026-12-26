# Proposal

## Why

Con HU-02 el usuario ya organiza el temario de una formación en bloques y lecciones, pero no puede decir qué ha terminado ni dónde retomar: Nivelia no muestra avance. HU-03 (Jira KAN-7, README §1.2, §3.2 y §5; PRD RF-14 a RF-17) cierra el verbo «Retomar» del producto: marcar y desmarcar lecciones, ver el porcentaje de avance y la próxima lección pendiente. También es la base de HU-04, que solo sugiere proyectos a partir de lecciones completadas.

Los criterios vigentes son los trece de KAN-7, que sustituyen a los siete de README §5 (§5 pasa a recogerlos, como se hizo con KAN-2).

## What Changes

- **Marcar y desmarcar.** Cada lección del detalle de la formación tiene un control para marcarla como completada o devolverla a pendiente. El cambio se conserva al recargar. Desmarcar no pide confirmación.
- **Avance.** El avance de una formación es el número de lecciones completadas sobre el total, como porcentaje entero redondeado hacia abajo. Una formación sin lecciones, incluida la que solo tiene bloques vacíos, muestra «Sin temario» en lugar de un porcentaje. El porcentaje no se guarda: se calcula al consultar.
- **Próxima lección pendiente.** Es la primera lección sin completar según el orden de bloques y lecciones, aunque haya completadas después. Se muestra con su título y el de su bloque. Si todas están completadas se muestra 100 % y no hay próxima lección.
- **Dónde se ve.** En el detalle (avance, próxima lección y estado de cada lección) y en «Mis formaciones» (avance y próxima lección como texto, sin enlace propio; el enlace del nombre sigue llevando al detalle).
- **Coherencia con el temario.** El avance y la próxima lección reflejan siempre el temario actual: borrar una lección o un bloque, o reordenar, los recalcula; editar el título o la descripción de una lección no cambia su estado. Una lección nueva nace pendiente, y las que ya existen antes de la migración quedan pendientes.
- **Fallos al marcar o desmarcar.** Un error de cliente (4xx) de la API se muestra como un rechazo y el estado mostrado no cambia; el `404` recarga el detalle y avisa, como en HU-02. La pérdida de conexión, el tiempo de espera de 15 s y cualquier error `5xx` (u otra respuesta inesperada) son un **resultado incierto**: el aviso no afirma que el cambio no se guardó, ofrece recargar y no hay reintento ni recarga automáticos.
- **API.** Una operación propia para marcar y desmarcar una lección; el estado `completed` de cada lección y el avance y la próxima lección, en la consulta de una formación y en el listado. Su contrato se define en los requisitos y se incorpora a README §4 y a OpenAPI.
- **Datos.** Una columna nueva `completed_at` en `lessons` (`NULL` = pendiente), con una migración aditiva que se revisa antes de aplicarla.
- **Pruebas.** Cálculo del avance con datos conocidos (0 de N, 1 de 3, 4 de 10, todas, bloques vacíos), integración de la API contra la base de prueba, componentes de la interfaz y E2E (marcar, recargar, desmarcar, «Sin temario» y 100 %).

### Dentro y fuera de HU-03

Queda fuera de HU-03 (KAN-7):

- Sugerencias con IA (HU-04).
- Fecha de completado visible, historial y estadísticas.
- Marcar un bloque entero.
- Sincronizar el progreso con otras plataformas.
- Cambios en la edición del temario.

Estas exclusiones delimitan la historia; no fijan por sí solas qué queda fuera del MVP.

## Capabilities

### New Capabilities

- `progress`: marcar y desmarcar lecciones a través de la API, estado de completado de cada lección, cálculo del avance y de la próxima lección pendiente, y su persistencia.
- `progress-ui`: marcar y desmarcar desde el detalle, mostrar el avance y la próxima lección en el detalle y en «Mis formaciones», y tratar los rechazos y los resultados inciertos.

### Modified Capabilities

- `formation-registry`: el listado de formaciones y la consulta de una formación incluyen el avance y la próxima lección, y las lecciones de la consulta incluyen `completed`. El alta de una formación no cambia.
- `syllabus`: la lección creada y la lección editada incluyen `completed`; editar no cambia el estado.
- `syllabus-ui`: el detalle deja de prohibir el avance (sigue prohibiendo las sugerencias) y muestra el avance y la próxima lección.
- `formation-registry-ui`: la tarjeta deja de prohibir cualquier indicador del temario y muestra el avance («Sin temario» cuando no hay lecciones) y la próxima lección; el requisito de estructura incompatible del listado se trata en `progress-ui`.

## Impact

- **API:** una operación nueva y campos nuevos en las respuestas de las lecciones, del detalle y del listado; las altas y los listados existentes mantienen los campos que ya tienen. Se documenta en OpenAPI y en README §4.
- **Datos:** migración nueva con la columna `completed_at`; esta propuesta no la genera ni la aplica. No se tocan las migraciones aplicadas.
- **Código:** `backend/src/` (módulo del avance, servicios de formaciones y temario), `backend/prisma/`, `frontend/src/lib/api/`, `frontend/src/features/formations/` y `frontend/src/features/syllabus/`, y las pruebas de ambas aplicaciones.
- **Dependencias:** no se prevén nuevas; se confirmará en el diseño.
- **Documentación:** `readme.md` (§1.3, §1.4, §2.3, §2.6, §3.2, §4 y §5), `AGENTS.md`, `docs/prd/` y el registro final de IA (KAN-11).
- **Specs vigentes en conflicto:** `syllabus-ui` («MUST NOT mostrar avance») y `formation-registry-ui` («MUST NOT mostrar… ningún otro texto o indicador sobre el temario») se contradicen con HU-03 y se modifican de forma expresa en este cambio. La spec `syllabus` ya rechaza `completedAt` en las altas y ediciones: se mantiene, porque marcar es una operación propia.

## Decisiones

**Resueltas por el usuario (2026-12-26, KAN-7).**

1. «Sin temario» cuando no hay lecciones, incluidos los bloques vacíos.
2. En «Mis formaciones» la próxima lección es texto, sin enlace propio.
3. Desmarcar no pide confirmación.
4. Rechazo de la API (4xx) frente a resultado incierto (pérdida de conexión, tiempo de espera y cualquier `5xx`); el `404` se trata aparte, recargando y avisando.

**Supuestos (sin decisión del usuario).** No cambian el alcance ni los criterios de KAN-7; se pueden revisar al leer el diseño.

- El detalle muestra el porcentaje y una barra de avance, no el recuento («4 de 10»).
- La API expone `completed` (booleano) y no la fecha `completedAt`, porque la fecha no se muestra.
- El alta de una formación (`POST /formations`) no devuelve avance: una formación nueva no tiene lecciones y la interfaz vuelve a pedir el listado.
