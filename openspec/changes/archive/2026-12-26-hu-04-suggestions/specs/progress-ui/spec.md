# Spec Delta

## MODIFIED Requirements

### Requirement: Mostrar el avance y la próxima lección en el detalle
El detalle SHALL mostrar el avance de la formación: el porcentaje entero con el símbolo «%» y una barra de avance, o «Sin temario» en su lugar si no hay lecciones. Si hay lecciones pendientes SHALL mostrar la próxima lección con su título y el título de su bloque; si no las hay, MUST NOT mostrarla.

#### Scenario: Con avance
- **GIVEN** una formación con 10 lecciones y 4 completadas
- **WHEN** el usuario abre el detalle
- **THEN** ve «40 %» y la próxima lección con el título de su bloque

#### Scenario: Próxima lección anterior a otras completadas
- **GIVEN** la segunda lección pendiente y la tercera completada
- **WHEN** el usuario abre el detalle
- **THEN** la próxima lección es la segunda

#### Scenario: Sin lecciones
- **WHEN** la formación no tiene lecciones, tenga o no bloques vacíos
- **THEN** ve «Sin temario» en lugar de un porcentaje y no ve próxima lección

#### Scenario: Todas completadas
- **WHEN** todas las lecciones están completadas
- **THEN** ve «100 %» y no ve ninguna próxima lección

#### Scenario: Sin completadas
- **GIVEN** una formación con lecciones y ninguna completada
- **WHEN** el usuario abre el detalle
- **THEN** ve «0 %» y la primera lección como próxima

#### Scenario: Sin sugerencias
- **WHEN** el usuario abre el detalle sin haber pedido sugerencias
- **THEN** el avance no incluye ninguna idea de proyecto y las sugerencias solo aparecen en su propia sección (`suggestions-ui`)
