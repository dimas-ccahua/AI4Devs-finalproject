# PRD del MVP de Nivelia

- **Estado:** borrador para revisión, 2026-12-21. Actualizado el 2026-12-26 con el
  estado de HU-02 (implementada, comprobada manualmente y aprobada por el usuario)
  y de HU-03 (implementada, comprobada manualmente y aprobada por el usuario).
- **Base:** [`alcance-mvp.md`](alcance-mvp.md), contrastado con `readme.md`
  (§1, §2.5, §2.6, §3.2 y §5), las specs vigentes de OpenSpec, el estado
  del repositorio y los criterios vigentes de
  [KAN-2](https://technanobig.atlassian.net/browse/KAN-2). Los criterios de
  HU-02 que el README etiqueta «Entrega 1» son históricos.
- **Convención:** **[SUPUESTO]** es una hipótesis sin validar. **[PENDIENTE]**
  es una decisión abierta. **[REVISAR]** marca una contradicción con lo
  acordado. Las decisiones acordadas conservan las etiquetas del README y no
  se modifican aquí.
- **Alcance de este documento:** producto. No describe endpoints, tablas ni
  arquitectura.

## 1. Problema y contexto

Quien estudia por su cuenta suele tener formaciones repartidas entre varias
plataformas e instituciones: un programa especializado, cursos de Udemy o
Udacity, listas de YouTube o una ruta de autoestudio creada con ayuda de una
IA. Cada plataforma muestra su propio progreso, algunas no muestran ninguno y
no existe una vista común. Por eso es fácil perder el hilo, no saber por
dónde continuar y acumular teoría sin aplicarla.

**[SUPUESTO]** Que este problema es lo bastante frecuente y doloroso como
para justificar el producto. El repositorio no documenta entrevistas, datos
de uso ni validación con usuarios.

**Contexto del MVP.** Proyecto final del curso AI4Devs. La demo es local, de
un solo usuario y sin inicio de sesión. Aún no hay despliegue.

## 2. Usuario objetivo y qué necesita lograr

**Usuario objetivo.** Persona que aprende de forma autónoma y sigue a la vez
varias formaciones de distinto tipo (cursos, programas especializados,
diplomados, maestrías, doctorados o rutas de autoestudio) en plataformas o
instituciones diferentes.

**Qué necesita lograr:**

1. Saber en un solo lugar qué está estudiando y dónde.
2. Tener el contenido de cada formación ordenado, aunque la plataforma de
   origen no lo muestre o lo haya creado por su cuenta.
3. Saber cuánto ha avanzado y por dónde seguir.
4. Aplicar lo aprendido con prácticas concretas, entendiendo por qué se le
   proponen.

**[SUPUESTO]** Que un solo perfil de usuario cubre estas necesidades. No hay
usuarios segmentados ni validados.

## 3. Propuesta de valor

- **Organizar:** reunir todas las formaciones en «Mis formaciones», sin
  importar dónde se sigan.
- **Retomar:** mostrar el avance de cada formación y su próxima lección
  pendiente.
- **Aplicar:** sugerir proyectos de práctica y explicar qué lecciones
  completadas respaldan cada sugerencia.

## 4. Alcance y fuera de alcance

El detalle, con las decisiones acordadas y sus motivos documentados, está en
[`alcance-mvp.md`](alcance-mvp.md). Este PRD no lo modifica.

**Dentro del MVP [Acordado]:** las cuatro capacidades de la sección 5.

**Fuera del MVP [Acordado]:**

- Importación automática desde URL.
- Acceso a contenido que requiera iniciar sesión en la plataforma de origen.
- Extensión de navegador.
- Sincronización del progreso con las plataformas.
- Generación de cursos completos con IA.
- Registro de costos de las formaciones.

**También documentadas como fuera del MVP o diferidas:** jerarquías
académicas adicionales (semestre → asignatura → unidad), historial de
sugerencias, sugerencias que combinan varias formaciones, catálogos de
categorías e instituciones **[Propuesta]**, y autenticación y uso compartido
(se evaluarán antes de habilitarlos).

**Fuera de HU-02 (según KAN-2).** Mover lecciones entre bloques, editar o
borrar la formación, el avance (HU-03), las sugerencias (HU-04) y pegar un
índice en texto. Estas exclusiones delimitan la historia; no deciden por sí
solas qué queda fuera del MVP (ver sección 9).

## 5. Capacidades del MVP

| Capacidad | Historia | Estado |
|---|---|---|
| Registrar y consultar formaciones | HU-01 | **Implementada** |
| Organizar el temario | HU-02 | **Implementada**, probada con pruebas automáticas y comprobada manualmente por el usuario (2026-12-26, antes de las últimas correcciones; no se ha repetido); aprobada por el usuario el 2026-12-26 con las limitaciones documentadas; «Completado» en Jira |
| Seguir el avance | HU-03 | **Implementada**, probada con pruebas automáticas y comprobada manualmente por el usuario (2026-12-26, sin «Sin temario», recálculo al borrar ni aviso incierto); aprobada por el usuario el 2026-12-26 con las limitaciones documentadas; «Completado» en Jira |
| Recibir sugerencias de IA | HU-04 | **Implementada, probada con IA simulada y un Ollama falso y comprobada con el modelo real** (2026-12-26, README §2.6) con un hallazgo (con las esperas acordadas de 300 y 315 s, una misma entrada tardó 243 s y en otra ejecución 335 s en CPU); comprobada a mano por el usuario solo en parte (una idea real en el navegador, retirada con F5); **aprobada por el usuario el 2026-12-26 para la entrega local** con la evidencia y las limitaciones documentadas (README §2.6); «Completado» en Jira |

### 5.1 Registrar y consultar formaciones (HU-01, implementada)

El usuario registra una formación con nombre y tipo obligatorios, y con
categoría temática, institución o plataforma y URL opcionales. La ve en
«Mis formaciones» y sigue ahí tras recargar. Puede abrir la formación
original si tiene URL. Una formación puede guardarse sin temario.

Estado según README §2.6 (ejecutado el 2026-12-03, no repetido al redactar
este documento): pruebas automáticas aprobadas y flujo comprobado a mano por
el usuario. Quedan sin comprobar lectores de pantalla y navegadores distintos
de Chromium, y hay cuatro pendientes menores del frontend registrados en el
README.

### 5.2 Organizar el temario (HU-02, implementada y aprobada)

Desde el detalle de la formación, al que se llega por su nombre en «Mis
formaciones», el usuario organiza un temario de dos niveles: bloques y
lecciones. Puede añadir, editar, eliminar con confirmación y reordenar
(Subir y Bajar). El detalle de HU-02 muestra el nombre y el temario; con HU-03
muestra también el avance y la próxima lección, y HU-04 añade la sección de sugerencias. Los criterios completos
están en KAN-2 y no se repiten aquí.

### 5.3 Seguir el avance (HU-03, implementada y aprobada)

El usuario marca y desmarca lecciones como completadas y ve el porcentaje de
avance y la próxima lección pendiente, en «Mis formaciones» y en el detalle.
Los criterios completos están en KAN-7 y no se repiten aquí.

### 5.4 Recibir sugerencias de IA (HU-04, comprobada con Ollama real y aprobada para la demo local)

El usuario pide ideas de proyectos de práctica basadas en las lecciones que
completó (de 1 a 3, cada una con título, descripción breve, resultado esperado
y las lecciones que la respaldan) y recibe un aviso: completar lecciones no
demuestra dominio. La IA es un **Ollama local en Docker**; los datos no salen
del equipo. Hay un límite de 10 peticiones de generación por hora, informado
junto al botón. Sin Ollama o sin el modelo, solo las sugerencias quedan
indisponibles. Está implementada y probada con IA simulada y con un Ollama falso;
se **comprobó con el modelo real el 2026-12-26** (README §2.6) y el usuario la
**aprobó para la demo local**. Los criterios completos están en KAN-12. Los valores
(modelo `qwen3:1.7b-q4_K_M`, esperas de 300 s en el backend y 315 s en el navegador,
10 peticiones por hora, 12 000 caracteres) fueron iniciales y se midieron: los 90 s
iniciales resultaron insuficientes; con una entrada de 11 898 caracteres, Ollama tardó
243 s y en otra ejecución 335 s, y pidiendo una sola idea breve 175 s (una muestra); 300 s
no bastó siempre. La cancelación durante la lectura del *prompt* no está comprobada y la
exclusividad no está garantizada tras un timeout (limitación aceptada).

## 6. Requisitos funcionales

Numerados a nivel de producto y verificables observando el producto. Los
requisitos de HU-02 resumen KAN-2; sus criterios completos, y los de HU-03 y
HU-04 de README §5, son la referencia detallada.

### Formaciones (HU-01, implementados)

- **RF-01.** El usuario puede registrar una formación indicando nombre y
  tipo; categoría temática, institución o plataforma y URL son opcionales.
- **RF-02.** El tipo se elige entre: Curso, Programa especializado,
  Diplomado, Maestría, Doctorado, Ruta de autoestudio y Otro.
- **RF-03.** Si falta el nombre o el tipo, o la URL no es una dirección
  `http` o `https`, la formación no se crea y se indica qué campo falla.
- **RF-04.** Las formaciones registradas aparecen en «Mis formaciones», las
  más recientes primero, y siguen ahí tras recargar.
- **RF-05.** Si una formación tiene URL, el usuario puede abrir la formación
  original en una pestaña nueva; si no la tiene, no se muestra enlace.
- **RF-06.** Sin formaciones, «Mis formaciones» muestra un estado vacío con
  la acción «Añadir formación».

### Temario (HU-02, implementados y aprobados)

- **RF-07.** El usuario accede al detalle de una formación desde su nombre en
  «Mis formaciones». El detalle muestra el nombre y el temario, o un estado
  vacío con «Añadir bloque». Si la formación no existe, se informa y se puede
  volver al listado.
- **RF-08.** El usuario puede añadir bloques con título libre, con o sin
  temario previo, y lecciones con título y descripción opcional dentro de un
  bloque. Lo nuevo aparece al final del orden actual.
- **RF-09.** El usuario puede editar el título de un bloque y el título y la
  descripción de una lección.
- **RF-10.** El usuario puede reordenar bloques, y lecciones dentro de su
  bloque, con Subir y Bajar. El orden se mantiene al recargar.
- **RF-11.** El usuario puede eliminar un bloque, con confirmación, y se
  eliminan también sus lecciones. Puede eliminar una lección, con
  confirmación, y se elimina solo ella. Si cancela, nada cambia.
- **RF-12.** Un bloque o una lección no se pueden guardar con el título
  vacío o solo con espacios; el título admite hasta 200 caracteres.
- **RF-13.** El temario tiene solo dos niveles; los subtítulos internos de
  una lección van en su descripción.

### Avance (HU-03, implementados y aprobados)

- **RF-14.** El usuario puede marcar una lección como completada y
  desmarcarla; el cambio se mantiene al recargar.
- **RF-15.** El avance de una formación es el porcentaje de lecciones
  completadas sobre el total (por ejemplo, 4 de 10 son 40 %). Una formación
  sin lecciones muestra «Sin temario» en lugar de un porcentaje.
- **RF-16.** La próxima lección pendiente es la primera sin completar según
  el orden del temario, aunque haya completadas después. Si todas están
  completadas, se muestra 100 % y no hay próxima lección.
- **RF-17.** El avance y la próxima lección pendiente se ven en «Mis
  formaciones» y en el detalle.

### Sugerencias (HU-04, implementados, comprobados con Ollama real y aprobados para la demo local)

- **RF-18.** Si la formación tiene al menos una lección completada, el
  usuario puede pedir sugerencias y recibe de una a tres ideas de proyecto (a la IA se le pide una sola idea breve),
  cada una con título, descripción breve y resultado esperado.
- **RF-19.** Cada sugerencia indica qué lecciones completadas la respaldan, y
  todas existen en la formación y están completadas.
- **RF-20.** Junto a las sugerencias se muestra el aviso de que completar
  lecciones no demuestra dominio.
- **RF-21.** Si la formación no tiene lecciones completadas, no se piden
  sugerencias y se explica qué necesita el usuario: añadir temario, si no lo
  hay, y marcar al menos una lección.
- **RF-22.** Si el servicio de IA falla o no responde, el usuario ve un
  mensaje de error y puede reintentar. Sus formaciones y su progreso no
  cambian.
- **RF-23.** Las sugerencias se muestran al pedirlas y no se guardan.

## 7. Requisitos no funcionales y restricciones

**Acordados:**

- **RNF-01.** Demo local, de un solo usuario y sin inicio de sesión.
- **RNF-02.** Interfaz en español.
- **RNF-03.** Las entradas se validan y los textos con caracteres no
  almacenables se rechazan; los datos creados persisten entre sesiones.
- **RNF-04.** Los enlaces a sitios externos se abren en una pestaña nueva y
  de forma segura, y solo se muestran si la dirección es `http` o `https`.
- **RNF-05.** La interfaz no queda esperando indefinidamente: ante una
  respuesta que no llega informa y permite reintentar. En HU-01 el límite es
  de 15 segundos, configurable.
- **RNF-06.** Los formularios de HU-01 se pueden usar solo con teclado y la
  interfaz es utilizable en pantallas pequeñas.
- **RNF-07.** Los secretos (credenciales y la clave del proveedor de IA) no
  se guardan en el repositorio.
- **RNF-08.** Uso de IA: solo se envían al proveedor los datos necesarios
  para generar la sugerencia, y se limitarán las peticiones para controlar el
  abuso y los costos.

**Pendientes o sin verificar:**

- **Resuelto (2026-12-26).** Límite de peticiones de IA (RNF-08): 10 por hora, global y en memoria. Proveedor y modelo: Ollama local y `qwen3:1.7b-q4_K_M`, sin costo por uso (README §2.6).
- **[PENDIENTE]** Despliegue: no hay en esta entrega; la evidencia es el repositorio con instalación y verificación local.
- RNF-05 (límite de espera de 15 s) se aplica también al temario (decisión
  aceptada el 2026-12-26).
- **[SUPUESTO]** Que RNF-06 (teclado y pantallas pequeñas) se aplica también a
  las pantallas de HU-02 a HU-04. El repositorio solo lo documenta para HU-01;
  el usuario comprobó manualmente crear solo con teclado en HU-02. Lo probado y
  sus límites (sin lectores de pantalla ni conformidad declarada) están en
  README §2.6.
- **Sin verificar (HU-01):** lectores de pantalla y navegadores distintos de
  Chromium.
- **[PENDIENTE]** Despliegue y hosting. Hoy el producto solo se ejecuta en
  local.

## 8. Criterios de éxito

No hay métricas de adopción ni de uso definidas, y este PRD no las inventa.
Los criterios son de funcionamiento: qué se observaría y cómo se comprobaría.

| Qué observaríamos | Cómo se verificaría | Estado |
|---|---|---|
| Crear una formación, recargar y verla en «Mis formaciones» (criterio de terminado de HU-01) | Prueba E2E y comprobación manual | Registrado como cumplido el 2026-12-03 (README §2.6) |
| Armar un temario de bloques y lecciones, reordenarlo, recargar y ver el mismo orden | E2E con un temario pequeño | Cubierto por pruebas automáticas y comprobado manualmente por el usuario (2026-12-26, sin detalle por punto) |
| Un temario de 5 bloques y 20 lecciones se organiza sin dificultad | Comprobación manual de ejemplo; no es un límite | Pendiente: el usuario no probó manualmente 5 bloques y 20 lecciones |
| Con 10 lecciones y 4 completadas, el avance es 40 %; sin lecciones, «Sin temario»; con todas, 100 % sin próxima lección | Pruebas del cálculo y comprobación en pantalla | Cubierto por pruebas automáticas (README §2.6) y comprobado manualmente por el usuario (40 %, 100 %; no probó «Sin temario») |
| Cada sugerencia cita solo lecciones existentes y completadas | Pruebas con datos conocidos | Cubierto con IA simulada y con un Ollama falso (README §2.6); con el modelo real (2026-12-26) las ideas son utilizables pero genéricas, con una muestra de solo 2 respuestas (README §2.6) |
| Sin lecciones completadas no se pide una sugerencia; si la IA falla, hay reintento y nada cambia | Pruebas con la IA simulada y comprobación manual | Cubierto con IA simulada y con un Ollama falso; sin comprobación manual del usuario |
| El usuario retoma una formación desde su próxima lección pendiente sin mirar la plataforma de origen | Demostración guiada del recorrido completo | Parcial: HU-02 y HU-03 están implementadas y aprobadas, y el usuario comprobó a mano cada una (2026-12-26; HU-03: marcar y desmarcar, próxima lección, persistencia tras F5, 100 %, coincidencia entre detalle y listado, Intro y Espacio; sin «Sin temario», recálculo al borrar ni aviso incierto; anterior a la corrección del hallazgo 2, README §2.6). No hay registro de una demostración guiada del recorrido completo |

- **[PENDIENTE]** Cómo se juzga que una sugerencia es útil, más allá de que
  cumpla las reglas verificables de arriba.
- **[PENDIENTE]** Si el MVP exige algún indicador de uso real (por ejemplo,
  personas distintas del autor probándolo). No existe ninguno acordado.

## 9. Supuestos y decisiones pendientes

### Supuestos

- **[SUPUESTO]** El problema de la sección 1 y el perfil de la sección 2 son
  reales y comunes; no están validados con usuarios.
- **[SUPUESTO]** Marcar lecciones como completadas basta como base para
  sugerir proyectos útiles. El propio producto avisa de que no demuestra
  dominio.
- **[SUPUESTO]** Un temario de dos niveles cubre los casos del MVP, incluidas
  las maestrías y los doctorados.
- **[SUPUESTO]** Texto libre para categoría e institución es suficiente
  (marcado **[Propuesta]** en el README).

### Decisiones pendientes

- **[PENDIENTE]** Si editar o borrar una formación queda fuera del MVP o va en
  otra historia. KAN-2 solo lo saca de HU-02.
- **[PENDIENTE]** Lo mismo para mover lecciones entre bloques.
- **[PENDIENTE]** Pegar un índice en texto: el README lo marca opcional.
- **Resuelto (2026-12-26).** Proveedor y modelo de IA, y límite de peticiones (ver 5.4).
- **Resuelto para esta entrega.** No hay despliegue ni URL del proyecto: la evidencia es el repositorio accesible con instalación y verificación local. La herramienta de CI/CD sigue sin definir.

### Decisiones resueltas

Aceptadas por el usuario el 2026-12-26 para HU-02: un identificador no válido
responde `404` como uno inexistente; mover fuera de los extremos responde `409`;
la descripción de una lección no tiene máximo propio (solo la limita el cuerpo,
100 KiB); y el temario reutiliza las reglas de texto y el límite de 15 s de
HU-01.

### Contradicciones con lo acordado, para revisión

Resueltas el 2026-12-26 al actualizar el README y `AGENTS.md`: el «Sin temario»
del listado (KAN-2, criterio 11), la diferencia entre README §5 y KAN-2 (README
§5 recoge ahora los 11 criterios) y la redacción del criterio 7 de HU-01 (se
refiere al enlace a la formación original). Sigue abierta:

1. **[Resuelta el 2026-12-26] Datos que se envían a la IA.** El usuario decidió (1A): de cada
   lección completada, título, descripción (si la tiene) y título de su bloque, y de la
   formación nombre, tipo y categoría; nunca institución, URL, lecciones pendientes,
   fechas ni identificadores reales. README §2.5 y §5 lo reflejan.
