# suggestions Specification

## Purpose

Genera, a partir de las lecciones completadas de una formación, de una a tres ideas de proyecto de práctica con una IA local, y garantiza que cada idea cita lecciones reales de esa formación, que nada se guarda y que un fallo de la IA no afecta al resto de la aplicación.

## Requirements

### Requirement: Pedir sugerencias de una formación
El sistema SHALL permitir pedir sugerencias de una formación existente con `POST /formations/{formationId}/suggestions`, sin cuerpo o con `{}`, y SHALL responder `200` con `{ "suggestions": [...] }`, de 1 a 3 ideas generadas solo a partir de lecciones completadas de esa formación.

#### Scenario: Con lecciones completadas
- **GIVEN** una formación con al menos una lección completada y una IA que responde con ideas válidas
- **WHEN** se piden sugerencias
- **THEN** responde `200` con entre 1 y 3 ideas, cada una con `title`, `description`, `expectedOutcome` y al menos una lección con `id`, `title` y `blockTitle`

### Requirement: Contenido de cada idea
Cada idea SHALL tener `title`, `description` (descripción breve), `expectedOutcome` (el resultado esperado: qué existiría al terminar) y `lessons`, con al menos una lección. Cada lección citada SHALL llevar `id`, `title` y `blockTitle` reales, existir en esa formación y estar completada. Una misma lección MAY respaldar varias ideas.

#### Scenario: Campos de una idea
- **WHEN** responde `200`
- **THEN** cada idea tiene `title`, `description`, `expectedOutcome` y al menos una lección con `id`, `title` y `blockTitle`

#### Scenario: Una lección respalda varias ideas
- **GIVEN** una respuesta de la IA en la que la misma lección respalda dos ideas distintas
- **WHEN** se piden sugerencias
- **THEN** responde `200` y ambas ideas citan esa lección

#### Scenario: Lecciones reales y completadas
- **WHEN** responde `200`
- **THEN** cada lección citada existe en esa formación y está completada

### Requirement: Aceptar solo una petición vacía
La operación SHALL aceptar la petición sin cuerpo o con el objeto `{}`. Cualquier clave en el cuerpo (incluidas `__proto__` y `constructor`) MUST responder `400`; un cuerpo que no es JSON MUST responder `400`, un `Content-Type` distinto de `application/json` con cuerpo `415` y un cuerpo de más de 102400 bytes `413`. Ninguna de esas respuestas MUST llamar a la IA ni contar para el límite.

#### Scenario: Cuerpo vacío o `{}`
- **WHEN** se pide sin cuerpo y, aparte, con `{}`
- **THEN** ambas peticiones se tratan igual

#### Scenario: Clave no prevista
- **WHEN** el cuerpo trae una clave como `prompt` o `formationId`
- **THEN** responde `400`, no llama a la IA y no cuenta para el límite

#### Scenario: Cuerpo o tipo inválidos
- **WHEN** el cuerpo es JSON mal formado, supera 102400 bytes o el `Content-Type` no es JSON
- **THEN** responde `400`, `413` o `415` respectivamente, sin llamar a la IA

### Requirement: Rechazar una formación inexistente
Un identificador sin formación, o con formato no UUID, SHALL responder `404`. La respuesta MUST NOT llamar a la IA ni contar para el límite. Si otra petición borra la formación mientras se prepara la petición, SHALL responder `404` y no `500`.

#### Scenario: Identificador inexistente
- **WHEN** se piden sugerencias de una formación que no existe
- **THEN** responde `404`, sin llamar a la IA

#### Scenario: Formato no UUID
- **WHEN** el identificador no tiene formato UUID
- **THEN** responde `404`, sin llamar a la IA

### Requirement: No llamar a la IA sin lecciones completadas
Si la formación no tiene ninguna lección completada, tenga o no bloques y lecciones, el sistema SHALL responder `422` con un mensaje que lo explique y `reason` igual a `NO_COMPLETED_LESSONS`, sin llamar a la IA y sin contar para el límite.

#### Scenario: Sin temario
- **GIVEN** una formación sin bloques
- **WHEN** se piden sugerencias
- **THEN** responde `422` y la IA no recibe ninguna petición

#### Scenario: Lecciones pero ninguna completada
- **GIVEN** una formación con lecciones pendientes
- **WHEN** se piden sugerencias
- **THEN** responde `422` y la IA no recibe ninguna petición

