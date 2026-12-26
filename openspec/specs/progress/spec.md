# progress Specification

## Purpose

Permite marcar y desmarcar lecciones como completadas a través de la API y calcula, a partir de ellas y del orden del temario, el avance de cada formación y su próxima lección pendiente, conservando el estado entre sesiones.

## Requirements

### Requirement: Marcar una lección como completada
El sistema SHALL permitir marcar una lección existente como completada con `PUT /lessons/{lessonId}/completion` y un cuerpo `{ "completed": true }`, y SHALL responder `200` con la lección (`id`, `title`, `description` y `completed`). El estado MUST conservarse tras reiniciar la aplicación. Repetir la operación sobre una lección ya completada MUST responder `200` y dejarla completada.

#### Scenario: Marcar una lección pendiente
- **GIVEN** una lección pendiente
- **WHEN** se envía `{ "completed": true }`
- **THEN** responde `200` con `completed` igual a `true` y la formación consultada muestra esa lección completada

#### Scenario: Persistencia
- **WHEN** se marca una lección y se consulta la formación con otra instancia de la aplicación
- **THEN** la lección sigue completada

#### Scenario: Marcar una lección ya completada
- **GIVEN** una lección completada
- **WHEN** se vuelve a enviar `{ "completed": true }`
- **THEN** responde `200` y la lección sigue completada

#### Scenario: Otras lecciones
- **WHEN** se marca una lección
- **THEN** las demás lecciones, su orden y su bloque no cambian

### Requirement: Desmarcar una lección completada
El sistema SHALL permitir devolver una lección a pendiente con `{ "completed": false }` y SHALL responder `200` con la lección. Desmarcar una lección ya pendiente MUST responder `200` y dejarla pendiente.

#### Scenario: Desmarcar una lección completada
- **GIVEN** una lección completada
- **WHEN** se envía `{ "completed": false }`
- **THEN** responde `200` con `completed` igual a `false` y la formación consultada la muestra pendiente, también con otra instancia de la aplicación

#### Scenario: Desmarcar una lección pendiente
- **WHEN** se envía `{ "completed": false }` a una lección pendiente
- **THEN** responde `200` y la lección sigue pendiente

### Requirement: Validar el cuerpo del marcado
El cuerpo SHALL ser un objeto con una única clave `completed`, obligatoria y booleana, sin convertir otros tipos. El sistema SHALL rechazar con `400`, sin cambiar nada, un cuerpo ausente o mal formado, `completed` ausente, nulo o no booleano, y cualquier clave no prevista.

#### Scenario: Valor no booleano
- **WHEN** se envía `{ "completed": "true" }`, `{ "completed": 1 }` o `{ "completed": null }`
- **THEN** responde `400` y la lección no cambia

#### Scenario: Campo ausente o cuerpo no válido
- **WHEN** el cuerpo está ausente, es `{}`, un JSON mal formado, un array, una cadena, un número o `null`
- **THEN** responde `400` y la lección no cambia

#### Scenario: Campo no previsto
- **WHEN** el cuerpo incluye además `completedAt`, `id`, `position`, `__proto__` o `constructor`
- **THEN** responde `400` y la lección no cambia

### Requirement: Admitir solo JSON de tamaño limitado en el marcado
La operación de marcado SHALL admitir solo `application/json`, respondiendo `415` a cualquier otro `Content-Type`, y SHALL responder `413` a un cuerpo de más de 102400 bytes. Una petición rechazada MUST NOT cambiar nada.

#### Scenario: Tipo de contenido no admitido
- **WHEN** se envía un cuerpo con `Content-Type: text/plain`
- **THEN** responde `415` y la lección no cambia

#### Scenario: Cuerpo demasiado grande
- **WHEN** el cuerpo supera 102400 bytes
- **THEN** responde `413` y la lección no cambia

### Requirement: Rechazar el marcado de una lección inexistente
Si no existe una lección con el identificador indicado, sea o no un identificador con formato UUID, el sistema SHALL responder `404` sin cambiar nada. Si otra petición elimina la lección mientras se marca, la respuesta MUST ser `404` y no un `500`.

#### Scenario: Lección inexistente
- **WHEN** se marca una lección con un identificador de formato válido que no existe
- **THEN** responde `404` con `statusCode` 404 y un `message`

