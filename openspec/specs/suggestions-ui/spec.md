# suggestions-ui Specification

## Purpose

Permite al usuario pedir, desde el detalle de una formación, ideas de proyectos de práctica basadas en sus lecciones completadas, verlas con las lecciones que las respaldan y recibir avisos claros cuando no hay lecciones completadas, la IA no está disponible, se supera el límite o la generación falla.

## Requirements

### Requirement: Pedir sugerencias desde el detalle
El detalle de una formación SHALL incluir una sección de sugerencias con una acción para pedirlas. Mientras el usuario no las pida, SHALL mostrar solo esa acción, sin ideas. La sección y su acción MUST NOT aparecer en las tarjetas de «Mis formaciones».

#### Scenario: Sección en el detalle
- **WHEN** el usuario abre el detalle de una formación
- **THEN** ve la sección de sugerencias con la acción de pedirlas y ninguna idea

#### Scenario: Ninguna acción en el listado
- **WHEN** el usuario abre «Mis formaciones»
- **THEN** ninguna tarjeta muestra sugerencias ni una acción para pedirlas

### Requirement: Mostrar las ideas con las lecciones que las respaldan
Cada idea SHALL mostrar su título, su descripción breve, su resultado esperado y las lecciones que la respaldan, cada una con su título y el título de su bloque. Junto a las ideas SHALL mostrarse el aviso de que completar lecciones no demuestra dominio. Pedirlas otra vez SHALL sustituir las ideas anteriores.

#### Scenario: Ideas con citas
- **GIVEN** una respuesta con dos ideas
- **WHEN** el usuario pide sugerencias
- **THEN** ve ambas ideas con título, descripción, resultado esperado y las lecciones citadas con el título de su bloque

#### Scenario: Aviso de dominio
- **WHEN** se muestran ideas
- **THEN** junto a ellas se lee que completar lecciones no demuestra dominio del tema

#### Scenario: Pedir otra vez
- **GIVEN** ideas ya mostradas
- **WHEN** el usuario las pide de nuevo y la respuesta es correcta
- **THEN** ve solo las ideas nuevas

### Requirement: Explicar qué falta sin lecciones completadas
Si la formación no tiene ninguna lección completada, la sección SHALL explicar qué hace falta: añadir temario, si no lo hay, y marcar al menos una lección como completada. En ese estado la acción MUST NOT enviar ninguna petición. Si la API responde `422` con `reason` `NO_COMPLETED_LESSONS`, la interfaz SHALL mostrar la misma explicación.

#### Scenario: Sin temario
- **GIVEN** una formación sin lecciones
- **WHEN** el usuario abre el detalle
- **THEN** la sección explica que falta añadir temario y marcar una lección, y no se envía ninguna petición de sugerencias

#### Scenario: Lecciones sin completar
- **GIVEN** una formación con lecciones y ninguna completada
- **WHEN** el usuario abre el detalle
- **THEN** la sección explica que falta marcar al menos una lección

#### Scenario: Respuesta 422
- **WHEN** la API responde `422` con `reason` `NO_COMPLETED_LESSONS`
- **THEN** la sección muestra esa misma explicación y ninguna idea

### Requirement: Mostrar el estado de carga y admitir una sola petición a la vez
Mientras se generan las ideas, la sección SHALL mostrar un estado de carga y la acción pasará a `aria-disabled`; pedir de nuevo MUST ignorarse. La interfaz MUST NOT esperar indefinidamente: SHALL usar un tiempo de espera propio de esta operación, configurable, distinto del de las demás operaciones.

#### Scenario: Cargando
- **WHEN** el usuario pide sugerencias
- **THEN** ve el estado de carga y la acción queda `aria-disabled`

#### Scenario: Doble activación
- **WHEN** el usuario activa la acción mientras se generan las ideas
- **THEN** no se envía una segunda petición

#### Scenario: Tiempo de espera propio
- **GIVEN** un tiempo de espera de esta operación mayor que el de las demás
- **WHEN** la generación tarda más que el de las demás operaciones pero menos que el propio
- **THEN** la interfaz sigue esperando

#### Scenario: Se agota la espera
- **WHEN** se agota el tiempo de espera de esta operación
- **THEN** la interfaz muestra el error con reintento manual

