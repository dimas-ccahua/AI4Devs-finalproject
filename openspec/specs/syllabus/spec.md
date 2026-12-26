# syllabus Specification

## Purpose

Permite organizar a través de la API el temario de una formación en bloques y lecciones de dos niveles, con su orden, entradas validadas y datos persistidos entre sesiones.

## Requirements

### Requirement: Añadir un bloque
El sistema SHALL añadir un bloque a una formación existente, con un `title`, y SHALL responder `201` con el bloque creado (`id`, `title` y `lessons` vacía). El bloque MUST quedar al final de los bloques de la formación, con o sin temario previo.

#### Scenario: Primer bloque
- **WHEN** se añade un bloque a una formación sin temario
- **THEN** responde `201` y la formación consultada tiene ese único bloque, con `lessons` vacía

#### Scenario: Al final del orden
- **GIVEN** una formación con dos bloques
- **WHEN** se añade un tercero
- **THEN** la formación consultada lista los bloques en el orden primero, segundo y tercero

#### Scenario: Persistencia
- **WHEN** se añade un bloque y después se reinicia el backend
- **THEN** el bloque sigue en la formación, en el mismo lugar

#### Scenario: Formación inexistente
- **WHEN** se añade un bloque a una formación que no existe
- **THEN** responde `404` y no se crea nada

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

### Requirement: Validar los títulos
El `title` de un bloque o de una lección SHALL ser un texto obligatorio. El sistema MUST recortar sus espacios iniciales y finales y rechazar con `400` un valor ausente, `null`, que no sea texto, vacío tras el recorte o de más de 200 caracteres.

#### Scenario: Recorte
- **WHEN** se envía `"  Módulo 1  "`
- **THEN** se guarda `"Módulo 1"`

#### Scenario: Vacío o solo espacios
- **WHEN** se envía `""` o `"   "`
- **THEN** responde `400` y no se crea ni se modifica nada

#### Scenario: Ausente, nulo o de otro tipo
- **WHEN** falta `title`, es `null` o es un número, un booleano, un array o un objeto
- **THEN** responde `400` y no se crea ni se modifica nada

#### Scenario: Límite de longitud
- **WHEN** se envía un título de 200 caracteres y otro de 201
- **THEN** el primero se acepta y el segundo responde `400`

#### Scenario: Caracteres fuera del plano básico
- **WHEN** se envía un título de 200 emojis
- **THEN** se acepta, porque la longitud se mide en caracteres Unicode y no en unidades de almacenamiento

### Requirement: Validar la descripción de una lección
La `description` de una lección SHALL ser opcional. El sistema MUST recortar sus espacios iniciales y finales, guardar `null` si queda vacía o se envía `null`, y rechazar con `400` un valor que no sea texto ni `null`.

#### Scenario: Omitida, nula o vacía
- **WHEN** la descripción se omite, es `null`, `""` o `"   "`
- **THEN** la lección se guarda con `description` igual a `null`

#### Scenario: Varias líneas
- **WHEN** la descripción contiene saltos de línea intermedios
- **THEN** se guarda con ellos

#### Scenario: Tipo incorrecto
- **WHEN** la descripción es un número, un booleano, un array o un objeto
- **THEN** responde `400` y no se crea ni se modifica nada

### Requirement: Rechazar caracteres no almacenables en el temario
El sistema MUST rechazar con `400` un `title` o una `description` que contenga el carácter U+0000 o un suplente suelto, y SHALL admitir el resto de Unicode válido.

#### Scenario: Carácter nulo
- **WHEN** un título o una descripción contiene U+0000
- **THEN** responde `400` y no se crea ni se modifica nada

#### Scenario: Suplente suelto
- **WHEN** un título o una descripción contiene un suplente suelto
- **THEN** responde `400` y no se crea ni se modifica nada

#### Scenario: Unicode válido
- **WHEN** un título contiene tildes, emojis o caracteres de otros alfabetos
- **THEN** se acepta y se devuelve igual

### Requirement: Admitir solo JSON y campos conocidos en el temario
Las operaciones que reciben un cuerpo SHALL admitir solo `application/json` (otro `Content-Type`, `415`), SHALL rechazar con `400` un JSON mal formado, un cuerpo que no sea un objeto o un campo no previsto (también `id`, `position`, `completedAt`, `__proto__` o `constructor`), y SHALL rechazar con `413` un cuerpo de más de 102400 bytes.

#### Scenario: Tipo de contenido no admitido
- **WHEN** se envía un cuerpo con `Content-Type: text/plain`
- **THEN** responde `415` y no cambia nada

#### Scenario: Campo no previsto
- **WHEN** el cuerpo válido incluye además `id`, `position`, `completedAt` o `__proto__`
- **THEN** responde `400` y no cambia nada

#### Scenario: Cuerpo no válido
- **WHEN** el cuerpo está ausente, es JSON mal formado, un array, una cadena, un número o `null`
- **THEN** responde `400` y no cambia nada

#### Scenario: Cuerpo demasiado grande
- **WHEN** el cuerpo supera 102400 bytes
- **THEN** responde `413` y no cambia nada

### Requirement: Editar un bloque
El sistema SHALL permitir cambiar el `title` de un bloque existente y responder `200` con el bloque actualizado. Editar un bloque MUST NOT cambiar su posición ni sus lecciones.

#### Scenario: Cambiar el título
- **WHEN** se cambia el título de un bloque
- **THEN** responde `200` con el título nuevo y la formación consultada lo muestra en el mismo lugar

#### Scenario: Título no válido
- **WHEN** el nuevo título no cumple las reglas de validación
- **THEN** responde `400` y el bloque conserva su título

#### Scenario: Bloque inexistente
- **WHEN** se edita un bloque que no existe
- **THEN** responde `404`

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

