# syllabus-ui Specification

## Purpose

Permite al usuario ver el detalle de una formación y organizar su temario de bloques y lecciones desde el navegador: añadir, editar, reordenar y eliminar, con confirmación y con los cambios conservados al recargar.

## Requirements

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

### Requirement: Mostrar el estado vacío del temario
Si la formación no tiene bloques, el detalle SHALL mostrar su nombre y un estado vacío con la acción «Añadir bloque».

#### Scenario: Sin bloques
- **WHEN** el usuario abre el detalle de una formación sin bloques
- **THEN** ve el nombre y el estado vacío con la acción «Añadir bloque»

#### Scenario: Se elimina el último bloque
- **WHEN** el usuario elimina el último bloque
- **THEN** el detalle muestra el estado vacío

### Requirement: Informar de una formación inexistente
Si la formación no existe, la aplicación SHALL mostrar un mensaje en español de «no encontrada» con un enlace para volver a «Mis formaciones», sin detalles técnicos.

#### Scenario: Identificador desconocido
- **WHEN** el usuario abre el detalle de una formación que no existe
- **THEN** ve el mensaje y el enlace, y no el estado vacío del temario

#### Scenario: Volver
- **WHEN** el usuario usa el enlace
- **THEN** llega a «Mis formaciones»

### Requirement: Informar del estado del detalle
El detalle SHALL distinguir los estados de carga y error. Una respuesta cuya estructura no sea la esperada SHALL tratarse como error, nunca como un temario vacío ni parcial.

#### Scenario: Cargando
- **WHEN** la respuesta todavía no ha llegado
- **THEN** se indica que el detalle se está cargando y no se muestra el estado vacío

#### Scenario: Error
- **WHEN** no hay conexión o la API responde con error distinto de «no encontrada»
- **THEN** se muestra un mensaje en español y una acción para reintentar, sin detalles técnicos

#### Scenario: Datos incompatibles
- **WHEN** la respuesta no tiene la estructura de una formación con bloques y lecciones
- **THEN** se muestra el mismo error con reintento, sin temario y sin el estado vacío

### Requirement: Añadir un bloque
El usuario SHALL poder añadir un bloque con un título libre, con o sin temario previo. El bloque MUST aparecer al final de los bloques y seguir ahí al recargar.

#### Scenario: Desde el estado vacío
- **WHEN** el usuario pulsa «Añadir bloque», escribe «Módulo 1» y guarda
- **THEN** el detalle muestra ese bloque, sin lecciones

#### Scenario: Con temario previo
- **GIVEN** una formación con dos bloques
- **WHEN** el usuario añade otro
- **THEN** aparece el último

#### Scenario: Persistencia
- **WHEN** el usuario añade un bloque y recarga
- **THEN** el bloque sigue en su lugar

#### Scenario: Cancelar
- **WHEN** el usuario abre la acción de añadir y la cancela
- **THEN** no se crea ningún bloque

### Requirement: Añadir una lección
El usuario SHALL poder añadir a un bloque una lección con título y descripción opcional. La lección MUST aparecer al final de ese bloque y seguir ahí al recargar.

#### Scenario: Solo título
- **WHEN** el usuario añade una lección con título y sin descripción
- **THEN** aparece al final de su bloque, sin texto de descripción

#### Scenario: Con descripción
- **WHEN** el usuario añade una lección con título y descripción
- **THEN** aparece al final de su bloque con ambos

#### Scenario: Persistencia
- **WHEN** el usuario añade una lección y recarga
- **THEN** la lección sigue en su bloque, en su lugar

### Requirement: Editar bloques y lecciones
El usuario SHALL poder editar el título de un bloque y el título y la descripción de una lección. Un cambio guardado MUST verse al recargar y no alterar el orden.

#### Scenario: Editar un bloque
- **WHEN** el usuario cambia el título de un bloque y guarda
- **THEN** el detalle muestra el título nuevo en el mismo lugar, y tras recargar sigue igual

#### Scenario: Editar una lección
- **WHEN** el usuario cambia el título y la descripción de una lección y guarda
- **THEN** el detalle muestra ambos en el mismo lugar, y tras recargar sigue igual

#### Scenario: Borrar la descripción
- **WHEN** el usuario vacía la descripción de una lección y guarda
- **THEN** la lección se muestra sin descripción

#### Scenario: Cancelar
- **WHEN** el usuario abre la edición y la cancela
- **THEN** el título y la descripción no cambian

### Requirement: Validar los títulos antes de guardar
El detalle SHALL impedir guardar un bloque o una lección con el título vacío, solo con espacios o de más de 200 caracteres, sin enviar la petición, e indicar en español qué campo falla. Un `400` de la API que nombre el título SHALL mostrarse junto al campo.

#### Scenario: Título vacío
- **WHEN** el usuario intenta guardar con el título vacío o solo con espacios
- **THEN** no se envía ninguna petición y se indica que el título es obligatorio