### Requirement: Informar de un fallo con reintento manual
Si la generación falla, no responde, se agota el tiempo de espera o la respuesta no tiene la estructura esperada, la sección SHALL mostrar un mensaje de error con la opción de reintentar, y MUST NOT mostrar ninguna idea, ni parcial. La interfaz MUST NOT reintentar por su cuenta. El resto del detalle MUST seguir igual.

#### Scenario: Error con reintento
- **GIVEN** una respuesta `502`
- **WHEN** el usuario pide sugerencias
- **THEN** ve el error con la opción de reintentar y ninguna idea

#### Scenario: Reintento manual
- **WHEN** el usuario elige reintentar
- **THEN** se envía una sola petición nueva

#### Scenario: Estructura incorrecta
- **GIVEN** una respuesta `200` con una idea sin citas o con más de tres ideas
- **WHEN** el cliente la procesa
- **THEN** la trata como un fallo y no muestra ninguna idea

#### Scenario: Sin reintento automático
- **WHEN** la generación falla
- **THEN** no se envía ninguna petición hasta que el usuario lo pida

#### Scenario: Sin efectos en el detalle
- **WHEN** la generación falla
- **THEN** el temario y el avance se muestran sin cambios

### Requirement: Informar de que la IA no está disponible y cómo prepararla
Si la API responde `503`, la sección SHALL indicar que las sugerencias no están disponibles y mostrar los pasos de preparación (`make ai-setup` y después `make start`), con la opción de volver a intentarlo. El resto del detalle y de la aplicación MUST seguir funcionando.

#### Scenario: IA no disponible
- **GIVEN** una respuesta `503`
- **WHEN** el usuario pide sugerencias
- **THEN** ve que no están disponibles, los pasos `make ai-setup` y `make start`, y ninguna idea

#### Scenario: El detalle sigue funcionando
- **GIVEN** la IA no disponible
- **WHEN** el usuario marca una lección o edita el temario
- **THEN** funciona con normalidad

### Requirement: Informar del contenido demasiado grande
Si la API responde `422` con `reason` `CONTENT_TOO_LARGE`, la sección SHALL explicar que las lecciones completadas suman demasiado contenido para enviarlas a la IA, que no se recorta y qué puede hacerse (desmarcar lecciones o acortar sus descripciones). MUST NOT mostrar ideas.

#### Scenario: Demasiado contenido
- **GIVEN** una respuesta `422` con `reason` `CONTENT_TOO_LARGE`
- **WHEN** el usuario pide sugerencias
- **THEN** ve el motivo, que no se recorta nada y qué puede hacer, y ninguna idea

### Requirement: Informar del límite configurado junto a la acción
Junto a la acción de pedir sugerencias, la sección SHALL informar del límite de peticiones de generación configurado en el backend (por ejemplo, «Límite: 10 peticiones de generación por hora.»), obtenido de `GET /suggestions/limit`. MUST NOT mostrar un contador de peticiones restantes o usadas. Si el límite no se puede obtener, no se muestra nada y la acción sigue funcionando.

#### Scenario: Límite junto al botón
- **WHEN** el usuario abre el detalle de una formación con lecciones completadas
- **THEN** ve, junto a la acción, «Límite: 10 peticiones de generación por hora.»

#### Scenario: Sin contador de restantes
- **WHEN** el usuario pide sugerencias una o varias veces
- **THEN** el texto del límite no cambia y no aparece ninguna cuenta de peticiones restantes

#### Scenario: No se pudo obtener el límite
- **GIVEN** que la consulta del límite falla o devuelve una forma inesperada
- **WHEN** el usuario abre el detalle
- **THEN** no ve el texto del límite y puede pedir sugerencias con normalidad

### Requirement: Informar del límite alcanzado y de una generación en curso
Si la API responde `429`, la sección SHALL mostrar un aviso que hable de peticiones de generación (no de ideas) y de cuánto falta para volver a intentarlo, calculado con `retryAfterSeconds` de la respuesta (por ejemplo «12 min 30 s»), sin añadir un contador de peticiones restantes. Si responde `409`, SHALL indicar que ya hay una generación en curso. En ambos casos MUST NOT mostrar ideas.

#### Scenario: Límite superado
- **GIVEN** una respuesta `429` con tiempo restante
- **WHEN** el usuario pide sugerencias
- **THEN** ve un aviso que habla de peticiones de generación, con lo que falta calculado a partir de `retryAfterSeconds`, y ninguna idea