#### Scenario: Identificador con formato no válido
- **WHEN** se usa un identificador que no tiene el formato de un UUID
- **THEN** responde `404`, igual que una lección inexistente

#### Scenario: Lección eliminada durante el marcado
- **WHEN** la lección se elimina justo antes de que se aplique el marcado
- **THEN** responde `404` y no queda ningún dato huérfano

### Requirement: Exponer el estado de cada lección
Toda respuesta que devuelva una lección SHALL incluir `completed`, booleano. Una lección nueva MUST nacer pendiente (`completed` igual a `false`), y las lecciones que existían antes de incorporar el estado de completado MUST quedar pendientes. La API MUST NOT exponer la fecha de completado ni cambiar el estado mediante las operaciones de alta o edición de una lección.

#### Scenario: Lección nueva
- **WHEN** se añade una lección
- **THEN** responde `201` con `completed` igual a `false`

#### Scenario: Lecciones existentes
- **GIVEN** lecciones creadas antes de incorporar el estado de completado
- **WHEN** se consulta la formación tras aplicar la migración
- **THEN** todas aparecen con `completed` igual a `false`

#### Scenario: Sin fecha en la respuesta
- **WHEN** se consulta una formación con lecciones completadas
- **THEN** ninguna lección incluye `completedAt` ni otra fecha de completado

### Requirement: Calcular el avance de una formación
El avance SHALL ser un objeto `progress` con `totalLessons`, `completedLessons` y `percentage`. `percentage` SHALL ser el entero que resulta de redondear hacia abajo `completedLessons × 100 / totalLessons`, y `null` si la formación no tiene lecciones (aunque tenga bloques). Cada petición MUST calcularlo al responder, sin guardarlo.

#### Scenario: Cuatro de diez
- **GIVEN** una formación con 10 lecciones y 4 completadas
- **WHEN** se consulta
- **THEN** `progress` es `totalLessons` 10, `completedLessons` 4 y `percentage` 40

#### Scenario: Redondeo hacia abajo
- **WHEN** una formación tiene 3 lecciones y 1 completada, y después 2 completadas
- **THEN** `percentage` es 33 y después 66

#### Scenario: Casi completa
- **GIVEN** una formación con 200 lecciones y 199 completadas
- **WHEN** se consulta
- **THEN** `percentage` es 99, no 100

#### Scenario: Todas completadas
- **WHEN** todas las lecciones de una formación están completadas
- **THEN** `percentage` es 100

#### Scenario: Ninguna completada
- **GIVEN** una formación con lecciones y ninguna completada
- **WHEN** se consulta
- **THEN** `percentage` es 0, no `null`

#### Scenario: Sin lecciones
- **WHEN** una formación no tiene bloques, o solo tiene bloques sin lecciones
- **THEN** `totalLessons` y `completedLessons` son 0 y `percentage` es `null`

### Requirement: Identificar la próxima lección pendiente
La próxima lección SHALL ser la primera lección sin completar según el orden de los bloques y, dentro de cada bloque, de sus lecciones, aunque haya completadas después. La API SHALL devolverla como `nextLesson` con `id`, `title`, `blockId` y `blockTitle`, o `null` si no hay ninguna pendiente o la formación no tiene lecciones.

#### Scenario: Primera pendiente
- **GIVEN** un temario con lecciones 1, 2 y 3 en un bloque y 4 en otro, con la 1 y la 3 completadas
- **WHEN** se consulta
- **THEN** `nextLesson` es la lección 2, con el título de su bloque

#### Scenario: Pendiente en un bloque posterior
- **GIVEN** todas las lecciones del primer bloque completadas y una pendiente en el segundo
- **WHEN** se consulta
- **THEN** `nextLesson` es la primera pendiente del segundo bloque

#### Scenario: Bloques sin lecciones
- **GIVEN** un bloque vacío antes de otro con una lección pendiente
- **WHEN** se consulta
- **THEN** `nextLesson` es la lección del segundo bloque

#### Scenario: Todas completadas
- **WHEN** todas las lecciones están completadas
- **THEN** `nextLesson` es `null`