#### Scenario: Límite con emojis
- **WHEN** el usuario escribe un título de 200 emojis
- **THEN** se acepta, porque la longitud se cuenta en caracteres Unicode

#### Scenario: Demasiado largo
- **WHEN** el título supera los 200 caracteres
- **THEN** no se envía ninguna petición y se indica el máximo

#### Scenario: Corregir
- **WHEN** el usuario corrige el título tras un error
- **THEN** el error desaparece y puede guardar

#### Scenario: Rechazo solo en la API
- **WHEN** la API responde `400` por el título
- **THEN** el error se muestra junto al campo y lo escrito se conserva

### Requirement: Reordenar con Subir y Bajar
Cada bloque, y cada lección dentro de su bloque, SHALL ofrecer las acciones Subir y Bajar. Subir MUST NOT estar disponible en el primer elemento, ni Bajar en el último. El nuevo orden MUST verse de inmediato y al recargar. MUST NOT existir una acción para mover una lección a otro bloque.

#### Scenario: Subir un bloque
- **GIVEN** bloques A, B y C
- **WHEN** el usuario sube C
- **THEN** el detalle muestra A, C y B, y tras recargar sigue igual

#### Scenario: Bajar una lección
- **GIVEN** un bloque con las lecciones 1, 2 y 3
- **WHEN** el usuario baja la 1
- **THEN** el bloque muestra 2, 1 y 3, y los demás bloques no cambian

#### Scenario: Extremos
- **WHEN** un elemento es el primero, o el último, de su lista
- **THEN** su acción Subir, o Bajar, no está disponible

#### Scenario: Un solo elemento
- **WHEN** un bloque tiene una sola lección
- **THEN** no están disponibles ni Subir ni Bajar para ella

#### Scenario: Sin cambiar de bloque
- **WHEN** el usuario reordena lecciones
- **THEN** ninguna lección cambia de bloque

### Requirement: Eliminar un bloque con confirmación
Antes de eliminar un bloque, la aplicación SHALL pedir confirmación e indicar que se eliminarán también sus lecciones. Solo al confirmar MUST eliminarse el bloque con todas sus lecciones.

#### Scenario: Confirmar
- **GIVEN** un bloque con lecciones
- **WHEN** el usuario pide eliminarlo y confirma
- **THEN** el bloque y sus lecciones desaparecen, y tras recargar no están

#### Scenario: Cancelar
- **WHEN** el usuario pide eliminarlo y cancela
- **THEN** no cambia nada

#### Scenario: Otros bloques
- **WHEN** se elimina un bloque
- **THEN** los demás bloques conservan su contenido y su orden

### Requirement: Eliminar una lección con confirmación
Antes de eliminar una lección, la aplicación SHALL pedir confirmación. Solo al confirmar MUST eliminarse esa lección, y el resto del bloque y del temario MUST quedar igual.

#### Scenario: Confirmar
- **GIVEN** un bloque con las lecciones 1, 2 y 3
- **WHEN** el usuario pide eliminar la 2 y confirma
- **THEN** el bloque muestra la 1 y la 3, y tras recargar sigue igual

#### Scenario: Cancelar
- **WHEN** el usuario pide eliminar una lección y cancela
- **THEN** no cambia nada

#### Scenario: La última lección
- **WHEN** el usuario elimina la única lección de un bloque
- **THEN** el bloque permanece, sin lecciones

### Requirement: Mantener dos niveles
El temario SHALL tener solo dos niveles. La interfaz MUST NOT ofrecer anidar bloques ni lecciones, y los subtítulos internos de una lección SHALL escribirse en su descripción.

#### Scenario: Sin anidación
- **WHEN** el usuario revisa las acciones de un bloque y de una lección
- **THEN** no hay ninguna para crear un bloque dentro de otro, ni una lección dentro de otra lección

#### Scenario: Subtítulos
- **WHEN** el usuario escribe varias líneas en la descripción de una lección
- **THEN** se muestran como parte de esa lección

### Requirement: Mostrar los errores al modificar el temario
Si una operación del temario falla, la aplicación SHALL mostrar un mensaje en español, conservar lo escrito y permitir reintentar. MUST NOT mostrar el texto técnico de la API ni dar por hecho el cambio.

#### Scenario: Error al guardar
- **WHEN** falla el alta o la edición de un bloque o una lección
- **THEN** se muestra un aviso, el formulario conserva lo escrito y el detalle sigue mostrando lo anterior

#### Scenario: Error al reordenar o eliminar
- **WHEN** falla un reordenamiento o una eliminación confirmada
- **THEN** se muestra un aviso y el orden y el contenido mostrados no cambian

#### Scenario: El elemento ya no existe
- **WHEN** una operación responde que el bloque o la lección ya no existe
- **THEN** se muestra un aviso y el detalle se vuelve a cargar
