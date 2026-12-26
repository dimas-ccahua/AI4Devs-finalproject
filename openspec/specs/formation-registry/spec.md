# formation-registry Specification

## Purpose

Permite registrar y consultar a través de la API las formaciones que sigue el usuario, con entradas validadas y datos persistidos entre sesiones.

## Requirements

### Requirement: Registrar una formación
El sistema SHALL crear una formación con `POST /formations` a partir de un objeto JSON, enviado como `application/json`, con `name` y `type` obligatorios y `category`, `institution` y `url` opcionales, y SHALL responder `201` con `id`, `name`, `type`, `category`, `institution`, `url`, `createdAt` y `updatedAt`. El servidor MUST asignar `id` (UUID), `createdAt` y `updatedAt` (fecha y hora ISO 8601).

#### Scenario: Solo campos obligatorios
- **WHEN** se envía `{"name": "AI4Devs", "type": "SPECIALIZED_PROGRAM"}`
- **THEN** responde `201` con esos valores, `id`, `createdAt` y `updatedAt` asignados, y `category`, `institution` y `url` en `null`

#### Scenario: Todos los campos
- **WHEN** se envían `name`, `type`, `category`, `institution` y `url` válidos
- **THEN** responde `201` con todos los valores guardados

#### Scenario: Persistencia
- **GIVEN** una formación creada
- **WHEN** el backend se reinicia y se consulta `GET /formations`
- **THEN** la formación sigue en el listado con los mismos valores

### Requirement: Validar el nombre
El sistema SHALL recortar los espacios iniciales y finales de `name` y MUST rechazar con `400` un `name` ausente, `null`, que no sea string, vacío tras recortar o de más de 200 caracteres tras recortar. `name` MUST NOT convertirse a `null`.

#### Scenario: Recorte
- **WHEN** `name` es `"  AI4Devs  "`
- **THEN** responde `201` con `name` igual a `"AI4Devs"`

#### Scenario: Vacío o solo espacios
- **WHEN** `name` es `""` o `"   "`
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Ausente o null
- **WHEN** se omite `name` o se envía `null`
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Límite de longitud
- **WHEN** `name` tiene 200 caracteres tras recortar, aunque lleve espacios alrededor
- **THEN** responde `201`
- **AND** con 201 caracteres tras recortar responde `400`

### Requirement: Validar el tipo
El sistema MUST aceptar en `type` exactamente uno de `COURSE`, `SPECIALIZED_PROGRAM`, `DIPLOMA`, `MASTERS`, `DOCTORATE`, `SELF_STUDY_PATH` u `OTHER`, y SHALL rechazar con `400` cualquier otro valor o su ausencia.

#### Scenario: Valores permitidos
- **WHEN** se crea una formación con cada uno de los siete valores
- **THEN** cada petición responde `201` con ese `type`

#### Scenario: Valor no permitido o ausente
- **WHEN** `type` se omite o es `null`, `""`, `"course"`, `" COURSE "`, `"BOOTCAMP"` o un valor que no es string
- **THEN** responde `400` y no se crea ninguna formación

### Requirement: Normalizar los campos opcionales
El sistema SHALL aceptar `category`, `institution` y `url` omitidos o `null`, recortar los que sean string y guardar y devolver `null` cuando estén omitidos, sean `null` o queden vacíos tras recortar.

#### Scenario: Omitidos, null o vacíos
- **WHEN** `category`, `institution` o `url` se omiten o son `null`, `""` o `"   "`
- **THEN** responde `201` con ese campo en `null`

#### Scenario: Recorte
- **WHEN** `category` es `"  IA  "`
- **THEN** responde `201` con `category` igual a `"IA"`

### Requirement: Limitar la longitud de categoría e institución
El sistema MUST rechazar con `400` una `category` de más de 100 caracteres o una `institution` de más de 150, medidos tras recortar.

#### Scenario: En el límite
- **WHEN** `category` tiene 100 caracteres e `institution` 150 tras recortar
- **THEN** responde `201`

#### Scenario: Por encima del límite
- **WHEN** `category` tiene 101 caracteres o `institution` 151 tras recortar
- **THEN** responde `400` y no se crea ninguna formación

### Requirement: Validar la URL
El sistema MUST rechazar con `400` una `url` no vacía que, tras recortar, no sea una URL absoluta que empiece por `http://` o `https://` (sin distinguir mayúsculas), tenga host, no lleve usuario ni contraseña, no contenga espacios ni caracteres de control y mida 2048 caracteres o menos. La URL aceptada SHALL guardarse tal como se envió, solo recortada.

#### Scenario: URL válidas
- **WHEN** `url` es `"https://example.com/a?b=1#c"`, `"http://localhost:8080/curso"`, `"HTTPS://example.com"`, `"HtTp://example.com"` o `"  https://example.com  "`
- **THEN** responde `201` con la URL recortada y sin otras modificaciones

