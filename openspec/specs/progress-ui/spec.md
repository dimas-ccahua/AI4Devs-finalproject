# progress-ui Specification

## Purpose

Permite al usuario marcar y desmarcar lecciones desde el detalle de la formación y ver su avance y su próxima lección pendiente en el detalle y en «Mis formaciones», informando con claridad de los rechazos y de los resultados inciertos.

## Requirements

### Requirement: Marcar y desmarcar una lección desde el detalle
Cada lección del detalle SHALL ofrecer un control para marcarla como completada y para devolverla a pendiente. El cambio MUST verse tras guardarse y al recargar la página. Desmarcar MUST NOT pedir confirmación. Tras la operación, el foco SHALL permanecer en el control de esa lección.

#### Scenario: Marcar
- **GIVEN** una lección pendiente
- **WHEN** el usuario la marca
- **THEN** el detalle la muestra completada y, tras recargar, sigue completada

#### Scenario: Desmarcar
- **GIVEN** una lección completada
- **WHEN** el usuario la desmarca
- **THEN** el detalle la muestra pendiente sin pedir confirmación y, tras recargar, sigue pendiente

#### Scenario: El detalle se vuelve a cargar
- **WHEN** la operación se completa correctamente
- **THEN** el detalle se vuelve a pedir a la API y muestra el estado, el avance y la próxima lección que esta devuelve

#### Scenario: Foco
- **WHEN** el usuario marca o desmarca una lección con el teclado
- **THEN** el foco sigue en el control de esa lección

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

### Requirement: Mostrar el avance en «Mis formaciones»
Cada tarjeta del listado SHALL mostrar el avance de su formación («N %» o «Sin temario» si no hay lecciones) y, si hay una pendiente, su próxima lección con el título de su bloque, como texto sin un enlace propio. El nombre SHALL seguir enlazando al detalle. El listado MUST mostrar los mismos valores que el detalle de esa formación.

#### Scenario: Tarjeta con avance
- **GIVEN** una formación con 3 lecciones y 1 completada
- **WHEN** el usuario abre «Mis formaciones»
- **THEN** su tarjeta muestra «33 %» y su próxima lección con el título de su bloque

#### Scenario: Próxima lección sin enlace propio
- **WHEN** una tarjeta muestra la próxima lección
- **THEN** ese texto no es un enlace, y el único enlace al detalle es el del nombre

#### Scenario: Sin lecciones
- **WHEN** una formación no tiene lecciones, tenga o no bloques vacíos
- **THEN** su tarjeta muestra «Sin temario» y no muestra próxima lección

#### Scenario: Completada
- **WHEN** todas las lecciones de una formación están completadas
- **THEN** su tarjeta muestra «100 %» y no muestra próxima lección

#### Scenario: Coincide con el detalle
- **WHEN** el usuario compara la tarjeta de una formación con su detalle
- **THEN** el avance y la próxima lección son los mismos

### Requirement: Mantener el avance al día tras cambiar el temario
Tras cualquier operación correcta sobre el temario o el estado de una lección, el detalle SHALL mostrar el avance y la próxima lección que devuelve la API. Al volver a «Mis formaciones», el listado SHALL pedirse de nuevo y mostrar el avance vigente.

#### Scenario: Eliminar una lección
- **GIVEN** una formación con 4 lecciones y 2 completadas
- **WHEN** el usuario elimina una lección completada
- **THEN** el detalle muestra «33 %»

#### Scenario: Añadir una lección
- **GIVEN** una formación con todas sus lecciones completadas
- **WHEN** el usuario añade una lección
- **THEN** el detalle deja de mostrar «100 %» y muestra la lección añadida como próxima

#### Scenario: Volver al listado
- **WHEN** el usuario marca una lección y vuelve a «Mis formaciones»
- **THEN** la tarjeta muestra el avance actualizado

### Requirement: Informar de un rechazo al marcar o desmarcar
Si la API responde con un error de cliente (`4xx`) distinto de «no encontrada», la aplicación SHALL mostrar un aviso en español que indica que el cambio no se aplicó, sin texto técnico, y el estado mostrado MUST NOT cambiar. Si responde «no encontrada» (`404`), SHALL avisar de que la lección ya no existe y volver a cargar el detalle.

#### Scenario: Rechazo de la API
- **WHEN** la API responde `400`, `413` u otro `4xx` distinto de `404` al marcar o desmarcar
- **THEN** se muestra un aviso, la lección conserva el estado que tenía y el avance no cambia

#### Scenario: La lección ya no existe
- **WHEN** la API responde `404`
- **THEN** se muestra un aviso y el detalle se vuelve a cargar

#### Scenario: Sin texto técnico
- **WHEN** se muestra cualquiera de estos avisos
- **THEN** no incluye el texto de la respuesta de la API

### Requirement: Avisar de un resultado incierto al marcar o desmarcar
Si no puede saberse si el cambio se guardó (pérdida de conexión, tiempo de espera de 15 s, cualquier error `5xx` u otra respuesta inesperada), la aplicación SHALL avisar de que no sabe si el cambio se guardó y SHALL ofrecer volver a cargar el detalle. MUST NOT reintentar ni volver a cargar el detalle por sí misma, y MUST NOT afirmar que el servidor no guardó el cambio.