### Requirement: Rechazar un contenido demasiado grande sin recortarlo
El contenido que se enviaría a la IA (los datos de la formación y de las lecciones completadas, sin el *prompt* del sistema ni el esquema) SHALL medirse en caracteres Unicode y no superar un máximo configurable, de **12 000** por defecto. Si lo supera, SHALL responder `422` con el motivo y `reason` `CONTENT_TOO_LARGE`, sin llamar a la IA ni contar para el límite, y MUST NOT recortarlo.

#### Scenario: Contenido que supera el máximo
- **GIVEN** lecciones completadas cuyo contenido supera el máximo configurado
- **WHEN** se piden sugerencias
- **THEN** responde `422` con `reason` `CONTENT_TOO_LARGE`, la IA no recibe ninguna petición y no cuenta para el límite

#### Scenario: Contenido justo en el máximo
- **GIVEN** un contenido exactamente igual al máximo
- **WHEN** se piden sugerencias
- **THEN** se atiende con normalidad

#### Scenario: Sin recorte
- **GIVEN** un contenido que cabe
- **WHEN** se piden sugerencias
- **THEN** la IA recibe todas las lecciones completadas, íntegras

#### Scenario: Máximo configurable
- **WHEN** se configura otro máximo
- **THEN** se aplica ese valor; un valor ausente o inválido usa 12 000

### Requirement: Enviar a la IA solo los datos acordados
La petición a la IA SHALL contener, de cada lección completada, su título, su descripción (si la tiene) y el título de su bloque, y, de la formación, su nombre, su tipo y su categoría (si la tiene). MUST NOT contener la institución, la URL, lecciones pendientes, fechas ni identificadores reales de la formación, los bloques o las lecciones. La petición SHALL dirigirse solo a la dirección configurada de la IA local.

#### Scenario: Contenido exacto
- **GIVEN** una formación con lecciones completadas y pendientes, institución y URL
- **WHEN** se piden sugerencias
- **THEN** la petición a la IA contiene las lecciones completadas con título, descripción y título de su bloque, y el nombre, tipo y categoría de la formación, y nada más

#### Scenario: Datos excluidos
- **WHEN** se piden sugerencias
- **THEN** la petición a la IA no contiene lecciones pendientes, institución, URL, fechas ni identificadores reales

#### Scenario: Sin descripción ni categoría
- **GIVEN** una lección completada sin descripción y una formación sin categoría
- **WHEN** se piden sugerencias
- **THEN** la petición no incluye texto vacío ni `null` en su lugar

### Requirement: Citar lecciones con referencias temporales
Cada petición SHALL asignar a las lecciones enviadas referencias opacas y temporales (por ejemplo `L1`, `L2`), sin relación con sus identificadores reales, y SHALL traducir con ellas las citas de la IA a lecciones reales. Las referencias MUST existir solo durante la petición: MUST NOT guardarse, reutilizarse en otra petición ni aparecer en la respuesta.

#### Scenario: Traducción
- **GIVEN** una IA que cita `L1` y `L3`
- **WHEN** se piden sugerencias
- **THEN** la respuesta cita las lecciones reales que correspondían a esas referencias en esa petición, con su título y el de su bloque

#### Scenario: Referencias distintas entre peticiones
- **WHEN** se hacen dos peticiones seguidas de la misma formación
- **THEN** cada una resuelve sus referencias por su cuenta y ninguna respuesta incluye una referencia temporal

### Requirement: Pedir a la IA una sola idea breve y no aceptar respuestas cortadas
El sistema SHALL pedir a la IA **una sola idea breve**, con título, descripción, resultado esperado y de 1 a 3 citas, para acotar el tiempo de generación; el contrato de la operación y su validación siguen admitiendo de 1 a 3 ideas. El sistema MUST rechazar como un fallo (`502`) toda respuesta que la IA marque como cortada (`done` falso o `done_reason` igual a `length`), aunque contenga un JSON, y MUST NOT mostrarla.

#### Scenario: Qué se pide
- **WHEN** se piden sugerencias
- **THEN** la petición a la IA indica una sola idea breve y su esquema limita a una idea y a tres citas

#### Scenario: El contrato admite de 1 a 3
- **GIVEN** una IA que responde con tres ideas válidas
- **WHEN** se piden sugerencias
- **THEN** responde `200` con las tres ideas

