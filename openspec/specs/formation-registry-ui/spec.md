# formation-registry-ui Specification

## Purpose

Permite al usuario registrar sus formaciones y consultarlas en un solo listado desde el navegador, sobre la API de formaciones.

## Requirements

### Requirement: Mostrar «Mis formaciones»
La página inicial SHALL ser «Mis formaciones», sin inicio de sesión, y SHALL mostrar las formaciones que devuelve la API, en el mismo orden. La navegación SHALL permitir volver a ella.

#### Scenario: Listado
- **WHEN** el usuario abre la aplicación y la API devuelve formaciones
- **THEN** ve el encabezado «Mis formaciones», todas ellas en el orden recibido y la acción «Añadir formación»

#### Scenario: Pantalla pequeña
- **WHEN** la barra lateral está oculta
- **THEN** el usuario puede volver a «Mis formaciones» desde el encabezado

#### Scenario: Volver a entrar
- **WHEN** el usuario entra en «Mis formaciones» desde otra vista
- **THEN** el listado se pide de nuevo a la API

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

### Requirement: Enlazar la formación original
Una formación con URL `http` o `https`, sin distinguir mayúsculas, SHALL mostrar un enlace con `target="_blank"` y `rel="noopener noreferrer"`. Sin URL, o con otro esquema, MUST NOT mostrarse ningún enlace.

#### Scenario: Con URL
- **WHEN** la formación tiene una URL `http` o `https`
- **THEN** su enlace apunta a esa URL sin modificarla y se abre en una pestaña nueva

#### Scenario: Esquema en mayúsculas
- **WHEN** la URL es `HTTPS://example.com`
- **THEN** hay un enlace con esa misma URL

#### Scenario: Sin URL o esquema no admitido
- **WHEN** la URL es `null` o no empieza por `http://` ni `https://`, sin distinguir mayúsculas
- **THEN** no hay enlace

### Requirement: Informar del estado del listado
«Mis formaciones» SHALL distinguir los estados de carga, vacío y error, y mostrar su encabezado en todos ellos. Una respuesta cuya estructura no sea la esperada SHALL tratarse como error, nunca como un listado vacío ni parcial.

#### Scenario: Cargando
- **WHEN** la respuesta todavía no ha llegado
- **THEN** se indica que las formaciones se están cargando y no se muestra el estado vacío

#### Scenario: Sin formaciones
- **WHEN** la API devuelve una lista vacía
- **THEN** se muestra un estado vacío con la acción «Añadir formación»

#### Scenario: Error
- **WHEN** no hay conexión o la API responde con error
- **THEN** se muestra un mensaje en español y una acción para reintentar, sin detalles técnicos

#### Scenario: Datos incompatibles
- **WHEN** la respuesta no es una lista, o algún elemento no es un objeto con `id`, `name` y `type` de texto, un `type` de los siete conocidos, y `category`, `institution` y `url` de texto o `null`
- **THEN** se muestra el mismo error controlado con reintento, sin ninguna formación y sin el estado vacío

#### Scenario: Campos no usados
- **WHEN** un elemento válido incluye campos adicionales, como `createdAt`
- **THEN** se muestra con normalidad

#### Scenario: Reintento
- **WHEN** el usuario reintenta y la API responde
- **THEN** se muestra el listado

### Requirement: Limitar la espera de la API
El listado y el alta SHALL abandonar la espera de la API al cumplirse un tiempo límite, de 15 segundos salvo que se configure otro. La aplicación MUST NOT repetir por sí sola una petición de creación.

#### Scenario: Listado sin respuesta
- **WHEN** pasan 15 segundos sin que llegue el listado completo
- **THEN** se muestra el estado de error con la acción de reintentar

#### Scenario: Alta sin respuesta
- **WHEN** pasan 15 segundos sin respuesta a la creación
- **THEN** se trata como resultado incierto y no se envía otra petición

#### Scenario: Otro límite configurado
- **WHEN** se configura un límite entero positivo en milisegundos
- **THEN** se usa ese límite

#### Scenario: Límite no válido
- **WHEN** el valor configurado falta o no es un entero positivo admisible
- **THEN** se usan 15 segundos

### Requirement: Ofrecer el formulario «Añadir formación»
La acción «Añadir formación» SHALL abrir un formulario con Nombre y Tipo de formación, identificados como obligatorios, y Categoría temática, Institución o plataforma y URL como opcionales, además de una acción para guardar y otra para cancelar.

#### Scenario: Abrir
- **WHEN** el usuario pulsa «Añadir formación»
- **THEN** ve los cinco campos con sus etiquetas visibles y ningún tipo preseleccionado

#### Scenario: Selector de tipo
- **WHEN** despliega el selector
- **THEN** ofrece, además del texto de selección vacío, exactamente Curso, Programa especializado, Diplomado, Maestría, Doctorado, Ruta de autoestudio y Otro