#### Scenario: Sin lecciones
- **WHEN** la formación no tiene lecciones
- **THEN** `nextLesson` es `null`

### Requirement: Recalcular el avance tras cambiar el temario
El avance y la próxima lección SHALL reflejar siempre el temario vigente. Eliminar una lección o un bloque, o subir o bajar un bloque o una lección, MUST recalcularlos en la siguiente consulta. Editar el título o la descripción de una lección MUST NOT cambiar su estado de completado.

#### Scenario: Eliminar una lección completada
- **GIVEN** una formación con 4 lecciones y 2 completadas
- **WHEN** se elimina una de las completadas
- **THEN** `progress` es 3 lecciones, 1 completada y `percentage` 33

#### Scenario: Eliminar un bloque con lecciones
- **WHEN** se elimina un bloque cuyas lecciones estaban en parte completadas
- **THEN** el total, las completadas y la próxima lección dejan de contar esas lecciones

#### Scenario: Eliminar la próxima lección
- **WHEN** se elimina la próxima lección pendiente
- **THEN** `nextLesson` pasa a ser la siguiente pendiente, o `null` si no queda ninguna

#### Scenario: Reordenar
- **WHEN** se sube una lección pendiente por encima de la próxima lección, o se sube su bloque
- **THEN** `nextLesson` es esa lección

#### Scenario: Editar no cambia el estado
- **GIVEN** una lección completada
- **WHEN** se edita su título o su descripción
- **THEN** sigue completada y el avance no cambia

### Requirement: Conservar el estado de completado de forma íntegra
La base de datos SHALL guardar el estado de cada lección en una columna `completed_at` con fecha y hora, con `NULL` para una lección pendiente. Una lección completada SHALL tener fecha. El porcentaje de avance MUST NOT guardarse en ninguna columna. Eliminar una lección o su bloque MUST eliminar también su estado.

#### Scenario: Estado por defecto
- **WHEN** se inserta una lección sin indicar el estado de completado
- **THEN** queda pendiente (`completed_at` es `NULL`)

#### Scenario: Marcar y desmarcar
- **WHEN** se marca una lección y después se desmarca
- **THEN** `completed_at` tiene una fecha y después vuelve a `NULL`

#### Scenario: Sin porcentaje almacenado
- **WHEN** se revisa el esquema de las tablas
- **THEN** ninguna columna guarda el avance de una formación

### Requirement: Formato de los errores del marcado
Los errores de la operación de marcado SHALL seguir `ErrorResponse`, con `statusCode`, `message` y `error` opcional. Una respuesta `500` MUST NOT exponer detalles internos.

#### Scenario: Error de validación
- **WHEN** el cuerpo incumple una regla de entrada
- **THEN** responde `400` con `statusCode` 400 y `message` con los motivos

#### Scenario: No encontrada
- **WHEN** la lección no existe
- **THEN** responde `404` con `statusCode` 404 y un `message`

#### Scenario: Error inesperado
- **WHEN** falla el acceso a la base de datos
- **THEN** responde `500` con `message` igual a `"Internal server error"`

### Requirement: Permitir el marcado desde el frontend
La API SHALL autorizar mediante CORS que el origen configurado del frontend invoque la operación de marcado con `PUT` y `Content-Type`, y MUST NOT autorizar otros orígenes.

#### Scenario: Preflight del origen configurado
- **WHEN** el origen configurado envía un preflight para `PUT /lessons/{lessonId}/completion`
- **THEN** la respuesta autoriza ese origen, el método y la cabecera `Content-Type`

#### Scenario: Otro origen
- **WHEN** la petición procede de un origen distinto
- **THEN** la respuesta no autoriza ese origen

### Requirement: Publicar el contrato del avance en OpenAPI
El documento OpenAPI SHALL describir la operación de marcado con sus respuestas `200`, `400`, `404`, `413`, `415` y `500`, su esquema de entrada con rechazo de propiedades adicionales, y los esquemas de `completed`, `progress` y `nextLesson` con sus campos obligatorios y valores nulables.

#### Scenario: Consultar el documento
- **WHEN** se solicita el documento OpenAPI al backend en ejecución
- **THEN** contiene la operación y esos esquemas, con `percentage` y `nextLesson` nulables y la petición de marcado sin propiedades adicionales
