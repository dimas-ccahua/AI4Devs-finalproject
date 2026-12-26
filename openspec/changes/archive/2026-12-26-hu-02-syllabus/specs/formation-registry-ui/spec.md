# Spec Delta

## MODIFIED Requirements

### Requirement: Mostrar los datos de cada formación
Cada formación SHALL mostrar su nombre, la etiqueta en español de su tipo, y su institución o plataforma y su categoría cuando existan. El nombre SHALL ser un enlace al detalle de la formación. La tarjeta MUST NOT mostrar el texto «Sin temario» ni ningún otro texto o indicador sobre el temario en su lugar.

#### Scenario: Todos los datos
- **WHEN** una formación tiene institución y categoría
- **THEN** se muestran junto con el nombre y el tipo, sin texto sobre el temario

#### Scenario: Solo obligatorios
- **WHEN** los opcionales son `null`
- **THEN** se muestran el nombre y el tipo, sin etiquetas vacías, sin el texto `null` y sin texto sobre el temario

#### Scenario: Etiquetas de tipo
- **WHEN** el tipo es `COURSE`, `SPECIALIZED_PROGRAM`, `DIPLOMA`, `MASTERS`, `DOCTORATE`, `SELF_STUDY_PATH` u `OTHER`
- **THEN** se muestra respectivamente Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio u Otro

#### Scenario: Sin «Sin temario»
- **WHEN** se muestra cualquier formación, tenga o no bloques
- **THEN** su tarjeta no contiene «Sin temario» ni otro indicador del temario

#### Scenario: Enlace al detalle
- **WHEN** el usuario pulsa el nombre de una formación
- **THEN** se abre el detalle de esa formación, en la misma pestaña

#### Scenario: Enlaces independientes
- **WHEN** una formación tiene URL `http` o `https`
- **THEN** el nombre enlaza al detalle y el enlace de la URL sigue abriendo la formación original en una pestaña nueva