#### Scenario: Respuesta cortada
- **GIVEN** una IA que responde con `done_reason` `length` o `done` falso y un JSON que parece completo
- **WHEN** se piden sugerencias
- **THEN** responde `502` y ninguna idea

### Requirement: Validar la respuesta de la IA y descartarla entera si es inválida
La respuesta de la IA SHALL considerarse válida solo si tiene la estructura esperada, trae de 1 a 3 ideas, cada idea tiene todos sus campos y al menos una cita, y todas las referencias citadas existen, corresponden a lecciones enviadas y no se repiten dentro de la misma idea. Una respuesta inválida MUST descartarse **entera**: el sistema SHALL responder como en un fallo de la IA (`502`) y MUST NOT devolver ideas parciales. Repetir una lección en ideas distintas MUST ser válido.

#### Scenario: Estructura inválida
- **WHEN** la IA responde algo que no es el objeto esperado
- **THEN** responde `502` y ninguna idea

#### Scenario: Cantidad fuera de rango
- **WHEN** la IA responde cero ideas o más de tres
- **THEN** responde `502` y ninguna idea

#### Scenario: Falta un campo
- **WHEN** una idea no tiene `title`, `description`, `expectedOutcome` o `lessons`, o alguno está vacío
- **THEN** responde `502` y ninguna idea

#### Scenario: Idea sin citas
- **WHEN** una idea cita cero lecciones
- **THEN** responde `502` y ninguna idea

#### Scenario: Una idea inválida entre ideas válidas
- **GIVEN** tres ideas, dos válidas y una que cita una referencia inexistente
- **WHEN** se piden sugerencias
- **THEN** responde `502` y no devuelve ni siquiera las dos ideas válidas

#### Scenario: Referencia de una lección no enviada
- **WHEN** una idea cita una referencia que no corresponde a ninguna lección enviada
- **THEN** responde `502` y ninguna idea

#### Scenario: Referencia repetida dentro de una idea
- **WHEN** una idea cita dos veces la misma lección
- **THEN** responde `502` y ninguna idea

### Requirement: Tratar un fallo de la IA como un error sin efectos
Un error del proveedor, la pérdida de la conexión una vez aceptada la generación y el agotamiento del tiempo de espera de la IA SHALL responder `502` con un mensaje genérico, sin detalles internos (ni la dirección, el modelo, la traza ni el texto devuelto por la IA). Un fallo MUST NOT cambiar formaciones, temario ni progreso, y el sistema MUST NOT reintentar por su cuenta: cada petición del usuario envía una sola petición a la IA.

#### Scenario: Tiempo de espera agotado
- **GIVEN** una IA que no responde dentro del tiempo de espera
- **WHEN** se piden sugerencias
- **THEN** responde `502` con un mensaje genérico y los datos no cambian

#### Scenario: Error del proveedor
- **GIVEN** una IA que responde con un error `5xx`
- **WHEN** se piden sugerencias
- **THEN** responde `502` sin detalles internos y la IA recibió una sola petición

#### Scenario: Al agotarse la espera se cierra la conexión y se libera el bloqueo
- **GIVEN** una IA que no responde dentro del tiempo de espera (300 s por defecto)
- **WHEN** se agota
- **THEN** el sistema cierra la conexión con la IA, responde `502` con un mensaje genérico, libera el bloqueo de generación y cuenta la petición para el límite; no afirma que la IA haya dejado de procesar

#### Scenario: Sin reintentos
- **WHEN** la IA falla
- **THEN** el sistema no envía una segunda petición hasta que el usuario pida de nuevo

### Requirement: Responder con un error controlado si la IA no está disponible
Si la IA local no está accesible (conexión rechazada o sin respuesta al conectar) o el modelo no está descargado, el sistema SHALL responder `503` con un mensaje que indique que las sugerencias no están disponibles y cómo prepararlas, sin detalles internos. Esa situación MUST NOT contar para el límite. El resto de operaciones de la API MUST seguir funcionando.

#### Scenario: Ollama apagado
- **GIVEN** que no hay nada escuchando en la dirección de la IA
- **WHEN** se piden sugerencias
- **THEN** responde `503` sin detalles internos y no cuenta para el límite

#### Scenario: Modelo ausente
- **GIVEN** que la IA responde que el modelo no existe
- **WHEN** se piden sugerencias
- **THEN** responde `503` sin detalles internos y no cuenta para el límite

#### Scenario: El resto de la API sigue funcionando
- **GIVEN** la IA no disponible
- **WHEN** se consultan, crean o editan formaciones, temario y progreso
- **THEN** responden con normalidad

