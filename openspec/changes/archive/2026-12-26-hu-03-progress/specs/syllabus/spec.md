# Spec Delta

## MODIFIED Requirements

### Requirement: Añadir una lección
El sistema SHALL añadir una lección a un bloque existente, con un `title` y una `description` opcional, y SHALL responder `201` con la lección creada (`id`, `title`, `description` y `completed`, este último `false`). La lección MUST quedar al final de las lecciones de ese bloque.

#### Scenario: Solo título
- **WHEN** se añade una lección solo con `title`
- **THEN** responde `201` y su `description` es `null`

#### Scenario: Con descripción
- **WHEN** se añade una lección con `title` y `description`
- **THEN** responde `201` con ambos valores

#### Scenario: Nace pendiente
- **WHEN** se añade una lección
- **THEN** responde `201` con `completed` igual a `false`

#### Scenario: Al final de su bloque
- **GIVEN** un bloque con dos lecciones y otro bloque con una
- **WHEN** se añade una lección al primero
- **THEN** queda tercera en ese bloque y el otro bloque no cambia

#### Scenario: Bloque inexistente
- **WHEN** se añade una lección a un bloque que no existe
- **THEN** responde `404` y no se crea nada

### Requirement: Editar una lección
El sistema SHALL permitir cambiar el `title` y la `description` de una lección existente y responder `200` con la lección actualizada (`id`, `title`, `description` y `completed`). Un campo omitido MUST conservar su valor, y la edición MUST NOT cambiar su posición, su bloque ni su estado de completado.

#### Scenario: Cambiar el título y la descripción
- **WHEN** se envían un título y una descripción nuevos
- **THEN** responde `200` con ambos y la formación consultada los muestra en el mismo lugar

#### Scenario: Campo omitido
- **WHEN** solo se envía el título
- **THEN** la descripción conserva su valor

#### Scenario: Borrar la descripción
- **WHEN** se envía `description` vacía o `null`
- **THEN** la lección queda con `description` igual a `null`

#### Scenario: Conserva el estado de completado
- **GIVEN** una lección completada
- **WHEN** se edita su título o su descripción
- **THEN** responde `200` con `completed` igual a `true` y la lección sigue completada

#### Scenario: Título no válido
- **WHEN** el nuevo título no cumple las reglas de validación
- **THEN** responde `400` y la lección no cambia

#### Scenario: Lección inexistente
- **WHEN** se edita una lección que no existe
- **THEN** responde `404`
