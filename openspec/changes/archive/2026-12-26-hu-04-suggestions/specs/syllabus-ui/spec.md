# Spec Delta

## MODIFIED Requirements

### Requirement: Mostrar el detalle de la formación
El detalle SHALL mostrar el nombre de la formación, su avance y su próxima lección pendiente (según `progress-ui`) y su temario: los bloques en su orden y, dentro de cada uno, sus lecciones en su orden, con su título, su descripción si existe y su estado de completado. El detalle SHALL incluir la sección de sugerencias de `suggestions-ui`, pero MUST NOT mostrar ninguna idea hasta que el usuario las pida, y MUST poder abrirse al recargar la página.

#### Scenario: Con temario
- **GIVEN** una formación con dos bloques y lecciones
- **WHEN** el usuario abre su detalle
- **THEN** ve el nombre, el avance, los bloques en orden y las lecciones de cada bloque en orden, cada una con su estado

#### Scenario: Descripción de una lección
- **WHEN** una lección tiene descripción
- **THEN** se muestra con ella, con sus saltos de línea; si no la tiene, no se muestra ningún texto vacío ni `null`

#### Scenario: Recargar
- **WHEN** el usuario recarga la página del detalle
- **THEN** vuelve a ver el mismo detalle, con el mismo avance y el mismo estado de cada lección

#### Scenario: Volver al listado
- **WHEN** el usuario está en el detalle
- **THEN** puede volver a «Mis formaciones» desde la navegación

#### Scenario: Sin sugerencias
- **WHEN** el usuario abre el detalle sin haber pedido sugerencias
- **THEN** la sección de sugerencias solo ofrece la acción de pedirlas y no muestra ninguna idea