### Requirement: Limitar las peticiones a la IA
El sistema SHALL limitar el número de peticiones a la IA con un máximo y una ventana configurables. Por defecto, 10 peticiones de generación por hora, globales (de todo el backend) y contadas en memoria. Al superar el límite SHALL responder `429` con un mensaje que hable de peticiones de generación y con el tiempo que falta (`retryAfterSeconds` en el cuerpo, en segundos, y cabecera `Retry-After`), sin llamar a la IA. El contador MUST NOT guardarse: reiniciar el backend lo pone a cero.

#### Scenario: Superar el límite
- **GIVEN** un límite de N peticiones y N peticiones que llegaron a la IA en la ventana
- **WHEN** se pide otra vez
- **THEN** responde `429` con el tiempo restante y la IA no recibe ninguna petición

#### Scenario: Nueva ventana
- **WHEN** termina la ventana
- **THEN** el contador vuelve a cero

#### Scenario: Reiniciar el backend
- **GIVEN** un contador con peticiones consumidas
- **WHEN** se reinicia el backend
- **THEN** el contador vuelve a cero y no queda nada guardado

#### Scenario: Aviso de peticiones
- **WHEN** responde `429`
- **THEN** el mensaje habla de peticiones de generación y no de cantidad de ideas

### Requirement: Publicar el límite configurado sin contador de restantes
El sistema SHALL ofrecer `GET /suggestions/limit`, que responde `200` con `{ "maxRequests": N, "windowSeconds": S }`: el máximo y la ventana configurados. La operación MUST ser de solo lectura: no llama a la IA, no cuenta para el límite y MUST NOT indicar cuántas peticiones quedan ni cuántas se han usado.

#### Scenario: Límite por defecto
- **WHEN** se consulta sin configuración propia
- **THEN** responde `200` con `maxRequests` 10 y `windowSeconds` 3600

#### Scenario: Refleja la configuración
- **GIVEN** un máximo de 3 y una ventana de 90 segundos
- **WHEN** se consulta
- **THEN** responde `maxRequests` 3 y `windowSeconds` 90

#### Scenario: Sin contador de restantes
- **GIVEN** peticiones de generación ya consumidas
- **WHEN** se consulta
- **THEN** la respuesta es idéntica a la de antes de consumirlas y solo contiene `maxRequests` y `windowSeconds`

#### Scenario: No consume límite ni llama a la IA
- **WHEN** se consulta muchas veces
- **THEN** la IA no recibe ninguna petición y siguen cabiendo todas las peticiones de generación del límite

### Requirement: Descartar la respuesta si las lecciones citadas cambiaron
Antes de devolver las ideas, el sistema SHALL comprobar que cada lección citada sigue existiendo, sigue completada y conserva el título, la descripción y el título de su bloque que se enviaron a la IA. Si alguna no cumple, SHALL descartar la respuesta entera y responder `409` con `reason` `CONTENT_CHANGED`, para que se pida de nuevo; MUST NOT devolver ninguna idea. La petición cuenta para el límite, porque llegó al proveedor.

#### Scenario: Una lección citada se desmarca durante la generación
- **GIVEN** una generación en curso que cita una lección completada
- **WHEN** esa lección se desmarca antes de que termine
- **THEN** responde `409` con `reason` `CONTENT_CHANGED` y ninguna idea

#### Scenario: Una lección citada se elimina, o su bloque
- **WHEN** la lección citada o su bloque se eliminan durante la generación
- **THEN** responde `409` con `reason` `CONTENT_CHANGED` y ninguna idea

#### Scenario: Cambia su título, su descripción o el título de su bloque
- **WHEN** cualquiera de esos tres textos de una lección citada cambia durante la generación
- **THEN** responde `409` con `reason` `CONTENT_CHANGED` y ninguna idea

#### Scenario: Cambia algo que no se citó
- **WHEN** cambia solo una lección que ninguna idea cita
- **THEN** se devuelven las ideas con normalidad

#### Scenario: Cuenta para el límite y libera el bloqueo
- **GIVEN** una respuesta descartada por este motivo
- **WHEN** se piden sugerencias otra vez
- **THEN** la petición descartada ha consumido una unidad del límite y se puede generar de nuevo