#### Scenario: URL no válidas
- **WHEN** `url` es `"example.com"`, `"/ruta"`, `"//example.com"`, `"ftp://example.com"`, `"javascript:alert(1)"`, `"http:example.com"`, `"https://"`, `"https:///ruta"`, `"https:////ruta"`, `"https://\ruta"` (una barra invertida) o `"https://exa mple.com"`
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: URL con credenciales
- **WHEN** `url` es `"https://user:pass@example.com"`, `"https://user@example.com"` o `"https://:pass@example.com"`
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Arroba sin credenciales
- **WHEN** `url` es `"https://example.com/@usuario"` o `"https://example.com/?mail=a@b.com"`
- **THEN** responde `201` con la URL sin modificar

#### Scenario: Límite de longitud
- **WHEN** una URL válida mide 2048 caracteres
- **THEN** responde `201`
- **AND** con 2049 caracteres responde `400`

### Requirement: Medir la longitud en caracteres Unicode
Las longitudes máximas y la longitud mínima SHALL contarse en puntos de código Unicode sobre el valor recortado, igual que las cuenta la base de datos.

#### Scenario: Caracteres fuera del plano básico
- **WHEN** `name` está formado por 200 emojis de un solo punto de código
- **THEN** responde `201`

#### Scenario: Selectores de variación
- **WHEN** `name` supera los 200 puntos de código al contar selectores de variación
- **THEN** responde `400`, no `500`

### Requirement: No convertir tipos de entrada
El sistema MUST rechazar con `400` un número, booleano, objeto o array en `name`, `category`, `institution` o `url`, sin convertirlo a texto ni recortarlo.

#### Scenario: Tipo incorrecto
- **WHEN** cualquiera de esos campos es `123`, `true`, `{}` o `["a"]`
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Valores muy anidados
- **WHEN** el cuerpo es un array, o un campo contiene un objeto o un array, con cualquier profundidad que quepa en el límite del cuerpo
- **THEN** responde `400`, no `500`, y no se crea ninguna formación

### Requirement: Rechazar caracteres no almacenables
El sistema MUST rechazar con `400` un campo de texto que contenga el carácter nulo (U+0000) o un carácter suplente suelto.

#### Scenario: Carácter nulo
- **WHEN** `name`, `category`, `institution` o `url` contiene U+0000
- **THEN** responde `400`, no `500`, y no se crea ninguna formación

#### Scenario: Suplente suelto
- **WHEN** `name`, `category`, `institution` o `url` contiene un carácter suplente sin su pareja (U+D800 a U+DFFF), por ejemplo la secuencia de escape JSON de U+D800
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Unicode válido
- **WHEN** un campo de texto contiene caracteres válidos fuera de ASCII, incluidas parejas de suplentes como un emoji
- **THEN** se guarda y se devuelve sin alteraciones

### Requirement: Admitir solo contenido JSON
`POST /formations` MUST responder `415`, sin crear nada, cuando falte `Content-Type` o su tipo de medio no sea `application/json`. Parámetros como `charset=utf-8` SHALL admitirse. La regla MUST NOT aplicarse a `GET /formations` ni al preflight `OPTIONS`. Los errores de lectura del cuerpo (requisito «Limitar el tamaño del cuerpo») preceden a esta comprobación en los tipos que el servidor lee.

#### Scenario: Tipo no admitido
- **WHEN** la petición llega como `application/x-www-form-urlencoded`, `text/plain`, `application/ld+json` o sin `Content-Type`
- **THEN** responde `415` y no se crea ninguna formación

#### Scenario: Formulario desde otro origen
- **WHEN** un origen no configurado envía un formulario con campos válidos
- **THEN** responde `415` y no se crea ninguna formación

#### Scenario: Codificación no admitida
- **WHEN** `Content-Type` declara un `charset` que el servidor no admite
- **THEN** responde `415`

#### Scenario: Tipo con parámetros
- **WHEN** `Content-Type` es `application/json; charset=utf-8` y el cuerpo es válido
- **THEN** responde `201`

#### Scenario: Consulta y preflight
- **WHEN** se envía `GET /formations` o un preflight `OPTIONS` del origen configurado, sin `Content-Type`
- **THEN** ninguno responde `415`: el listado responde `200` y el preflight autoriza la petición

### Requirement: Limitar el tamaño del cuerpo
El servidor MUST responder `413`, sin crear nada, cuando un cuerpo `application/json` o `application/x-www-form-urlencoded` supere 102400 bytes (100 KiB) una vez descomprimido, o cuando un formulario `urlencoded` supere 1000 parámetros. Un formulario con más de 32 niveles de anidamiento SHALL responder `400`. Estas respuestas preceden al `415`. Los demás tipos de contenido no se leen y responden `415` sea cual sea su tamaño.

#### Scenario: En el límite
- **WHEN** un cuerpo JSON mide 102400 bytes
- **THEN** no responde `413`: se valida como cualquier otro