#### Scenario: Sin respuesta o tiempo de espera
- **WHEN** no hay conexión o se supera el límite al marcar o desmarcar
- **THEN** el aviso dice que no se sabe si el cambio se guardó y ofrece volver a cargar el detalle

#### Scenario: Error del servidor
- **WHEN** la API responde `500` o cualquier otro `5xx`
- **THEN** se muestra el mismo aviso de resultado incierto, no el de rechazo

#### Scenario: Sin reintento ni recarga automáticos
- **WHEN** aparece el aviso
- **THEN** no se envía ninguna petición nueva hasta que el usuario actúe

#### Scenario: Recargar
- **WHEN** el usuario usa la opción de volver a cargar
- **THEN** el detalle se pide de nuevo y muestra el estado que tiene la API

#### Scenario: Sin afirmar que no se guardó
- **WHEN** se muestra el aviso
- **THEN** no dice que el cambio «no se guardó» ni que «falló», solo que no se sabe si se guardó

### Requirement: Admitir una sola operación a la vez al marcar
Marcar o desmarcar SHALL ser una operación más del detalle: con una operación en curso, los controles de marcado MUST ser `aria-disabled` y activarlos o abrir un formulario o una confirmación MUST ignorarse.

#### Scenario: Operación en curso
- **WHEN** hay una operación del temario o un marcado en curso
- **THEN** los controles de marcado de todas las lecciones son `aria-disabled` y pulsarlos no envía ninguna petición

#### Scenario: Dos pulsaciones seguidas
- **WHEN** el usuario pulsa dos veces el control de una lección antes de que acabe la primera operación
- **THEN** se envía una sola petición

### Requirement: Identificar y operar cada control de marcado
Cada lección SHALL tener un único control de marcado con `aria-pressed`, cuyo texto visible sea «Completada» y cuyo nombre accesible incluya ese texto visible y el título de su lección. SHALL ser operable con Intro y con Espacio, e indicar su estado con un símbolo y un texto además del color. La comprobación se limita a lo probado: no se declara conformidad de accesibilidad ni compatibilidad con lectores de pantalla.

#### Scenario: Nombre accesible
- **GIVEN** dos lecciones con títulos distintos
- **WHEN** se consultan sus controles por nombre
- **THEN** el nombre de cada uno empieza por su texto visible «Completada» y contiene el título de su lección, y no coincide con el de la otra

#### Scenario: Estado del control
- **WHEN** una lección está completada o pendiente
- **THEN** su control tiene `aria-pressed` igual a `true` o `false`, respectivamente, y su nombre accesible no cambia

#### Scenario: Intro
- **WHEN** el usuario enfoca el control con el tabulador y pulsa Intro
- **THEN** la lección cambia de estado una sola vez

#### Scenario: Espacio
- **WHEN** el usuario enfoca el control con el tabulador y pulsa Espacio
- **THEN** la lección cambia de estado una sola vez

#### Scenario: Estado sin depender del color
- **WHEN** una lección está completada o pendiente
- **THEN** su estado se distingue por un símbolo distinto y por un texto visible («Completada» o «Pendiente») y no solo por el color

### Requirement: Tratar un avance incompatible como error
Una respuesta cuyo avance, próxima lección o estado `completed` no tenga la estructura esperada, o cuyo avance sea incoherente con el cálculo y las reglas de próxima lección del contrato, SHALL tratarse como error, con el mensaje y el reintento ya definidos para el detalle y para el listado, nunca como un avance vacío ni parcial.

#### Scenario: Detalle incompatible
- **WHEN** el detalle no incluye `progress` o `nextLesson`, o una lección no tiene `completed` booleano
- **THEN** se muestra el error del detalle con reintento, sin temario, sin avance y sin el estado vacío

#### Scenario: Listado incompatible
- **WHEN** algún elemento del listado no incluye un `progress` válido (`totalLessons` y `completedLessons` enteros no negativos, `percentage` entero de 0 a 100 o `null`) o un `nextLesson` válido o `null`
- **THEN** se muestra el error del listado con reintento, sin ninguna formación y sin el estado vacío

#### Scenario: Avance incoherente
- **WHEN** en el detalle o en un elemento del listado hay más lecciones completadas que lecciones en total, o `percentage` no es el del cálculo del contrato (el entero que resulta de redondear hacia abajo `completedLessons × 100 / totalLessons`, y `null` si `totalLessons` es 0)
- **THEN** se muestra el mismo error con reintento, sin temario ni formaciones y sin el estado vacío, y no se corrige ni se recalcula el valor recibido

#### Scenario: Próxima lección que no corresponde
- **WHEN** hay una próxima lección y todas las lecciones están completadas, o la formación no tiene lecciones
- **THEN** se muestra el mismo error con reintento, porque no puede haber una lección pendiente

#### Scenario: Comprobaciones acotadas
- **WHEN** la respuesta es coherente según los escenarios anteriores y no hay próxima lección aunque queden lecciones pendientes
- **THEN** no se trata como error: la interfaz solo rechaza lo que el cálculo del contrato no puede producir y no exige nada más