### Requirement: Dirigir la IA solo a una dirección loopback y no seguir redirecciones
La dirección configurada de la IA SHALL ser una dirección loopback explícita (127.0.0.0/8 o `::1`, escrita como literal) y sin credenciales; `localhost`, los nombres de dominio y cualquier otra dirección MUST rechazarse y usarse en su lugar la de por defecto, avisando sin escribir la dirección configurada. El sistema MUST NOT seguir ninguna redirección de la IA: una respuesta `3xx` es un fallo.

#### Scenario: Direcciones admitidas
- **WHEN** se configura `http://127.0.0.1:11435`, `http://127.5.6.7:1`, `https://127.0.0.1:8443` o `http://[::1]:11435`
- **THEN** se usa esa dirección

#### Scenario: Destinos externos rechazados
- **WHEN** se configura un dominio, `localhost`, `0.0.0.0`, una IP privada o pública, `::ffff:127.0.0.1`, una URL con credenciales o una cuyo host real sea externo (`http://127.0.0.1@ejemplo.com`)
- **THEN** se usa la dirección de por defecto y se avisa sin escribir la dirección configurada

#### Scenario: Redirecciones
- **GIVEN** una IA que responde `301`, `302`, `303`, `307` o `308` hacia otro destino
- **WHEN** se piden sugerencias
- **THEN** responde `502` y el destino de la redirección no recibe ninguna petición

### Requirement: Contar las peticiones al proveedor
El límite SHALL contar las peticiones que llegan al proveedor (Ollama aceptó la generación), aunque fallen, agoten el tiempo o devuelvan una respuesta inválida. MUST NOT contar la IA no disponible, la ausencia de lecciones completadas, el contenido demasiado grande ni las peticiones rechazadas antes de llamar al proveedor (formación inexistente, cuerpo o identificador inválido, generación ya en curso o límite ya superado).

#### Scenario: Cuentan las peticiones que fallan
- **GIVEN** peticiones que llegaron a la IA y fallaron por tiempo de espera, error o respuesta inválida
- **WHEN** se alcanza el límite con ellas
- **THEN** la siguiente petición responde `429`

#### Scenario: No cuentan los rechazos previos
- **WHEN** hay peticiones rechazadas por formación inexistente, cuerpo inválido, sin lecciones completadas, contenido demasiado grande, IA no disponible, generación en curso o límite superado
- **THEN** ninguna de ellas reduce las peticiones restantes

### Requirement: Admitir una sola generación a la vez
El sistema SHALL admitir una sola generación en curso en todo el backend. Una petición que llegue mientras otra se genera SHALL responder `409` con `reason` `GENERATION_IN_PROGRESS` sin llamar a la IA y sin contar para el límite. Al terminar la generación, con éxito o con fallo, se SHALL poder pedir otra.

#### Scenario: Petición simultánea
- **GIVEN** una generación en curso
- **WHEN** llega otra petición, de la misma o de otra formación
- **THEN** responde `409`, sin llamar a la IA y sin contar para el límite

#### Scenario: Se libera al terminar
- **WHEN** la generación en curso termina, con éxito o con un fallo
- **THEN** una nueva petición se atiende con normalidad

### Requirement: No guardar las sugerencias
El sistema MUST NOT guardar las sugerencias, las peticiones a la IA ni sus respuestas: no SHALL existir tabla ni columna para ellas. Pedir sugerencias MUST NOT cambiar ningún dato de formaciones, bloques, lecciones ni progreso.

#### Scenario: Sin efectos en los datos
- **WHEN** se piden sugerencias, con éxito o con un fallo
- **THEN** las formaciones, los bloques, las lecciones y su estado de completado quedan idénticos

#### Scenario: Sin esquema nuevo
- **WHEN** se examina la base de datos
- **THEN** no existe ninguna tabla ni columna de sugerencias

### Requirement: No exponer la configuración de la IA
Ninguna respuesta de la API, de éxito o de error, SHALL incluir la dirección, el modelo ni los tiempos de espera configurados, ni texto devuelto por la IA que no forme parte de las ideas validadas. El arranque del backend MUST NOT depender de que la IA esté disponible.

#### Scenario: Errores sin configuración
- **WHEN** la API responde `429`, `502` o `503`
- **THEN** el cuerpo no contiene la dirección, el modelo ni el texto de la IA

#### Scenario: Arranque sin IA
- **GIVEN** que la IA local no está accesible
- **WHEN** arranca el backend
- **THEN** arranca y atiende el resto de operaciones