### Requirement: Reordenar bloques y lecciones
El sistema SHALL permitir subir o bajar un bloque una posición entre los de su formación, y una lección una posición entre las de su bloque, intercambiándola con su vecina. El nuevo orden MUST persistir. Subir el primer elemento o bajar el último SHALL responder `409` sin cambiar nada. Una lección MUST NOT cambiar de bloque.

#### Scenario: Subir un bloque
- **GIVEN** bloques A, B y C
- **WHEN** se sube C
- **THEN** la formación consultada lista A, C y B

#### Scenario: Bajar una lección
- **GIVEN** un bloque con las lecciones 1, 2 y 3
- **WHEN** se baja la 1
- **THEN** ese bloque lista 2, 1 y 3 y los demás bloques no cambian

#### Scenario: Persistencia del orden
- **WHEN** se reordena y después se reinicia el backend
- **THEN** el orden se conserva

#### Scenario: En el extremo
- **WHEN** se sube el primer elemento o se baja el último
- **THEN** responde `409` y el orden no cambia

#### Scenario: Elemento inexistente
- **WHEN** se reordena un bloque o una lección que no existe
- **THEN** responde `404`

### Requirement: Eliminar un bloque
El sistema SHALL eliminar un bloque y todas sus lecciones, y responder `204`. Los demás bloques MUST conservar su orden relativo.

#### Scenario: Con lecciones
- **GIVEN** un bloque con tres lecciones
- **WHEN** se elimina
- **THEN** responde `204` y ni el bloque ni sus lecciones aparecen en la formación consultada

#### Scenario: Orden de los demás
- **GIVEN** bloques A, B y C
- **WHEN** se elimina B
- **THEN** la formación lista A y C, en ese orden

#### Scenario: Otras formaciones
- **WHEN** se elimina un bloque
- **THEN** los bloques de otras formaciones no cambian

#### Scenario: Bloque inexistente
- **WHEN** se elimina un bloque que no existe
- **THEN** responde `404`

### Requirement: Eliminar una lección
El sistema SHALL eliminar solo la lección indicada y responder `204`. El resto de lecciones de su bloque y los demás bloques MUST conservar su contenido y su orden relativo.

#### Scenario: Una lección
- **GIVEN** un bloque con las lecciones 1, 2 y 3
- **WHEN** se elimina la 2
- **THEN** responde `204` y el bloque lista la 1 y la 3, en ese orden

#### Scenario: El bloque permanece
- **WHEN** se elimina la única lección de un bloque
- **THEN** el bloque sigue existiendo con `lessons` vacía

#### Scenario: Lección inexistente
- **WHEN** se elimina una lección que no existe
- **THEN** responde `404`

### Requirement: Formato de los errores del temario
Los errores de las operaciones del temario SHALL seguir `ErrorResponse`, con `statusCode`, `message` y `error` opcional. Una respuesta `500` MUST NOT exponer detalles internos.

#### Scenario: Error de validación
- **WHEN** una operación incumple una regla de entrada
- **THEN** responde `400` con `statusCode` 400 y `message` con los motivos

#### Scenario: No encontrado o en conflicto
- **WHEN** una operación se dirige a un elemento inexistente o intenta mover un elemento más allá de un extremo
- **THEN** responde `404` o `409`, respectivamente, con su `statusCode` y un `message`

#### Scenario: Error inesperado
- **WHEN** falla el acceso a la base de datos
- **THEN** responde `500` con `message` igual a `"Internal server error"`

### Requirement: Integridad de los datos del temario
La base de datos MUST impedir un bloque sin formación o una lección sin bloque, un `title` vacío o solo con espacios, un texto que supere su longitud máxima y dos elementos con la misma posición bajo el mismo padre. Al eliminar una formación o un bloque, SHALL eliminar también lo que depende de él.

#### Scenario: Escritura directa no válida
- **WHEN** se intenta insertar, sin pasar por la API, un bloque sin formación existente o una lección sin bloque existente
- **THEN** la base de datos rechaza la escritura

#### Scenario: Título en blanco
- **WHEN** se escribe directamente un título vacío o formado solo por caracteres que la API recorta
- **THEN** la base de datos rechaza la escritura

#### Scenario: Posición duplicada
- **WHEN** se intenta guardar dos bloques de una formación, o dos lecciones de un bloque, con la misma posición
- **THEN** la base de datos rechaza la escritura

#### Scenario: Eliminación en cascada
- **WHEN** se elimina directamente en la base de datos una formación o un bloque con elementos dependientes
- **THEN** sus bloques y lecciones, o sus lecciones, también desaparecen

### Requirement: Permitir el temario desde el frontend
La API SHALL autorizar mediante CORS que el origen configurado del frontend invoque todas las operaciones del temario, y MUST NOT autorizar otros orígenes.

#### Scenario: Preflight del origen configurado
- **WHEN** el origen configurado envía un preflight para cualquier operación del temario
- **THEN** la respuesta autoriza ese origen, el método y las cabeceras necesarias

#### Scenario: Otro origen
- **WHEN** la petición procede de un origen distinto
- **THEN** la respuesta no autoriza ese origen

### Requirement: Publicar el contrato del temario en OpenAPI
El documento OpenAPI del backend SHALL describir todas las operaciones del temario, sus respuestas `200`, `201`, `204`, `400`, `404`, `409`, `413`, `415` y `500` según correspondan, y sus esquemas de entrada y salida, con los mismos campos obligatorios, límites y valores nulables que esta capacidad.

#### Scenario: Consultar el documento
- **WHEN** se solicita el documento OpenAPI al backend en ejecución
- **THEN** contiene las operaciones y los esquemas del temario con sus límites y rechazo de propiedades adicionales
