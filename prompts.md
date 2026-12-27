# Registro de prompts de Nivelia — Entrega Final

Este documento recoge **cuatro workflows representativos** del proyecto completo, uno por fase. No es un registro exhaustivo: el de las Entregas 1 y 2 (documentación y HU-01), con todos sus prompts por sección del README, se conserva sin cambios de contenido en [`docs/history/prompts-entregas-1-2.md`](docs/history/prompts-entregas-1-2.md).

## Índice

| Fase | Workflow | Historia | Fechas | Modelo | Commits de Git |
|---|---|---|---|---|---|
| [1. Preparación del entorno](#fase-1--preparación-del-entorno) | Makefile con `setup` y `start` | Tras HU-01 | 2026-12-05 | Sonnet 5.5 | `f4a09cb`, `1a7c3fa` |
| [2. Decisiones de producto y SDD](#fase-2--decisiones-de-producto-y-sdd) | De la historia a la especificación OpenSpec | HU-03 (KAN-7) | 2026-12-26 | Sonnet 5.5 | `f70b575` |
| [3. Revisión con correcciones y pruebas](#fase-3--revisión-con-correcciones-y-pruebas) | Revisión adversarial y regresiones | HU-02 (KAN-2) | 2026-12-26 | Sonnet 5.5 (orquestación) | `d6e0ca9` |
| [4. IA local con mediciones reales](#fase-4--ia-local-con-mediciones-reales) | Ollama en Docker y medición con el modelo real | HU-04 (KAN-12) | 2026-12-26 | Sonnet 5.5 | `d3e6173` |

## Cómo leer este registro

- **Herramienta.** En los cuatro workflows fue Claude Code, con el proyecto abierto en la raíz del repositorio. Las skills de OpenSpec, `adversarial-reviewer`, `/commit` y el MCP `atlassian` se indican donde intervinieron.
- **Modelo confirmado.** Sale de los metadatos de la sesión de Claude Code (campo `model` de cada respuesta en las transcripciones locales), no de memoria: en la sesión que cubre del 2026-11-24 al 2026-12-06 hubo respuestas de `claude-opus-5-5` hasta el 2026-11-25 y de `claude-sonnet-5-5` desde que el usuario ejecutó `/model` y eligió Sonnet 5.5 (2026-11-25); en la sesión del 2026-12-22 al 2026-12-27, todas las respuestas del agente principal son de `claude-sonnet-5-5`. **El modelo de los subagentes** (`adversarial-reviewer`) **no está confirmado**: no consta en esos metadatos y no se afirma.
- **Fechas.** Son las del equipo del usuario (UTC−5), como en el README y en los commits. Las transcripciones guardan UTC.
- **Transcripción o síntesis.** Cada prompt dice si es **transcripción literal** (copiado de la sesión sin cambios) o **síntesis** (varios prompts resumidos por quien redacta este registro, que no son un texto que el usuario escribió de una vez). Los resultados son lo que el agente informó en la sesión y lo que consta en el README, las specs y Git; donde se contrastaron con ellos, se indica.
- **Criterio humano.** Solo lo que el usuario dijo o decidió en sus mensajes. Nada se le atribuye por inferencia.
- **Comprobaciones manuales.** Solo las que el usuario declaró; el resto de la evidencia es automática o del agente y está marcado como tal.

---

## Fase 1 — Preparación del entorno

### Workflow 1 — Preparar y arrancar el proyecto con un Makefile

- **Herramienta:** Claude Code.
- **Modelo confirmado:** Sonnet 5.5 (`claude-sonnet-5-5`; sesión del 2026-12-05).
- **Fecha y commits:** 2026-12-05. `f4a09cb` (Makefile y documentación) y `1a7c3fa` (corrección del modelo y del estado en el registro anterior).
- **Contexto:** HU-01 estaba terminada y aprobada. Ya existían Docker Compose con dos bases PostgreSQL 18 (desarrollo en 5432 y pruebas en 5433), Prisma y los scripts de cada aplicación. Faltaba un camino único para que otra persona preparara el proyecto tras clonarlo y arrancara frontend y backend sin recordar los comandos.
- **Prompt (transcripción literal):**

```text
Crea un Makefile en la raíz con dos targets:

- setup: instala dependencias de backend y frontend con npm ci,
  prepara los .env sin sobrescribir los existentes, levanta PostgreSQL,
  genera Prisma y aplica las migraciones.
- start: levanta backend y frontend juntos usando sus scripts actuales.
  Ctrl+C debe detener ambos, sin detener PostgreSQL ni procesos ajenos.

Debe ser compatible con macOS, Linux y Windows vía WSL.
Revisa los comandos reales, actualiza el README y comprueba el flujo
en el entorno disponible. Indica las plataformas no verificadas.
No crees commits, hagas push ni abras PR.
```

- **Resultado (informado por el agente y contrastado con el README §1.4 y con Git):**
  - Creó el `Makefile` y documentó su uso en el README (§1.4). `make setup` instala con `npm ci`, crea los `.env` que faltan sin sobrescribir los existentes, levanta PostgreSQL, genera Prisma y aplica las migraciones de desarrollo y de pruebas. `make start` arranca ambas aplicaciones y `Ctrl+C` las detiene sin tocar PostgreSQL.
  - Corrigió un fallo inicial en el cierre de procesos. Lo comprobó en un clon aislado de `HEAD`, con otro proyecto de Compose y puertos alternativos (5460, 5461, 3011 y 5183), sin tocar los servicios del usuario: `make setup` completo y repetido (los `.env` se conservaron y no hubo migraciones pendientes), `make start` con ambos servidores respondiendo `200`, y `Ctrl+C` en un terminal real, `SIGTERM` a `make` y un puerto ocupado dejaron 0 procesos y 0 puertos del clon, con PostgreSQL en marcha.
  - No creó commits, no hizo push ni abrió PR.
- **Criterio humano:** el usuario pidió explícitamente que se declararan las plataformas no verificadas y que no se tocaran procesos ajenos. Comprobó él mismo `make start` y el cierre con `Ctrl+C` («funciona y PostgreSQL permanece activo») y aprobó el resultado. Después corrigió el modelo anotado en el registro («Sonet» → «Sonnet 5.5») y retiró de él la frase sobre su comprobación pendiente, y pidió el commit de esos cambios (de ahí `1a7c3fa`).
- **Limitaciones que se mantienen** (README §1.4): comprobado **solo en Linux** (GNU Make 4.3, bash 5.2, Docker Compose v5.6.0). **No verificados:** macOS (trae GNU Make 3.81 y bash 3.2; el Makefile evita funciones posteriores, pero no se ejecutó), Windows con WSL, ni `make start` con los puertos por defecto 3001 y 5173 (estaban ocupados por los servidores del usuario). En Windows hay que ejecutarlo dentro de WSL con el repositorio en su sistema de archivos.
- **Continuación:** HU-04 amplió este Makefile con `make ai-setup` y un paso `ai-up` no fatal dentro de `make start` (fase 4). Ese `Makefile` se verificó con Docker real en esa fase, no en esta.

---

## Fase 2 — Decisiones de producto y SDD

### Workflow 2 — De la historia de usuario a la especificación OpenSpec (HU-03)

- **Herramienta:** Claude Code, con el MCP `atlassian` (Jira, proyecto `KAN`) y las skills `openspec-propose` y `openspec-apply-change`.
- **Modelo confirmado:** Sonnet 5.5 (`claude-sonnet-5-5`; sesión del 2026-12-26).
- **Fecha y commits:** 2026-12-26. Implementación y cierre en `f70b575`; cambio archivado en `openspec/changes/archive/2026-12-26-hu-03-progress/`.
- **Contexto:** HU-02 (temario) estaba aprobada y archivada. El README §5 y el PRD (`docs/prd/`) describían HU-03 (marcar lecciones y ver el avance) con criterios generales. Había que convertirla en una historia de Jira con criterios verificables, decidir lo que cambia el comportamiento del usuario y especificarla con OpenSpec antes de escribir código.
- **Prompts (transcripción literal de tres mensajes consecutivos; la síntesis de lo que respondió el agente va después):**

```text
Prepara el borrador de HU-03 para Jira usando el PRD, el README
y las specs vigentes de Nivelia. Reutiliza lo acordado y lo que
HU-02 ya implementa.

Devuelve la historia, alcance, criterios de aceptación verificables
y hasta cuatro subtareas. Señala solo decisiones pendientes que
cambien el comportamiento del usuario.

No crees tickets, no edites archivos ni implementes todavía.
```

```text
Confirmo «Sin temario» cuando no hay lecciones, incluidos los bloques
vacíos, y próxima lección como texto sin enlace propio en el listado.

En el criterio 10, distingue un rechazo de la API de un resultado
incierto por pérdida de conexión o tiempo de espera. Reutiliza el
comportamiento de HU-02: aviso y opción de recargar, sin reintento
automático ni afirmar que el servidor no guardó.

Con esos ajustes, crea HU-03 y sus cuatro subtareas en KAN, bajo
la historia, comprobando antes que no existan duplicados. Déjalas
en «Tareas por hacer» y confirma las claves y la jerarquía.

No modifiques archivos ni empieces OpenSpec todavía.
```

```text
En KAN-7, aclara que los errores 5xx se tratan como resultado incierto,
igual que la pérdida de conexión o el tiempo de espera. No se afirma
que el cambio no se guardó; se ofrece recargar, sin reintento automático.
Conserva el tratamiento específico del 404 y verifica el ajuste.

Después usa /openspec-propose hu-03-progress para generar los cuatro
artefactos juntos, basándote en KAN-7 y las specs vigentes. Autorizo
generarlos en una sola pasada. Valida y detente para revisión antes
de implementar. Señala solo bloqueos o decisiones de producto nuevas.
No hagas commits.
```

- **Resultado (informado por el agente y contrastado con Jira, README §2.6 y OpenSpec):**
  - **Borrador y Jira.** El agente leyó el README, el PRD y las specs, y devolvió la historia («Como persona que retoma una formación…»), el alcance, 12 criterios y las subtareas. Tras los ajustes del usuario creó **KAN-7** y sus subtareas **KAN-8 a KAN-11** (antes buscó duplicados: solo existían KAN-2 a KAN-6), dividió el criterio 10 en dos (rechazo y `404` frente a resultado incierto) y la historia quedó con **13 criterios**. Jira conserva ese texto (`docs/backlog/hu-03-marcar-lecciones-y-avance.md`).
  - **5xx.** El agente había redactado el 5xx como «error de la API» y avisó de que podía tratarse como incierto; el usuario lo decidió (tercer prompt). El agente editó KAN-7, y también las descripciones de KAN-8 y KAN-10, que repetían la regla anterior; lo declaró como fuera de lo pedido y ofreció revertirlo.
  - **OpenSpec.** Generó los cuatro artefactos de `hu-03-progress` en una pasada y `openspec validate hu-03-progress --strict` dio «valid». Capacidades nuevas `progress` y `progress-ui`; modificadas `formation-registry`, `syllabus`, `syllabus-ui` y `formation-registry-ui`. El diseño fijó una columna `completed_at` con migración aditiva, `PUT /lessons/{id}/completion` con `{completed}` y una única función pura de cálculo (`summarizeProgress`) compartida por el listado y el detalle. 24 tareas en 6 grupos (KAN-9: grupos 1–3; KAN-10: 4–5; KAN-11: 6).
  - **Tres supuestos de producto** que el agente anotó en la propuesta: el detalle muestra porcentaje y barra (sin el recuento «4 de 10»); la API expone `completed` pero no la fecha; `POST /formations` no devuelve avance. También avisó de que HU-03 **contradecía dos specs vigentes de HU-02** (`syllabus-ui` y `formation-registry-ui`) y las modificó de forma expresa en los deltas, adaptando —no borrando— las pruebas que las comprobaban.
  - **Después de la especificación** (mensajes posteriores, misma sesión): el usuario aceptó los tres supuestos y pidió que el control de marcado incluyera en su nombre accesible el texto visible y la lección, con `aria-pressed` y prueba de Intro y Espacio; el agente generó la migración `add_lesson_completed_at` **sin aplicarla**, el usuario revisó el SQL y lo aprobó, y se implementó el backend, el frontend y las pruebas. El control quedó como un `button` con `aria-pressed` y `aria-label` «Completada: {título}».
- **Criterio humano:** decidió que «Sin temario» incluye los bloques vacíos y que la próxima lección en el listado es texto sin enlace; exigió distinguir un rechazo de la API de un resultado incierto y que no se afirme que el servidor no guardó; fijó que los 5xx son resultado incierto; aceptó los tres supuestos; y pidió un nombre accesible que incluyera el texto visible. Revisó y aprobó el SQL de la migración antes de aplicarla. Autorizó expresamente generar los cuatro artefactos en una pasada y se reservó la revisión antes de implementar.
- **Cierre y evidencia** (README §2.6, «Verificación de HU-03»): el usuario comprobó a mano marcar y desmarcar, la próxima lección, la persistencia tras F5, el 100 %, la coincidencia entre detalle y listado, y Intro y Espacio, y todo funcionó. Pidió una revisión adversarial de solo lectura, que **no halló incumplimientos** de los 13 criterios y señaló cinco puntos menores; el usuario pidió corregir solo dos (el cliente rechaza avances incoherentes, `parseProgress`; y la redacción de `AGENTS.md` sobre el alcance de las verificaciones) y los otros quedaron documentados. Aprobó HU-03 con esas limitaciones; KAN-7 a KAN-11 pasaron a «Completado».
- **Limitaciones que se mantienen:**
  - **No** comprobó a mano «Sin temario», el recálculo al borrar, el aviso de resultado incierto ni el límite de 15 s: solo tienen pruebas automáticas.
  - La comprobación manual fue **anterior** a la corrección de `parseProgress` y no se repitió (el backend no cambió).
  - Hallazgos de la revisión sin cambios: todo 4xx distinto de 404 se trata como rechazo (lo pide el criterio 10); la lectura anidada de `findAll`/`findOne` sin transacción **no se comprobó** contra Prisma 7.10.1; y las pruebas de carrera del marcado no cubren el orden entre sus dos pasos.
  - «Probada con pruebas automáticas» no significa que cada criterio tenga prueba en todas las capas (README §2.6).

---

## Fase 3 — Revisión con correcciones y pruebas

### Workflow 3 — Revisión adversarial de HU-02 y corrección con pruebas de regresión

- **Herramienta:** Claude Code, con el subagente de solo lectura `adversarial-reviewer` (definido en `.claude/agents/`).
- **Modelo confirmado:** Sonnet 5.5 (`claude-sonnet-5-5`) para el agente principal; **el modelo del subagente revisor no está confirmado**.
- **Fecha y commits:** 2026-12-26. Todo el trabajo de HU-02 se guardó en `d6e0ca9`; cambio archivado en `openspec/changes/archive/2026-12-26-hu-02-syllabus/`.
- **Contexto:** HU-02 (organizar el temario en bloques y lecciones, KAN-2 con 11 criterios) estaba implementada y con su recorrido manual completado por el usuario. Antes del cierre se quiso contrastarla de forma hostil con los criterios y las specs, y corregir lo que se confirmara con pruebas que fallaran antes del arreglo.
- **Prompts (transcripción literal de dos mensajes consecutivos):**

```text
Usa adversarial-reviewer para revisar hu-02-syllabus contra los
11 criterios de KAN-2 y las specs del cambio. Solo lectura:
prioriza fallos reales, regresiones y criterios sin evidencia.

Comprueba también si los requisitos de teclado ya escritos en
syllabus-ui y probados permiten resolver la nota pendiente del PRD.
No afirmes compatibilidad con lectores de pantalla ni conformidad
de accesibilidad que no se haya verificado.

Reutiliza resultados recientes; ejecuta pruebas adicionales solo
si un hallazgo lo requiere. No modifiques archivos, Jira ni commits.
```

```text
Reproduce los dos posibles fallos con pruebas de regresión:
mover mientras se borra un elemento y abrir otro formulario durante
un guardado pendiente. Si se confirman, corrígelos y verifica que no
haya 500 ni pérdida de datos escritos en otro formulario.

Corrige «diez» por «once» en proposal.md y ajusta la tarea 6.3 para
que refleje exactamente mi comprobación manual. Para el foco,
respeta D8; no cambies el diseño solo para hacerlo coincidir con
el código.

No amplíes el requisito de teclado: registra lo probado y conserva
las limitaciones. Aclara que la comparación OpenAPI–README detecta
desalineación documental, mientras las pruebas de comportamiento
verifican las respuestas reales.

Ejecuta las pruebas afectadas y las comprobaciones necesarias,
sin repetir suites por rutina. Resume los resultados. No cambies
Jira, no archives y no hagas commits.
```

- **Resultado del revisor** (leyó código, specs y pruebas; **no ejecutó nada**; sin bloqueantes): dos **sospechas de fallo real** no ejecutadas, que el usuario eligió reproducir:
  1. `moveBlock` y `moveLesson` podían devolver **500** si otra petición borraba el elemento o su vecino durante el movimiento (el error `P2025` de Prisma solo se traducía en editar y eliminar).
  2. Un formulario abierto durante un guardado pendiente se **cerraba** al terminar el guardado anterior, y se perdía lo escrito.

  Además señaló: el foco tras eliminar no seguía D8 del diseño; la tarea 6.3 estaba marcada `[x]` sin haberse hecho como estaba escrita (5 bloques y 20 lecciones y teclado); `proposal.md` decía «diez» criterios y son 11; el criterio 10 (solo dos niveles) tenía evidencia solo por ausencia; y el test OpenAPI–README es circular (detecta deriva documental, no que las respuestas reales sean correctas).
- **Resultado de las correcciones** (informado por el agente en la sesión):
  - **Fallo 1 reproducido:** cuatro pruebas deterministas devolvían 500, simulando que otra conexión borraba el vecino o el propio elemento justo después de la lectura. Corrección: `P2025` se traduce a `404` con la transacción revertida entera (sin posiciones intermedias). **Siete pruebas** en `backend/test/syllabus-races.e2e-spec.ts`. Las tres con peticiones realmente simultáneas **pasaban antes y después** (la ventana es demasiado estrecha para alcanzarla por tiempo natural): solo la simulación determinista demuestra el fallo. El agente descartó un caso que él mismo había imaginado (borrar el bloque durante el movimiento de una lección), porque el borrado espera al bloqueo.
  - **Fallo 2 reproducido y corregido:** con una operación en curso, abrir un formulario o una confirmación se ignora y los botones son `aria-disabled`; terminar una operación solo cierra el formulario que la lanzó si sigue abierto. **Cuatro pruebas nuevas**, de las que se comprobó que fallan si se revierte cada parte del arreglo.
  - **Foco (D8)** tras eliminar: ahora va al encabezado del bloque tras eliminar una lección y al nombre de la formación tras eliminar un bloque; se adaptaron las dos pruebas que fijaban el comportamiento anterior. D8 no se tocó.
  - **Documentación:** «diez» → «once» en `proposal.md`; la tarea 6.3 refleja exactamente la comprobación manual; el teclado queda registrado en README §2.6 sin ampliar requisitos; y `AGENTS.md`, el comentario de `openapi.e2e-spec.ts` y `design.md` D5 aclaran que la comparación OpenAPI–README detecta desalineación documental. El agente añadió además a D4 que un movimiento cuyo elemento o vecino se borra responde `404`, por ser consecuencia del arreglo, y lo señaló como la única edición de diseño.
  - **Ejecutado en esa pasada:** backend `syllabus-races`, `syllabus-reorder` y `syllabus-delete`: 73 de 73; contrato OpenAPI–README: 4 de 4; Vitest de `features/syllabus`: 129 de 129; Playwright `syllabus.spec.ts`: 10 de 10; build, lint, `format:check` y `tsc` de ambas aplicaciones sin errores. **No** repitió las suites completas.
- **Criterio humano:** el usuario declaró su recorrido manual con exactitud (crear, editar y eliminar bloques y lecciones; reordenar y conservar el orden tras recargar; cancelar borrados; crear solo con teclado) y prohibió afirmar que probó 5 bloques y 20 lecciones o «no encontrada». Aceptó `404` para identificadores inválidos, `409` al reordenar fuera de los extremos, la descripción sin máximo propio y la reutilización del límite de 15 s y de las reglas de texto de HU-01. Al revisar los hallazgos decidió **reproducir antes de corregir**, mandó respetar D8 «sin cambiar el diseño solo para hacerlo coincidir con el código», rechazó ampliar el requisito de teclado y pidió no repetir suites por rutina. Aprobó HU-02 con las limitaciones documentadas; KAN-2 a KAN-6 pasaron a «Completado».
- **Limitaciones que se mantienen** (README §2.6, «Verificación de HU-02»):
  - **El usuario no repitió la comprobación manual después de las correcciones** de esta revisión, y nunca probó 5 bloques y 20 lecciones ni «no encontrada».
  - Teclado: propiedades del DOM y foco simulado en jsdom, un caso de Playwright y su alta con teclado; **sin Tab real** para editar, reordenar ni eliminar. **Sin lectores de pantalla y sin declaración de conformidad de accesibilidad.**
  - Criterio 10 (solo dos niveles): evidencia por ausencia de acciones y rechazo de campos extra; no demostrable de otra forma.
  - El test OpenAPI–README no verifica respuestas reales; lo hacen las pruebas de comportamiento. La API falsa de Vitest no modela concurrencia ni validación del backend.
  - Los tres casos de carrera con peticiones simultáneas reales no reproducían el fallo; la corrección se demuestra solo con la simulación.
  - Queda como sospecha de bajo impacto, sin corregir, que `findOne` lee con `include` anidado sin transacción.

---

## Fase 4 — IA local con mediciones reales

### Workflow 4 — Sugerencias con Ollama local: del diseño a la medición con el modelo real (HU-04)

- **Herramienta:** Claude Code, con el MCP `atlassian`, las skills de OpenSpec, Docker Compose y el `adversarial-reviewer`. Proveedor de IA: **Ollama 0.40.26** en Docker (solo CPU) con el modelo **`qwen3:1.7b-q4_K_M`**. Esto último lo decidió el usuario; el agente solo comprobó el identificador exacto.
- **Modelo confirmado (del agente que desarrolló):** Sonnet 5.5 (`claude-sonnet-5-5`; sesión del 2026-12-26). El modelo `qwen3:1.7b-q4_K_M` es el **proveedor del producto**, no el asistente de código.
- **Fecha y commits:** 2026-12-26. `d3e6173` (código, pruebas, configuración, documentación y OpenSpec); cambio archivado en `openspec/changes/archive/2026-12-26-hu-04-suggestions/`. La instantánea de Jira de la historia está en `ab71b6c` (`docs/backlog/`).
- **Contexto:** HU-04 (KAN-12 y subtareas KAN-13 a KAN-16) pedía sugerir proyectos de práctica a partir de las lecciones completadas. El usuario había decidido en rondas anteriores (opciones 1A, 2B y 3C del borrador) qué datos se envían a la IA, el contenido de una sugerencia y que una respuesta inválida se descarta entera, sin reintentos automáticos. Quedaban abiertos el proveedor, el modelo y los valores de espera y límite. **Para cerrar HU-04 se exigía comprobar el flujo con un proveedor real** (las pruebas con IA simulada no lo sustituyen).
- **Prompts (SÍNTESIS, no transcripción).** Resume cinco mensajes del usuario, en orden; las frases entre comillas están copiadas literalmente de ellos:

```text
[Mensaje 1 — elección del proveedor y diseño]
Elijo Ollama local en Docker para HU-04. Qwen3 1.7B cuantizado como candidato
inicial; comprueba el identificador exacto. Servicio Ollama en Compose, solo
local y con volumen persistente. «make ai-setup» prepara Ollama y descarga el
modelo si falta; «make start» «conserva el arranque actual y levanta Ollama ya
preparado, sin descargar modelos» y «No debe fallar toda Nivelia si la IA no
está lista». «Primera verificación en CPU; aceleración GPU fuera de esta
entrega.» Genera los cuatro artefactos de OpenSpec juntos, documenta los
requisitos estimados «como no verificados hasta medirlos», propón valores de
espera y límite. «No descargues modelos, no hagas llamadas reales ni commits.»

[Mensaje 2 — valores y ajustes]
Acepto los valores iniciales: qwen3:1.7b-q4_K_M, 90 s en backend, 100 s en
navegador y 10 peticiones por hora, globales y en memoria; el aviso habla de
peticiones y documenta que reiniciar borra el contador; una generación
simultánea; perfil «ai»; pruebas sin red con un Ollama falso. Ajustes: comprueba si el 11434
está ocupado y usa 11435 «sin detener mi Ollama existente»; tope inicial de 12 000
caracteres, configurable, sin recortar; retira las sugerencias visibles al
cambiar el temario o el marcado. Verifica licencia y contexto/razonamiento en
documentación oficial. «Detente antes de descargar el modelo o hacer
generaciones reales.»

[Mensaje 3 — correcciones y autorización de la primera tanda real]
Corrige con pruebas: AI_BASE_URL «solo puede apuntar a direcciones loopback
explícitas» y no sigue redirecciones; antes de devolver las ideas comprueba que
las lecciones citadas siguen existiendo y completadas y que su contenido no
cambió. Después autorizo «descargar la imagen de Ollama y el modelo acordado
mediante make ai-setup, sin tocar mi Ollama del 11434 ni mis servidores», y
«hasta tres generaciones reales con datos sintéticos»: una pequeña, otra cercana
al máximo y una con caracteres variados. Comprueba estructura, citas, español,
utilidad, tiempo y memoria; verifica think:false; busca señales de truncamiento;
«no declares que caracteres equivalen a tokens». Prueba arranque y apagado con
Docker real. «Si la prueba falla, informa del motivo antes de cambiar modelo,
límites o contrato.»

[Mensaje 4 — esperas y exclusividad]
Mantén el modelo y el máximo de 12 000 caracteres. Acepto AI_TIMEOUT_MS=300000 y
VITE_AI_TIMEOUT_MS=315000 «como valores iniciales, documentando la espera real
observada en CPU». Comprueba qué ocurre al agotarse la espera y evita solapar
generaciones reales; «no afirmes que cancelar HTTP detiene el modelo sin
verificarlo». Autorizo una generación real adicional con la misma entrada
cercana al máximo.

[Mensaje 5 — salida breve y verificación de la cancelación]
Mantén el modelo y las esperas. «Optimiza la generación para pedir una sola idea
breve» y «nunca muestres una respuesta truncada o incompleta». Autorizo como
máximo dos generaciones reales más: una para comprobar directamente, sin un
proxy, qué ocurre al cancelar la petición a Ollama, y otra por el backend con la
entrada cercana al máximo y salida breve. «No liberes la exclusividad suponiendo
que cancelar HTTP detuvo Ollama»; «no hagas más rondas de pruebas reales ni
cambies modelo, límites o esperas sin consultarme».
```

- **Resultado (README §2.6 «Comprobación con el modelo real», contrastado en esta redacción):**
  - **Entorno.** Se descargaron la imagen `ollama/ollama:0.40.26` y el modelo con `make ai-setup` (≈47 min a ~1,5 MB/s, según la red). Equipo de 8 núcleos y 31 GiB de RAM, solo CPU. No se tocaron el Ollama del usuario (11434, 0.34.0) ni sus servidores (3001 y 5173). **Disco:** imagen 8,65 GB (los 3,5 GB que se estimaron eran el tamaño comprimido) y modelos 1,3 GB. **Memoria del contenedor:** 267 MiB en reposo; 2,5 a 3,2 GiB con el modelo cargado.
  - **Seis generaciones reales**, todas con datos sintéticos. La entrada pequeña (654 caracteres) tardó **78,6 s** y la de caracteres variados (1 749 caracteres, con emoji, CJK, árabe y código), **67,6 s**, ambas con `200` y 3 ideas. La cercana al máximo (**11 898** de 12 000 caracteres) dio `502` a los **90,8 s** (con la espera inicial de 90 s) y Ollama terminó a los **242,8 s**: **90 s no bastaban**. Con las esperas nuevas (300 s), la misma entrada dio `502` a los **300,4 s** y Ollama terminó a los **334,9 s** (**38 % más** que la anterior; modelo en frío y máquina más lenta). **Pidiendo una sola idea breve:** **175,3 s** con `200` (lectura del *prompt* 130,7 s y generación de 118 tokens en 44,5 s; una sola muestra, y no toda la mejora se puede atribuir a la optimización). La **lectura del *prompt*** (~75 % del tiempo) es el suelo que no cambia con esa optimización.
  - **Estructura, citas e idioma.** Las respuestas que se pudieron validar (la 1, la 3, la 4 —validada después fuera del backend porque este ya había respondido `502`— y la 6) tenían estructura válida, citas reales y sin repetidas, y estaban en español. **La 2 no se pudo validar:** solo se guardaron sus métricas.
  - **Truncamiento y `think: false`.** `truncated = 0` en todas (hasta 45 % del contexto de 8 192 tokens). Ninguna respuesta trajo `message.thinking`; **no se comparó con la misma petición sin `think`**, así que no se atribuye al parámetro.
  - **Cancelación.** Directo a Ollama (sin proxy), cancelar con 100 tokens ya generados hizo que Ollama registrara `cancel task` y `stop processing`, no generara más y bajara su CPU a 0 % en ~5 s (una muestra, en generación, versión 0.40.26).
  - **Errores reales.** Con un modelo inexistente Ollama 0.40.26 responde `404` y el backend `503`; con el contenedor parado, `ECONNREFUSED` y `503`; en ambos casos `GET /formations` sigue en `200`.
  - **Docker real.** `make ai-setup` repetido no descarga; `docker compose --profile ai stop ollama` lo para sin tocar nada más; `make ai-up` lo levanta sano en 5,9 s; `make start` en una copia aislada (puertos 3101 y 5273) levantó Ollama sin detenerlo al salir; `docker compose down` **sin** el perfil **no** lo detiene.
  - **Verificación final del código** (una sola ejecución, sin generaciones reales; registrada en AGENTS.md y README): backend 431 pruebas unitarias y 671 e2e; Vitest 831; Playwright 44; lint, formato y compilación sin errores; `openspec validate --specs --strict` 9/9.
  - **Correcciones tras la revisión adversarial** (a petición del usuario antes del grupo 6): `AI_BASE_URL` solo acepta loopback y no sigue redirecciones; si las lecciones citadas cambian durante la generación se descarta la respuesta (`409 CONTENT_CHANGED`). Esto se hizo con pruebas, sin generaciones reales.
- **Criterio humano:**
  - **Decidió:** el proveedor (Ollama local en Docker, CPU), el modelo (`qwen3:1.7b-q4_K_M`), el tope de 12 000 caracteres, las esperas de **300 s y 315 s** aun sabiendo que 300 s no bastó en una de las ejecuciones con tres ideas, el puerto 11435 para no tocar su Ollama, y que `make start` no descargue ni falle sin la IA.
  - **Controló el coste y el riesgo:** autorizó cada tanda de generaciones por separado y con un máximo (tres, una y dos), prohibió más rondas y cambios de modelo, límites o esperas sin consulta, y exigió no afirmar que cancelar HTTP detiene el modelo sin verificarlo.
  - **Comprobó a mano solo esto:** en su navegador, con la IA real, recibió **una idea en español** con descripción, resultado esperado y lecciones citadas, y **al pulsar F5 desapareció**. **No** comprobó a mano la retirada al cambiar el marcado ni ningún otro caso, y no se anotó cuánto tardó. Aceptó la evidencia automática para lo demás.
  - **Aceptó explícitamente** la calidad básica del modelo para una entrega local de un solo usuario y **documentar como limitación** que la cancelación durante la lectura del *prompt* no está comprobada y que la exclusividad no está garantizada tras un timeout. Aprobó HU-04 el 2026-12-26 con esa evidencia; la aprobación consta en un comentario de KAN-12 y KAN-12 a KAN-16 pasaron a «Completado».
- **Limitaciones que se mantienen** (README §2.6, «Cierre de HU-04»):
  - **Exclusividad:** el backend libera el bloqueo al agotarse la espera; solo se verificó que Ollama se detiene al cancelar **durante la generación**, no durante la lectura del *prompt* ni en otras versiones. **No hay una señal fiable de «Ollama ocupado» y no se implementó ninguna salvaguarda.**
  - **Espera:** la real fue de 67,6 a 334,9 s; 300 s no bastó siempre con tres ideas. `AI_TIMEOUT_MS` por encima de 300000 no tiene efecto (`fetch` abandona a los ~300 s). `VITE_AI_TIMEOUT_MS` debe superar a `AI_TIMEOUT_MS`.
  - **Calidad:** ideas utilizables pero genéricas con un modelo de 1,7B; seis generaciones, una máquina y datos sintéticos no permiten estimar la tasa de respuestas inválidas ni la latencia en general. No se probó qué hace Ollama si el texto supera el contexto de 8 192 tokens ni que 12 000 caracteres quepan siempre con otra densidad de texto.
  - **Límite:** 10 peticiones por hora, global y en memoria; reiniciar el backend lo borra, y no se probó con el modelo real. La generación en curso no se puede cancelar desde el navegador.
  - **Pruebas:** solo Chromium, sin lectores de pantalla ni declaración de conformidad de accesibilidad. Hallazgos 3, 5, 6, 7, 9, 10 y 11 de la revisión adversarial, aceptados sin cambios (ninguno incumple un criterio, supone pérdida de datos ni expone información).

---

## Trazabilidad con el repositorio

Cada workflow se contrastó con estos documentos y commits:

| Workflow | Documentos | Commit |
|---|---|---|
| 1. Makefile | `readme.md` §1.4; `Makefile`; registro histórico, «Prompt 2 — Preparación y arranque local con Makefile» | `f4a09cb`, `1a7c3fa` |
| 2. HU-03: producto y SDD | `docs/backlog/hu-03-marcar-lecciones-y-avance.md` (KAN-7 a KAN-11); `openspec/specs/progress/`, `progress-ui/`; `openspec/changes/archive/2026-12-26-hu-03-progress/`; README §2.6 | `f70b575` |
| 3. HU-02: revisión y regresiones | `docs/backlog/hu-02-organizar-el-temario.md`; `backend/test/syllabus-races.e2e-spec.ts`; `openspec/changes/archive/2026-12-26-hu-02-syllabus/`; README §2.6 | `d6e0ca9` |
| 4. HU-04: IA local | `docs/backlog/hu-04-sugerencias-de-proyectos.md`; `openspec/specs/suggestions/`, `suggestions-ui/`, `local-ai/`; `openspec/changes/archive/2026-12-26-hu-04-suggestions/`; README §2.6 | `d3e6173`, `ab71b6c` |

## Limitaciones de este registro

- Es una **selección**: cuatro workflows de un proyecto con muchos más. El resto de los prompts de las Entregas 1 y 2 está en [`docs/history/prompts-entregas-1-2.md`](docs/history/prompts-entregas-1-2.md); los de HU-02 a HU-04 que no están aquí no se registran.
- Los resultados son lo que el agente informó en la sesión y lo que consta en la documentación; **solo se volvieron a ejecutar pruebas cuando el propio workflow lo indica**. Este documento no las ha repetido.
- El modelo de los subagentes (`adversarial-reviewer`) no está confirmado.
- La comprobación manual del usuario se limita a lo que cada workflow dice que declaró.
