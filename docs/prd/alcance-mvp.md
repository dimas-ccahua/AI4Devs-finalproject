# Alcance del MVP de Nivelia

Documento de referencia del alcance. No es el PRD completo: recoge qué
problema resuelve Nivelia, para quién, qué incluye el MVP y qué queda fuera,
sin diseño técnico.

- **Fecha:** 2026-12-21. Actualizado el 2026-12-26 con el estado de HU-02, de HU-03 y de HU-04.
- **Fuentes:** `readme.md` (alcance general, §1, §3.2, §5) y la historia
  [KAN-2](https://technanobig.atlassian.net/browse/KAN-2) y
  [KAN-7](https://technanobig.atlassian.net/browse/KAN-7) de Jira
  (delimitación de HU-02 y de HU-03; sus criterios no se repiten aquí). Para el estado de HU-01, el README
  §2.6 y las specs de `openspec/specs/`.
- **Etiquetas:** se conservan las del README. **[Acordado]** es una decisión
  tomada; **[Propuesta]** está pendiente de validar; **[Pendiente]** es una
  decisión o dato que nadie ha cerrado. Lo que no está documentado se
  indica como tal y no se rellena.

## 1. Problema

Quien estudia por su cuenta suele tener formaciones repartidas entre varias
plataformas e instituciones (un programa especializado, cursos de Udemy o
Udacity, listas de YouTube, una ruta de autoestudio creada con una IA).
Cada plataforma muestra su propio progreso, algunas no muestran ninguno y
no existe una vista común. Por eso es fácil perder el hilo, no saber por
dónde continuar y acumular teoría sin aplicarla. (README §1.1)

## 2. Usuarios

- **Usuario objetivo:** personas que aprenden de forma autónoma y siguen a
  la vez varias formaciones de distinto tipo (cursos, programas
  especializados, diplomados, maestrías, doctorados o rutas de autoestudio)
  en plataformas o instituciones diferentes. (README §1.1)
- **Contexto de la demo [Acordado]:** local, un solo usuario y sin inicio de
  sesión. (README §2.5)

## 3. Propuesta de valor

Tres verbos del README §1.1:

- **Organizar:** reunir todas las formaciones en «Mis formaciones», sin
  importar dónde se sigan.
- **Retomar:** mostrar el avance de cada formación y la próxima lección
  pendiente.
- **Aplicar:** sugerir proyectos de práctica y explicar qué lecciones
  completadas respaldan cada sugerencia.

## 4. Alcance del MVP [Acordado]

Cuatro funcionalidades imprescindibles (README §1.2). El estado es el del
repositorio a esta fecha.

### 4.1 Implementado: HU-01, registrar y consultar formaciones

- Alta con `name` y `type` obligatorios; `category`, `institution` y `url`
  opcionales. Una formación puede guardarse sin temario.
- Listado «Mis formaciones», con estado vacío, enlace a la URL original en
  pestaña nueva. La etiqueta «Sin temario» que mostraba en la Entrega 2 se
  retiró en HU-02 (KAN-2, criterio 11).
- Persistencia tras recargar.

Evidencia: specs `formation-registry` y `formation-registry-ui`, y las
pruebas que registra README §2.6 (ejecutadas el 2026-12-03). El README
declara también pendientes de NIV-6, comprobación solo con Chromium, sin
lectores de pantalla y sin despliegue.

### 4.2 HU-02, HU-03 y HU-04 implementadas y aprobadas

**HU-02, organizar el temario** (delimitada por KAN-2). **Implementada,
probada con pruebas automáticas y comprobada manualmente por el usuario el
2026-12-26** (crear, editar y eliminar bloques y lecciones; reordenar y conservar
el orden tras recargar; cancelar borrados; crear solo con teclado). **No se
probó manualmente** un temario de 5 bloques y 20 lecciones ni el caso «no
encontrada». Esa comprobación fue anterior a las correcciones de la revisión adversarial y
no se ha repetido. **El usuario aprobó HU-02 el
2026-12-26** con la evidencia y las limitaciones documentadas, y KAN-2 y sus
subtareas están «Completado» en Jira. Entra:

- Detalle de formación, al que se llega desde un enlace en el nombre, en
  «Mis formaciones». Muestra el nombre y el temario, o un estado vacío con
  «Añadir bloque».
- Alta, edición, borrado con confirmación y reordenación (Subir y Bajar) de
  bloques y lecciones. Al borrar un bloque se borran sus lecciones; al borrar
  una lección, solo esa.
- Dos niveles: bloque → lección. Los subtítulos internos van en la
  descripción de la lección.
- Títulos obligatorios, de 1 a 200 caracteres.

**HU-03, marcar lecciones y consultar el avance** (delimitada por KAN-7).
**Implementada, probada con pruebas automáticas y comprobada manualmente por
el usuario (2026-12-26: marcar y desmarcar, próxima lección, persistencia tras
F5, 100 %, coincidencia entre detalle y listado, y Intro y Espacio; no probó
«Sin temario», el recálculo al borrar ni el aviso de resultado incierto);
aprobada por él el 2026-12-26 con las limitaciones documentadas (KAN-7 y sus subtareas están «Completado» en Jira).** Entra: marcar y
desmarcar lecciones en el detalle (desmarcar sin confirmación); avance =
completadas / total, en porcentaje entero redondeado hacia abajo; «Sin
temario» si no hay lecciones (también con solo bloques vacíos); próxima lección
pendiente según el orden, con el título de su bloque; visible en el listado
(como texto, sin enlace propio) y en el detalle. Si falla la conexión, se agota
el tiempo o la API responde con un 5xx, se avisa de que no se sabe si el cambio
se guardó, sin afirmar que no se guardó. Fuera: fecha de completado visible,
historial y estadísticas, marcar un bloque entero y sincronizar el progreso.

**HU-04, sugerencias de proyectos con IA** (delimitada por KAN-12).
**Implementada y probada con pruebas simuladas** (IA simulada y un Ollama falso);
**comprobada con el modelo real el 2026-12-26** (seis generaciones sintéticas, README
§2.6) **con un hallazgo: los 90 s de espera iniciales resultaron insuficientes en CPU; con los 300 s acordados
(315 s en el navegador), la misma entrada tardó 243 s y en otra ejecución 335 s (175 s pidiendo una sola idea breve, una muestra)**. El usuario la
comprobó a mano solo en parte (recibió una idea en español con descripción, resultado esperado y
lecciones citadas, y F5 la retiró) y **la aprobó el 2026-12-26 para la entrega local** con la
evidencia y las limitaciones documentadas (README §2.6); KAN-12 a KAN-16 están «Completado» en
Jira. **Limitación aceptada:** la cancelación durante la lectura del *prompt* no está comprobada y
la exclusividad no está garantizada tras un timeout. De una a tres ideas por petición (a la IA se le pide una sola idea breve; título, descripción breve,
resultado esperado y las lecciones completadas que la respaldan) y el aviso de que
completar lecciones no demuestra dominio. Sin lecciones completadas no se llama a la
IA. Si la IA falla, o responde algo inválido (se descarta entera), hay un error con
reintento manual. Las sugerencias no se guardan y se retiran si cambia el temario o
el marcado. La IA es **Ollama local en Docker** (modelo candidato `qwen3:1.7b-q4_K_M`),
con un límite de 10 peticiones de generación por hora (globales y en memoria) y un
tope de 12 000 caracteres de contenido enviado; sin Ollama, solo las sugerencias
quedan indisponibles. Esos valores son iniciales; la medida con el modelo real (memoria 2,7 a 3,2 GiB, disco ≈10 GB, 67 a 335 s por petición) está en README §2.6. Fuera: GPU,
historial, varias formaciones, reintentos automáticos y proveedores en la nube.

El cambio de OpenSpec de HU-02 está archivado en
`openspec/changes/archive/2026-12-26-hu-02-syllabus/` y sincronizado con las specs
vigentes (`syllabus`, `syllabus-ui`, `formation-registry` y
`formation-registry-ui`); su contrato está en README §4. El cambio de HU-03
está archivado en `openspec/changes/archive/2026-12-26-hu-03-progress/` y
sincronizado con las specs vigentes (`progress`, `progress-ui`, `formation-registry`,
`syllabus`, `syllabus-ui` y `formation-registry-ui`); su contrato también está en
README §4. El cambio de HU-04 está archivado en
`openspec/changes/archive/2026-12-26-hu-04-suggestions/` y sincronizado con las specs vigentes
(`suggestions`, `suggestions-ui`, `local-ai`, `syllabus-ui` y `progress-ui`); su contrato
**[Acordado]** está en README §4.

## 5. Fuera de alcance

### 5.1 Fuera de HU-02 (KAN-2)

Estas exclusiones delimitan la historia. **No** implican, por sí solas, que
queden fuera del MVP.

| Fuera de HU-02 | Dónde va o en qué estado queda |
|---|---|
| Marcar lecciones y calcular el avance | HU-03 (implementada y aprobada) |
| Sugerencias con IA | HU-04 |
| Pegar un índice en texto | Opcional en el README; ver decisiones pendientes |
| Mover lecciones entre bloques | Sin destino documentado; ver decisiones pendientes |
| Editar o borrar la formación | Sin destino documentado; ver decisiones pendientes |

### 5.2 Fuera del MVP [Acordado] (README §1.2)

- Importación automática desde URL.
- Acceso a contenido que requiera iniciar sesión en la plataforma de origen.
- Extensión de navegador.
- Sincronización del progreso con las plataformas.
- Generación de cursos completos con IA.
- Registro de costos de las formaciones.

Otras exclusiones documentadas en el README:

- Jerarquías académicas adicionales (semestre → asignatura → unidad). Las
  maestrías y los doctorados se pueden registrar, pero con la estructura de
  dos niveles.
- Historial de sugerencias y sugerencias que combinan varias formaciones
  (README §5, HU-04).
- Catálogos o entidades propias para categoría e institución: texto libre en
  el MVP **[Propuesta]** (README §3.2).
- Autenticación, cuentas y uso compartido: se evaluarán antes de habilitarlos
  (README §2.5).

**Motivos documentados.** El README da motivo de muy pocas decisiones: la
edición manual de HU-02 basta para el MVP, por eso pegar un índice no es
imprescindible (§1.2); y las peticiones de IA se limitan «para controlar el
abuso y los costos» (§2.5). Para el resto de exclusiones, **el README no
documenta el motivo** y aquí no se inventa.

## 6. Contradicciones y decisiones pendientes

### Contradicciones entre fuentes

Revisadas el 2026-12-21 tras alinear README y `AGENTS.md`, y actualizadas el
2026-12-26 al cerrar la implementación de HU-02.

1. **Criterios de HU-02: README §5 y KAN-2. Resuelta.** README §5 recoge ahora
   los 11 criterios de KAN-2 en lugar de los siete de la Entrega 1, y el
   resumen de README §1.2 coincide con ellos.
2. **Contenido del detalle. Resuelta.** README §1.3 y §1.2 indican ahora que
   el detalle se entrega por fases: HU-02 aporta nombre y temario; HU-03 (ya
   implementada) el avance y la próxima lección; HU-04 añade las sugerencias (implementada, comprobada con Ollama real y aprobada para la demo local).
3. **Instrucciones del repositorio. Resuelta.** `AGENTS.md` identifica `KAN`
   y `final-project-dg` como vigentes para la Entrega Final, conserva `NIV`
   y `feature/entrega-2-dg` como históricos, ya no prohíbe trabajar en el
   temario y enlaza este documento.
4. **«Sin temario» en el listado de HU-01. Resuelta.** README §5 (HU-01,
   criterio 8), §3.2, la demo local y la descripción del Ticket 3 reflejan que
   el listado ya no muestra texto sobre el temario (KAN-2, criterio 11); el
   criterio 7 de HU-01 precisa que se refiere al enlace a la formación
   original. HU-03 volvió a mostrar «Sin temario», ya como estado del avance (no
   como texto fijo): README §5 (HU-01, criterio 8) y KAN-2 criterio 11 lo recogen.

### Decisiones pendientes

- **Editar o borrar una formación.** KAN-2 lo deja fuera de HU-02. No está
  documentado si queda fuera del MVP o va en otra historia.
- **Mover lecciones entre bloques.** Misma situación.
- **Pegar un índice en texto.** El README lo marca opcional y no lo incluye
  en el MVP ni lo excluye de forma expresa.
- **Proveedor y modelo de IA para HU-04.** Decididos el 2026-12-26: Ollama local y
  `qwen3:1.7b-q4_K_M` como modelo inicial. Comprobados con el modelo
  real el 2026-12-26 (README §2.6): memoria y disco medidos, calidad modesta y latencia de 67 a 335 s.
- **Despliegue, URL del proyecto y herramienta de CI/CD.** Sin despliegue ni URL en
  esta entrega: la evidencia es el repositorio accesible con instalación y verificación
  local (README §0.4 y §0.5). La herramienta de CI/CD sigue sin definir.
- **Requisitos de teclado y accesibilidad de HU-01** no se han extendido por
  escrito al temario: la spec `syllabus-ui` no tiene ninguno. Lo probado (DOM y
  foco en jsdom, un caso de Playwright y el alta con teclado que comprobó el
  usuario) y sus límites (sin lectores de pantalla ni conformidad declarada)
  están en README §2.6.
- **Contrato de API de avance y sugerencias.** Ya especificado y acordado (README §4), igual
  que el del temario (HU-02).

### Decisiones resueltas

Aceptadas por el usuario el 2026-12-26 (comportamientos de HU-02 que KAN-2 no
fijaba):

- Un identificador con formato no UUID responde `404`, igual que uno inexistente.
- Subir o bajar fuera de los extremos responde `409` y no cambia nada.
- La descripción de una lección no tiene máximo propio (solo la limita el
  tamaño del cuerpo, 100 KiB).
- El temario reutiliza las reglas de texto de HU-01 (recorte, Unicode, U+0000 y
  suplentes sueltos) y el límite de espera de 15 s del cliente.