#### Scenario: Tiempo restante exacto
- **GIVEN** respuestas `429` con 45, 750 y 3600 segundos
- **WHEN** el usuario pide sugerencias
- **THEN** el aviso indica «45 s», «12 min 30 s» y «1 h» respectivamente

#### Scenario: Sin tiempo restante
- **GIVEN** una respuesta `429` sin `retryAfterSeconds` válido
- **WHEN** el usuario pide sugerencias
- **THEN** el aviso dice que podrá volver a intentarlo más tarde, sin inventar un tiempo

#### Scenario: Generación en curso
- **GIVEN** una respuesta `409`
- **WHEN** el usuario pide sugerencias
- **THEN** ve que ya hay una generación en curso y puede volver a intentarlo

### Requirement: No guardar las sugerencias
Las ideas MUST existir solo mientras el detalle está abierto: al recargar la página o salir del detalle desaparecen, y MUST NOT guardarse en el navegador ni en el servidor.

#### Scenario: Recargar
- **GIVEN** ideas mostradas
- **WHEN** el usuario recarga la página
- **THEN** ve la sección sin ideas

#### Scenario: Salir y volver
- **GIVEN** ideas mostradas
- **WHEN** el usuario vuelve a «Mis formaciones» y abre de nuevo el detalle
- **THEN** ve la sección sin ideas

### Requirement: Avisar si el backend descartó la respuesta por un cambio
Si la API responde `409` con `reason` `CONTENT_CHANGED`, la sección SHALL avisar de que el temario o el marcado cambiaron mientras se generaban las ideas y de que se pueden pedir de nuevo, sin mostrar ninguna idea. Un `409` sin ese motivo es una generación en curso.

#### Scenario: Respuesta descartada por el backend
- **GIVEN** una respuesta `409` con `reason` `CONTENT_CHANGED`
- **WHEN** el usuario pide sugerencias
- **THEN** ve que se descartaron porque algo cambió, ninguna idea y la acción para pedirlas de nuevo

#### Scenario: Una generación en curso no es un cambio
- **GIVEN** una respuesta `409` sin ese motivo
- **WHEN** el usuario pide sugerencias
- **THEN** ve que ya hay una generación en curso

### Requirement: Retirar las ideas cuando cambian el temario o el marcado
Las ideas visibles SHALL retirarse cuando cambie el temario o el estado de completado de las lecciones **de esa formación** respecto de lo que había al pedirlas, y la sección vuelve a ofrecer solo la acción de pedirlas. Una operación rechazada, o que no cambia lo mostrado, MUST NOT retirarlas. Si el cambio llega mientras se generan, el resultado MUST descartarse al llegar y SHALL avisarse.

#### Scenario: Marcar una lección
- **GIVEN** ideas mostradas
- **WHEN** el usuario marca o desmarca una lección de esa formación
- **THEN** las ideas desaparecen y la sección vuelve a ofrecer solo la acción de pedirlas

#### Scenario: Cambiar el temario
- **GIVEN** ideas mostradas
- **WHEN** el usuario añade, edita, reordena o elimina un bloque o una lección
- **THEN** las ideas desaparecen

#### Scenario: Operación rechazada
- **GIVEN** ideas mostradas
- **WHEN** una operación sobre el temario es rechazada y no cambia lo mostrado
- **THEN** las ideas siguen visibles

#### Scenario: Cambio durante la generación
- **GIVEN** una generación en curso
- **WHEN** el usuario cambia el temario o marca una lección y después llega la respuesta
- **THEN** no se muestran las ideas, se avisa de que el temario cambió y se puede pedir de nuevo

### Requirement: Operar la sección con teclado y anunciar su estado
La acción de pedir sugerencias SHALL ser un control operable con teclado (Intro y Espacio) con un nombre accesible. El estado de carga SHALL anunciarse con un rol de estado y el error con un rol de alerta. El estado MUST NOT comunicarse solo con el color. No se declara conformidad de accesibilidad.

#### Scenario: Teclado
- **WHEN** el usuario enfoca la acción y pulsa Intro o Espacio
- **THEN** se piden las sugerencias una sola vez

#### Scenario: Anuncios
- **WHEN** se muestra la carga o un error
- **THEN** la carga está en una región con rol de estado y el error en una con rol de alerta