#### Scenario: Cancelar
- **WHEN** cancela sin un envío en curso
- **THEN** vuelve a «Mis formaciones» sin enviar ninguna petición de creación

### Requirement: Validar los campos obligatorios antes de enviar
El formulario MUST NOT enviar la petición si el nombre queda vacío tras recortarlo, supera 200 caracteres o no hay tipo seleccionado, y SHALL mostrar el error junto al campo.

#### Scenario: Faltan ambos
- **WHEN** se guarda sin nombre y sin tipo
- **THEN** cada campo muestra su error, el foco pasa al primero y no se envía nada

#### Scenario: Nombre en blanco
- **WHEN** el nombre contiene solo espacios
- **THEN** se indica que el nombre es obligatorio y no se envía nada

#### Scenario: Corregir
- **WHEN** el usuario corrige los campos y vuelve a guardar
- **THEN** los errores desaparecen y se envía la petición

### Requirement: Validar los textos como la API
El formulario MUST NOT enviar un texto que la API rechazaría por longitud (200 nombre, 100 categoría, 150 institución, 2048 URL, en puntos de código tras recortar) o por contener U+0000 o un suplente suelto, y SHALL mostrar el error en su campo.

#### Scenario: Límite con emojis
- **WHEN** el nombre tiene 200 emojis de un punto de código
- **THEN** se envía completo
- **AND** con 201 se muestra el error de longitud y no se envía

#### Scenario: Entrada no recortada por el navegador
- **WHEN** un texto supera el máximo solo por espacios al principio o al final
- **THEN** se envía recortado

#### Scenario: Caracteres no almacenables
- **WHEN** un campo contiene U+0000 o un suplente suelto
- **THEN** muestra un error y no se envía

### Requirement: Validar la URL antes de enviar
Una URL no vacía MUST NOT enviarse si, recortada, no es absoluta `http` o `https` (sin distinguir mayúsculas) con host, tiene espacios o caracteres de control, o tiene usuario o contraseña. Tampoco si el analizador de URL del navegador la rechaza, salvo que su host contenga caracteres no ASCII, `%` o `xn--`: en ese caso se envía y decide la API. El error SHALL mostrarse en el campo URL.

#### Scenario: URL no válida
- **WHEN** la URL es `example.com`, `ftp://example.com`, `https:///ruta`, `https://exa mple.com` o `https://user:pass@example.com`
- **THEN** se muestra un error de formato y no se envía

#### Scenario: URL válida
- **WHEN** la URL es `HTTPS://example.com`, `http://localhost:8080/curso` o `https://example.com/?mail=a@b.com`
- **THEN** se envía el valor del campo recortado, sin otras modificaciones

#### Scenario: Siguen bloqueadas sin petición
- **WHEN** la URL es `https://example.com:99999`, `https://[::1`, `https://exa<mple.com` o `https://user:pass@a<U+0870>b.com`
- **THEN** se muestra un error de formato y no se envía nada

#### Scenario: Excepción: decide la API
- **WHEN** el navegador no analiza una URL cuyo host contiene caracteres no ASCII, `%` o `xn--`, como `https://a<U+0870>b.com` o `https://@a<U+0870>b.com`
- **THEN** se envía, aunque no se compruebe antes con el analizador, y decide la API
- **AND** si la API la rechaza con `400`, el error se muestra junto al campo URL

#### Scenario: Rechazo solo en la API
- **WHEN** el navegador acepta una URL, como `https://exa%20mple.com` en Chromium, y la API la rechaza con `400`
- **THEN** el error se muestra junto al campo URL y se conservan los datos

#### Scenario: Saltos de línea
- **WHEN** el usuario introduce en un campo un valor con saltos de línea
- **THEN** se valida y se envía el valor que conserva el campo, del que el navegador los ha eliminado

### Requirement: Guardar una formación
El formulario válido SHALL enviar `name`, `type`, `category`, `institution` y `url`, con los textos recortados y `null` en los opcionales vacíos. Tras crearse, SHALL mostrarse «Mis formaciones» con la nueva formación, sin recargar la página.

#### Scenario: Solo obligatorios
- **WHEN** se completan nombre y tipo y se guarda
- **THEN** la petición lleva `null` en los tres opcionales
- **AND** la formación aparece en «Mis formaciones»

#### Scenario: Persistencia
- **GIVEN** una formación recién creada
- **WHEN** se recarga la página
- **THEN** sigue en el listado, obtenida de la API

#### Scenario: Envío en curso
- **WHEN** la petición está pendiente
- **THEN** el botón de guardar está deshabilitado y no puede enviarse una segunda petición

### Requirement: Mostrar los errores al guardar
Si la creación falla, el formulario SHALL conservar lo escrito, volver a permitir el envío y mostrar un mensaje en español. Un `400` que nombre un campo SHALL mostrarse junto a ese campo; cualquier otro fallo, en un aviso general. MUST NOT mostrarse el texto técnico de la API.

