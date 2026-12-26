# Spec Delta

## MODIFIED Requirements

### Requirement: Listar las formaciones
`GET /formations` SHALL responder `200` con un array de todas las formaciones, ordenadas por `createdAt` descendente y sin paginación. Cada elemento SHALL incluir los ocho campos de la formación, su avance (`progress`) y su próxima lección pendiente (`nextLesson`), calculados como define la capacidad `progress`, y MUST NOT incluir su temario.

#### Scenario: Sin formaciones
- **WHEN** no hay formaciones registradas
- **THEN** responde `200` con `[]`

#### Scenario: Orden
- **GIVEN** varias formaciones creadas en momentos distintos
- **WHEN** se consulta el listado
- **THEN** la más reciente aparece primero y cada elemento incluye los ocho campos de la formación, `progress` y `nextLesson`

#### Scenario: Formación sin lecciones
- **WHEN** una formación no tiene lecciones, tenga o no bloques vacíos
- **THEN** su elemento tiene `progress` con `totalLessons` y `completedLessons` iguales a 0 y `percentage` igual a `null`, y `nextLesson` igual a `null`

#### Scenario: Formación con avance
- **GIVEN** una formación con 10 lecciones y 4 completadas
- **WHEN** se consulta el listado
- **THEN** su elemento tiene `percentage` 40 y `nextLesson` es la primera lección pendiente según el orden del temario

#### Scenario: Mismo avance que el detalle
- **WHEN** se consulta el listado y después una de sus formaciones
- **THEN** `progress` y `nextLesson` son iguales en ambas respuestas

### Requirement: Consultar una formación con su temario
La API SHALL permitir consultar una formación por su identificador y responder `200` con sus ocho campos, su avance (`progress`), su próxima lección pendiente (`nextLesson`) y `blocks`: sus bloques en orden, cada uno con `id`, `title` y `lessons`, sus lecciones en orden, cada una con `id`, `title`, `description` (texto o `null`) y `completed`. Si no existe una formación con ese identificador, sea o no un identificador válido, SHALL responder `404`.

#### Scenario: Sin temario
- **WHEN** se consulta una formación sin bloques
- **THEN** responde `200` con sus ocho campos, `blocks` igual a `[]`, `progress` sin lecciones y `nextLesson` igual a `null`

#### Scenario: Con temario
- **GIVEN** una formación con bloques y lecciones añadidos en distinto orden y reordenados después
- **WHEN** se consulta
- **THEN** `blocks` y las `lessons` de cada bloque aparecen en el orden vigente

#### Scenario: Descripción nula
- **WHEN** una lección no tiene descripción
- **THEN** su `description` es `null`

#### Scenario: Estado de las lecciones
- **GIVEN** una lección completada y otra pendiente
- **WHEN** se consulta la formación
- **THEN** sus `completed` son `true` y `false`, respectivamente

#### Scenario: Avance y próxima lección
- **GIVEN** una formación con 4 lecciones y la primera completada
- **WHEN** se consulta
- **THEN** `progress` es 4 lecciones, 1 completada y `percentage` 25, y `nextLesson` es la segunda lección con el título de su bloque

#### Scenario: Formación inexistente
- **WHEN** se consulta un identificador con formato válido que no corresponde a ninguna formación
- **THEN** responde `404` con `statusCode` 404 y un `message`

#### Scenario: Identificador con formato no válido
- **WHEN** se consulta un identificador que no tiene el formato de un UUID
- **THEN** responde `404`, igual que una formación inexistente

#### Scenario: El listado no cambia
- **WHEN** se consulta el listado de formaciones
- **THEN** sigue sin incluir el temario: un elemento por formación, con su avance y su próxima lección pero sin `blocks`
