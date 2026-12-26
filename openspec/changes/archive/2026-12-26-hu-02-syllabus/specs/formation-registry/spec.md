# Spec Delta

## ADDED Requirements

### Requirement: Consultar una formación con su temario
La API SHALL permitir consultar una formación por su identificador y responder `200` con sus ocho campos y `blocks`: sus bloques en orden, cada uno con `id`, `title` y `lessons`, sus lecciones en orden, cada una con `id`, `title` y `description` (texto o `null`). Si no existe una formación con ese identificador, sea o no un identificador válido, SHALL responder `404`.

#### Scenario: Sin temario
- **WHEN** se consulta una formación sin bloques
- **THEN** responde `200` con sus ocho campos y `blocks` igual a `[]`

#### Scenario: Con temario
- **GIVEN** una formación con bloques y lecciones añadidos en distinto orden y reordenados después
- **WHEN** se consulta
- **THEN** `blocks` y las `lessons` de cada bloque aparecen en el orden vigente

#### Scenario: Descripción nula
- **WHEN** una lección no tiene descripción
- **THEN** su `description` es `null`

#### Scenario: Formación inexistente
- **WHEN** se consulta un identificador con formato válido que no corresponde a ninguna formación
- **THEN** responde `404` con `statusCode` 404 y un `message`

#### Scenario: Identificador con formato no válido
- **WHEN** se consulta un identificador que no tiene el formato de un UUID
- **THEN** responde `404`, igual que una formación inexistente

#### Scenario: El listado no cambia
- **WHEN** se consulta el listado de formaciones
- **THEN** responde como antes: un elemento por formación, sin su temario