#### Scenario: Error 400 de un campo
- **WHEN** la API responde `400` con mensajes sobre `name`, `type`, `category`, `institution` o `url`
- **THEN** cada campo afectado muestra un error en español

#### Scenario: Error 400 sin campo reconocible
- **WHEN** la API responde `400` con un mensaje que no nombra ninguno de esos campos
- **THEN** se muestra un aviso general

#### Scenario: Otros errores
- **WHEN** la API responde `413`, `415` u otro `4xx` distinto de `400`
- **THEN** se muestra un aviso general y los datos del formulario se conservan

### Requirement: Avisar de un resultado incierto
Si no puede saberse si la formación se creó (sin respuesta, tiempo límite, error `5xx` u otra respuesta inesperada), el formulario SHALL conservar los campos, volver a permitir el envío, avisar de que puede haberse guardado y ofrecer consultar «Mis formaciones» en una pestaña nueva.

#### Scenario: Sin respuesta, tiempo límite o error del servidor
- **WHEN** la creación falla sin respuesta, supera el límite o responde `500`
- **THEN** el aviso pide comprobar «Mis formaciones» antes de reintentar
- **AND** los campos conservan lo escrito y no se reenvía nada automáticamente

#### Scenario: Consultar el listado
- **WHEN** el usuario usa el enlace del aviso
- **THEN** «Mis formaciones» se abre en otra pestaña y el formulario permanece como estaba

#### Scenario: Reenvío manual
- **WHEN** el usuario vuelve a pulsar guardar
- **THEN** se envía una única petición nueva

### Requirement: Permitir salir durante un envío
Con una creación pendiente, cancelar y el enlace del encabezado SHALL seguir disponibles, y el formulario SHALL advertir de que salir no impide que se guarde. Tras salir, su respuesta MUST NOT redirigir, mover el foco ni cambiar lo que se muestra.

#### Scenario: Respuesta tardía correcta
- **WHEN** el usuario sale del formulario y después llega un `201`
- **THEN** permanece en la vista en la que está, sin cambios

#### Scenario: Fallo tardío
- **WHEN** el usuario sale, abre un formulario nuevo y falla la petición anterior
- **THEN** el formulario nuevo no cambia

### Requirement: No volver al formulario tras guardar
Tras guardar, «Mis formaciones» SHALL sustituir al formulario en el historial del navegador.

#### Scenario: Atrás
- **WHEN** el usuario guarda y pulsa «atrás»
- **THEN** no vuelve al formulario enviado

### Requirement: Mantener el foco en un lugar útil
Tras navegar dentro de la aplicación o reintentar el listado, el foco SHALL ir al encabezado de la vista; en la carga inicial no se mueve. Durante un envío SHALL ir al estado «Guardando», y al fallar, al primer campo inválido o, si no hay ninguno, al aviso.

#### Scenario: Tras guardar
- **WHEN** la formación se crea
- **THEN** el foco está en el encabezado «Mis formaciones», sin mensaje de confirmación aparte

#### Scenario: Abrir y cancelar
- **WHEN** el usuario abre el formulario o lo cancela
- **THEN** el foco está en el encabezado de la vista de destino

#### Scenario: Carga inicial
- **WHEN** se carga o recarga la página
- **THEN** la aplicación no mueve el foco

#### Scenario: Reintentar
- **WHEN** el usuario reintenta la carga del listado
- **THEN** el foco pasa al encabezado

#### Scenario: Envío fallido
- **WHEN** el envío está pendiente y después falla
- **THEN** el foco pasa del estado «Guardando» al primer campo inválido o al aviso

### Requirement: Mostrar una pantalla para rutas y fallos no previstos
La aplicación SHALL mostrar un mensaje en español con un enlace a «Mis formaciones», sin detalles técnicos, ante una ruta desconocida o un fallo al mostrar una vista.

#### Scenario: Ruta desconocida
- **WHEN** el usuario abre una dirección que no existe
- **THEN** ve el mensaje y puede volver a «Mis formaciones»

#### Scenario: Fallo de la vista
- **WHEN** una vista falla al mostrarse
- **THEN** ve el mensaje y el enlace

### Requirement: Usar el formulario solo con teclado
Todo el flujo de alta SHALL poder completarse con teclado. Cada campo SHALL tener una etiqueta visible asociada y cada error, asociarse a su campo. Los avisos y errores generales SHALL exponerse como alerta, y los estados de carga y envío, como estado.

#### Scenario: Alta con teclado
- **WHEN** el usuario abre el formulario, rellena nombre y tipo y guarda sin usar el puntero
- **THEN** la formación se crea

#### Scenario: Campo con error
- **WHEN** un campo es inválido
- **THEN** queda marcado como inválido y su mensaje forma parte de su descripción accesible

#### Scenario: Avisos y estados
- **WHEN** se muestra una carga, un envío o un error general
- **THEN** su elemento tiene el rol de estado o de alerta que corresponde
