# Spec Delta

## MODIFIED Requirements

### Requirement: Mostrar los datos de cada formación
Cada formación SHALL mostrar su nombre, la etiqueta en español de su tipo, y su institución o plataforma y su categoría cuando existan, y su avance y su próxima lección pendiente según `progress-ui`. El nombre SHALL ser un enlace al detalle de la formación. La tarjeta MUST NOT mostrar un texto sobre el temario distinto de ese avance, ni ninguna acción de sugerencias.

#### Scenario: Todos los datos
- **WHEN** una formación tiene institución y categoría
- **THEN** se muestran junto con el nombre, el tipo y el avance

#### Scenario: Solo obligatorios
- **WHEN** los opcionales son `null`
- **THEN** se muestran el nombre, el tipo y el avance, sin etiquetas vacías y sin el texto `null`

#### Scenario: Etiquetas de tipo
- **WHEN** el tipo es `COURSE`, `SPECIALIZED_PROGRAM`, `DIPLOMA`, `MASTERS`, `DOCTORATE`, `SELF_STUDY_PATH` u `OTHER`
- **THEN** se muestra respectivamente Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio u Otro

#### Scenario: Avance en la tarjeta
- **WHEN** una formación tiene lecciones
- **THEN** su tarjeta muestra su porcentaje de avance y, si hay una pendiente, su próxima lección

#### Scenario: Sin lecciones
- **WHEN** una formación no tiene lecciones, tenga o no bloques vacíos
- **THEN** su tarjeta muestra «Sin temario» como estado de su avance y ningún otro texto sobre el temario

#### Scenario: Sin «Sin temario»
- **WHEN** una formación tiene al menos una lección
- **THEN** su tarjeta no contiene «Sin temario» ni otro texto sobre el temario aparte de su avance y su próxima lección

#### Scenario: Enlace al detalle
- **WHEN** el usuario pulsa el nombre de una formación
- **THEN** se abre el detalle de esa formación, en la misma pestaña

#### Scenario: Enlaces independientes
- **WHEN** una formación tiene URL `http` o `https`
- **THEN** el nombre enlaza al detalle y el enlace de la URL sigue abriendo la formación original en una pestaña nueva