#### Scenario: Por encima del límite
- **WHEN** un cuerpo JSON, válido o mal formado, o un formulario `urlencoded` supera 102400 bytes
- **THEN** responde `413` con `ErrorResponse` y no se crea ninguna formación

#### Scenario: Formulario demasiado anidado
- **WHEN** un formulario `urlencoded` supera los 32 niveles de anidamiento
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Otro tipo de contenido
- **WHEN** un cuerpo `text/plain` supera 102400 bytes
- **THEN** responde `415`

### Requirement: Rechazar cuerpos y campos no permitidos
En una petición `application/json`, el sistema MUST rechazar con `400` un cuerpo que no sea un objeto JSON o que incluya campos distintos de `name`, `type`, `category`, `institution` y `url`.

#### Scenario: Campos adicionales
- **WHEN** el cuerpo válido incluye además `id`, `createdAt`, `updatedAt` u otro campo
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Claves especiales
- **WHEN** el cuerpo válido incluye además `constructor`, `__proto__`, `prototype`, `toString`, `valueOf` o `hasOwnProperty`
- **THEN** responde `400` y no se crea ninguna formación

#### Scenario: Cuerpo no válido
- **WHEN** con `Content-Type: application/json`, el cuerpo está ausente, es JSON mal formado o es un array, una cadena, un número o `null`
- **THEN** responde `400` y no se crea ninguna formación

### Requirement: Formato de los errores
Las respuestas de error SHALL seguir `ErrorResponse`: `statusCode` entero, `message` string o lista de strings y `error` opcional. Una respuesta `500` MUST NOT exponer detalles internos.

#### Scenario: Error de validación
- **WHEN** una petición de creación incumple una o varias reglas
- **THEN** responde `400` con `statusCode` 400, `message` con los motivos y `error` igual a `"Bad Request"`

#### Scenario: Tipo de contenido no admitido
- **WHEN** una creación se rechaza por su `Content-Type`
- **THEN** responde con `statusCode` 415 y un `message`

#### Scenario: Error inesperado
- **WHEN** falla el acceso a la base de datos
- **THEN** responde `500` con `statusCode` 500 y `message` igual a `"Internal server error"`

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

### Requirement: Integridad de los datos almacenados
La base de datos MUST impedir una formación sin `name` o sin `type`, con un `name` vacío o solo con espacios o con un `type` fuera de los valores permitidos, y MUST NOT almacenar un texto que supere su longitud máxima. En escrituras directas, un exceso formado solo por espacios finales (U+0020) SHALL truncarse sin error; cualquier otro exceso SHALL rechazarse.

#### Scenario: Escritura directa no válida
- **WHEN** se intenta insertar en la base de datos, sin pasar por la API, un registro sin `name` o sin `type`, o con un `type` no permitido
- **THEN** la base de datos rechaza la escritura

#### Scenario: Exceso de longitud
- **WHEN** se escribe directamente un texto cuyo exceso sobre el máximo incluye algún carácter distinto de un espacio final, como una letra, un tabulador, un espacio no separable o contenido desplazado por espacios iniciales
- **THEN** la base de datos rechaza la escritura

#### Scenario: Exceso formado solo por espacios finales
- **WHEN** se escribe directamente en `name`, `category`, `institution` o `url` un texto cuyo exceso sobre el máximo son solo espacios finales
- **THEN** la base de datos lo guarda truncado a la longitud máxima, siempre que cumpla las demás restricciones

#### Scenario: Nombre en blanco
- **WHEN** se escribe directamente un `name` vacío o formado solo por caracteres que la API recorta (espacios, tabuladores, saltos de línea o espacios Unicode)
- **THEN** la base de datos rechaza la escritura

#### Scenario: Registro mínimo
- **WHEN** se guarda una formación solo con `name` y `type`
- **THEN** `category`, `institution` y `url` quedan en `NULL`

### Requirement: Permitir el origen del frontend
La API SHALL autorizar mediante CORS las solicitudes del navegador desde el origen configurado del frontend y MUST NOT autorizar otros orígenes.

#### Scenario: Preflight del origen configurado
- **WHEN** el origen configurado envía un preflight para `POST /formations` con `Content-Type`
- **THEN** la respuesta autoriza ese origen, el método y la cabecera

#### Scenario: Otro origen
- **WHEN** la petición procede de un origen distinto
- **THEN** la respuesta no autoriza ese origen

### Requirement: Publicar el contrato OpenAPI
El backend SHALL publicar un documento OpenAPI que describa ambos endpoints, sus respuestas `201`, `200`, `400`, `413`, `415` y `500` según corresponda, y los esquemas `FormationType`, `CreateFormationRequest`, `Formation` y `ErrorResponse` de README §4.

#### Scenario: Consultar el documento
- **WHEN** se solicita el documento OpenAPI al backend en ejecución
- **THEN** contiene ambos endpoints y esos esquemas, con los mismos campos obligatorios, límites, valores nulables y rechazo de propiedades adicionales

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
