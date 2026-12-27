> **Registro histórico de las Entregas 1 y 2.** Copia íntegra del `prompts.md` vigente hasta el 2026-12-27, conservada sin cambios de contenido (solo se añadió este aviso). Cubre la documentación de la Entrega 1 y HU-01 (NIV-1 a NIV-7). Su organización es la de la plantilla del curso, por sección del README. El registro final de la entrega, agrupado por fases del proyecto completo, está en [`prompts.md`](../../prompts.md).
>
> Los modelos que figuran aquí son los que se anotaron entonces; no se han vuelto a auditar, y algunas entradas dicen «no confirmado». Las secciones vacías («Prompt 2», «Prompt 3») son de la plantilla y quedaron sin usar.

---

> Detalla en esta sección los prompts principales utilizados durante la creación del proyecto, que justifiquen el uso de asistentes de código en todas las fases del ciclo de vida del desarrollo. Esperamos un máximo de 3 por sección, principalmente los de creación inicial o  los de corrección o adición de funcionalidades que consideres más relevantes.
Puedes añadir adicionalmente la conversación completa como link o archivo adjunto si así lo consideras


## Índice

1. [Descripción general del producto](#1-descripción-general-del-producto)
2. [Arquitectura del sistema](#2-arquitectura-del-sistema)
3. [Modelo de datos](#3-modelo-de-datos)
4. [Especificación de la API](#4-especificación-de-la-api)
5. [Historias de usuario](#5-historias-de-usuario)
6. [Tickets de trabajo](#6-tickets-de-trabajo)
7. [Pull requests](#7-pull-requests)

---

## 1. Descripción general del producto

**Prompt 1 — Borrador del README de Nivelia**

- **Herramienta:** Claude Code.
- **Modelo:** opus 5.5.
- **Contexto:** ejecuté Claude Code desde la raíz del proyecto base de   AI4Devs. La plantilla `readme.md` ya estaba en el repositorio y se usó como referencia para redactar el README de Nivelia.

```text
Actúa como analista de producto y arquitecto de software. Redacta el primer
borrador del readme.md de Nivelia para la Entrega 1 de AI4Devs.

Esta entrega es de documentación técnica. Usa la plantilla adjunta como
estructura obligatoria: conserva su índice, títulos, subtítulos, numeración
y orden. Sustituye los textos guía por contenido del proyecto. Si falta un
dato, usa [POR COMPLETAR]. Distingue las decisiones acordadas, las propuestas
y lo que queda pendiente. No inventes código, pruebas ejecutadas, despliegues
ni enlaces.

## Contexto del producto

Nivelia ayuda a quienes estudian en distintas plataformas o instituciones
a organizar sus formaciones, retomar el estudio desde donde lo dejaron
y encontrar proyectos con los que aplicar lo aprendido.

Usa «Formación» como concepto principal y «Mis formaciones» y «Añadir
formación» como nombres en la interfaz. Distingue estos campos:

- Tipo de formación: Curso, Programa especializado, Diplomado, Maestría,
  Doctorado, Ruta de autoestudio u Otro.
- Categoría temática: área de estudio, por ejemplo IA, desarrollo de
  software, finanzas o exportación.
- Institución o plataforma: quién ofrece la formación o dónde se sigue,
  por ejemplo LIDR, Udemy, Udacity o YouTube.

Ejemplos: AI4Devs se puede registrar como Programa especializado; un curso
de Udemy, como Curso; y un plan de tres niveles creado con IA fuera de
Nivelia, como Ruta de autoestudio.

## Alcance del MVP

1. Registrar y consultar formaciones. El nombre y el tipo son obligatorios.
   La categoría temática, la institución o plataforma y la URL son
   opcionales. El usuario puede guardar una formación sin temario y
   completarla después. Si hay URL, puede abrir la formación original.
2. Organizar el temario manualmente como Formación → Bloques → Lecciones.
   Un bloque puede llamarse «Módulo 1» o «Nivel 1 — Fundamentos».
   Los subtítulos internos van en la descripción de la lección.
   Una maestría o doctorado se puede registrar, pero el MVP no modela
   jerarquías académicas adicionales como semestre → asignatura → unidad.
3. Marcar lecciones como completadas y consultar el avance y la próxima
   lección pendiente. Calcula el avance a partir de las lecciones
   completadas y el total; si no hay temario, muestra «Sin temario».
4. Sugerir proyectos de práctica con IA y explicar qué lecciones que el
   usuario marcó como completadas respaldan cada sugerencia. Completar
   lecciones no demuestra dominio. Si no hay lecciones completadas,
   explica qué necesita registrar el usuario para pedir una sugerencia.

Como mejora opcional, plantea pegar un índice en texto, revisar cómo quedó
organizado y confirmar antes de guardar. La edición manual es suficiente
para el MVP.

## Evolución futura

Distingue autocompletar la ficha desde una URL de importar el temario
completo. Propón empezar con una plataforma y preferir su API oficial
cuando exista. Considera la extracción de datos públicos de la página
solo cuando la plataforma lo permita. Propón una vista previa editable
y conserva el alta manual cuando falten datos o la URL no sea compatible.

Deja fuera del MVP la importación automática desde URL, el acceso a
contenido tras iniciar sesión, la extensión de navegador, la sincronización
de progreso, la generación de cursos completos con IA y el registro de costos.

## Stack acordado

- Frontend: React + TypeScript + Vite.
- Interfaz: Tailwind CSS 4 + shadcn/ui configurado con Radix.
- Backend: NestJS + TypeScript sobre Node.js.
- Base de datos: PostgreSQL + Prisma.
- API: REST con documentación OpenAPI.
- Pruebas planificadas: unitarias, de integración y un flujo de extremo a
  extremo.

## Qué completar en cada sección de la plantilla

0. Ficha del proyecto: redacta la descripción breve de Nivelia. Si el
   nombre del autor o la URL del repositorio no están disponibles, marca
   [POR COMPLETAR]. Indica que todavía no hay una URL de despliegue.

1. Descripción general del producto: explica el problema, el usuario
   objetivo y el valor de Nivelia. Enumera las cuatro funcionalidades
   imprescindibles. En diseño y experiencia de usuario, describe este
   recorrido previsto: guardar una formación → añadir el temario cuando
   esté disponible → marcar lecciones → consultar avance → solicitar una
   sugerencia de proyecto. Deja la instalación para cuando exista código.

2. Arquitectura del Sistema: incluye un diagrama Mermaid con el frontend,
   la API NestJS, Prisma, PostgreSQL y el servicio de IA previsto para
   sugerencias. Explica responsabilidades y propone una estructura de
   carpetas sencilla. Presenta infraestructura, seguridad y pruebas como
   planes, sin afirmar que están implementados.

3. Modelo de Datos: incluye un diagrama de entidades en Mermaid para
   Formación, Bloque y Lección. Describe sus campos, tipos, relaciones,
   claves y restricciones principales. Explica cómo se mantiene el orden
   del temario y cómo se identifica qué lecciones están completadas.
   Mantén el modelo coherente con los campos obligatorios y opcionales.

4. Especificación de la API: documenta POST /formations y GET /formations
   en OpenAPI. Incluye campos obligatorios y opcionales, validaciones,
   respuestas y errores. Usa los mismos nombres de campo que en el modelo
   de datos o explica su correspondencia. Identifica estos dos endpoints
   como el contrato del primer flujo de la Entrega 2.

5. Historias de Usuario: redacta una por cada funcionalidad imprescindible,
   con IDs HU-01 a HU-04 y criterios de aceptación verificables. En HU-01,
   incluye que se puede guardar una formación solo con nombre y tipo, y
   que seguirá apareciendo en el listado al recargar la página.

6. Tickets de Trabajo: detalla tres tickets para HU-01:
   - Base de datos: crear el modelo Formation y la migración de formations
     con Prisma en PostgreSQL.
   - Backend: implementar y validar POST /formations y GET /formations
     en NestJS.
   - Frontend: construir el formulario y el listado en React.
   Incluye objetivo, dependencias y criterio de aceptación por ticket.
   El flujo de la Entrega 2 termina cuando creo una formación desde el
   formulario y compruebo que sigue en el listado después de recargar.

7. Pull Requests: indica «No aplica para la Entrega 1».

Antes de responder, revisa que funcionalidades, historias, datos, API y
tickets sean coherentes. Devuelve únicamente el contenido completo de
readme.md en Markdown, listo para revisión humana.

Plantilla de readme.md:
Trabaja solo en la documentación de la Entrega 1. Usa la plantilla como referencia y modifica únicamente readme.md. No generes código, no instales dependencias ni crees commits. Al terminar, indica qué datos quedaron pendientes de mi revisión.
```

**Resultado y revisión humana:** Claude Code generó el primer borrador del README a partir de la plantilla de AI4Devs. Revisé el alcance y mantuve la estructura Formación → Bloques → Lecciones. Dejé el pegado de índices como mejora opcional y elegí Udemy como primera plataforma para evaluar la importación desde URL en una versión futura. También ajusté la
descripción de la arquitectura para distinguir el MVP completo del primer flujo de la Entrega 2.


**Prompt 2:**

**Prompt 3:**

---

## 2. Arquitectura del Sistema

### **2.1. Diagrama de arquitectura:**

**Prompt 1:**

**Prompt 2:**

**Prompt 3:**

### **2.2. Descripción de componentes principales:**

**Prompt 1:**

**Prompt 2:**

**Prompt 3:**

### **2.3. Descripción de alto nivel del proyecto y estructura de ficheros**

**Prompt 1 — Planificación e implementación del scaffolding**

- **Herramienta:** Claude Code.
- **Modelo:** Opus 5.5.
- **Contexto:** NIV-2 está finalizada y contiene el plan técnico
  aprobado. Se solicita planificar el scaffolding de frontend
  y backend correspondiente a NIV-3 antes de implementarlo.

```text
Consulta NIV-3 y el plan aprobado en NIV-2. Presenta el plan de
implementación del scaffolding de frontend y backend, siguiendo
las instrucciones del proyecto.

Comprueba que su dependencia está finalizada. Incluye los archivos
que crearás, las instalaciones necesarias y las verificaciones
de arranque, build, lint, formato y pruebas.

No implementes PostgreSQL, Prisma ni HU-01. No ejecutes OpenSpec.
No modifiques archivos, instales dependencias ni cambies estados
todavía. Espera mi aprobación del plan.
```

**Resultado y revisión humana:** Claude comprobó la dependencia
y presentó los archivos, instalaciones y verificaciones previstas.
No modificó archivos, instaló dependencias ni cambió estados.
La implementación quedó pendiente de aprobación.


**Continuación — Aprobación e implementación**

```text
Apruebo el plan de NIV-3 con estas precisiones:

- Configura lint como comprobación sin modificaciones automáticas.
  Si necesitas correcciones automáticas, usa un script lint:fix separado.
- Comprueba la instalación reproducible con npm ci; no hace falta
  ejecutar previamente rm -rf node_modules.
- Que la prueba de Tailwind compruebe un comportamiento estable,
  sin depender de colores o detalles visuales incidentales.
- Actualiza AGENTS.md con el estado real y los comandos comprobados,
  además de las instrucciones de instalación del README.
- Si una versión o plugin resulta incompatible, explica el conflicto
  y propón el ajuste mínimo; no fuerces la instalación.

Mueve NIV-3 a «En curso» e implementa el scaffolding aprobado.
Ejecuta las verificaciones y registra los resultados reales.

Al terminar, muévelo a «En revisión» si cumple sus criterios.
No lo marques como finalizado ni empieces NIV-4.
No crees commits ni ejecutes OpenSpec.
```

**Resultado final y revisión humana:** Claude implementó el scaffolding
de frontend y backend y movió NIV-3 a «En revisión». Informó que pasaron
la instalación reproducible con npm ci, build, lint, formato, pruebas
unitarias y pruebas de navegador/API. Actualizó README y AGENTS.md.
No implementó PostgreSQL ni Prisma, no ejecutó OpenSpec ni creó commits.
Quedan pendientes mi revisión manual y la revisión de los avisos de
dependencias y de la configuración de Jest.

**Continuación — Revisión del scaffolding**

```text
Revisa el resultado de NIV-3 antes de cerrarlo.

1. Contrasta los archivos y las verificaciones con los criterios del
   ticket. Señala cualquier incumplimiento.
2. Resume los avisos de npm audit: paquete afectado, dependencia que
   lo introduce, alcance y corrección disponible. No concluyas que
   no tienen impacto únicamente por ser dependencias de desarrollo.
3. Explica por qué Jest necesita --experimental-vm-modules si el backend
   se generó como CommonJS. Comprueba si es necesario para la configuración
   actual o si quedó heredado de la plantilla.
4. Comprueba que .env está excluido de Git, los .env.example pueden
   versionarse y no se incluyeron secretos.
5. Indica cómo puedo arrancar ambas aplicaciones y qué debo comprobar
   visualmente en el navegador.

Solo revisa e informa. No modifiques archivos, cambies estados,
crees commits ni comiences NIV-4.
```

**Resultado de la revisión:** Claude contrastó el scaffolding con los
criterios de NIV-3. Identificó dos comandos documentados sin comprobar
y un riesgo de reutilizar un servidor ajeno en Playwright. Comprobó
que Jest necesita el flag --experimental-vm-modules con la configuración
actual y analizó los avisos de dependencias. Informó que no encontró
secretos en los archivos nuevos. Solicité corregir la configuración
de Playwright, verificar los comandos pendientes y contrastar la
explicación de Jest con su documentación oficial. NIV-3 continúa
en revisión; los ajustes y mi comprobación visual siguen pendientes.

**Continuación — Ajustes de cierre del scaffolding**

```text
Aplica estos ajustes de cierre de NIV-3:

1. Configura Playwright con reuseExistingServer: false para evitar
   ejecutar las pruebas contra otro servidor que ocupe el puerto.

2. Comprueba lint:fix en ambas aplicaciones y revisa el diff para
   identificar cualquier modificación. Verifica nvm use si está
   disponible; si no puedes comprobarlo, márcalo como no verificado
   en la documentación.

3. Consulta la documentación oficial de Jest para contrastar la
   explicación de --experimental-vm-modules. Conserva el flag si
   sigue siendo necesario para la configuración actual y distingue
   los hechos comprobados de las inferencias.

4. Mantén las versiones actuales sin overrides ni cambios forzados.
   Registra los avisos de npm audit como riesgos pendientes de
   revisión, con sus condiciones de exposición y referencias.
   No los presentes como resueltos.

Ejecuta las comprobaciones afectadas por estos cambios y actualiza
la documentación y el comentario de NIV-3 con los resultados reales.

Conserva NIV-3 en «En revisión». No comiences NIV-4 ni crees commits.
```

**Resultado de los ajustes y revisión humana:** Claude desactivó la
reutilización de servidores en Playwright y comprobó que las pruebas
fallan si el puerto está ocupado. Verificó lint:fix sin cambios en
el código y nvm use. Justificó el flag de Jest con documentación y
comprobaciones, y registró los avisos de dependencias como riesgos
pendientes. Actualizó README, AGENTS.md y el comentario de Jira.
Las comprobaciones afectadas pasaron según su informe. NIV-3 sigue
en revisión, pendiente de mi comprobación visual y aprobación.
No inició NIV-4 ni creó commits.

**Continuación — Aprobación final del scaffolding**

```text
He completado la revisión manual del frontend y backend.
Las aplicaciones arrancan y el resultado coincide con lo esperado.
Conservamos los scripts actuales.

Apruebo NIV-3. Registra mi revisión en Jira y muévelo a «Finalizada».
Conserva documentados los riesgos pendientes de dependencias.

No comiences NIV-4 ni crees commits todavía.
```

**Resultado y revisión humana:** completé la revisión manual del
frontend y backend y acepté conservar los scripts actuales. Claude
registró mi aprobación y movió NIV-3 a «Finalizada». Los avisos de
dependencias permanecen documentados como riesgos pendientes.
NIV-4 quedó desbloqueado. No se crearon commits.

**Prompt 2 — Especificación del frontend de HU-01 con OpenSpec**

- **Herramienta:** Claude Code.
- **Modelo:** [modelo utilizado].
- **Contexto:** NIV-5 está finalizada. Se prepara la especificación
  de NIV-6 para el formulario y listado, usando el contrato vigente
  y generando los cuatro artefactos para revisarlos antes de implementar.

```text
/openspec-propose hu-01-frontend-formations
```

**Resultado y revisión humana:** Claude generó los cuatro artefactos
del cambio hu-01-frontend-formations. Informó de 11 requisitos,
31 escenarios y 14 tareas, y de una validación estricta correcta.
No implementó código. Quedaron pendientes mi revisión de los
artefactos y la aprobación de las decisiones de diseño.

**Continuación — Revisión adversarial de la especificación**

```text
Usa adversarial-reviewer para contrastar los cuatro artefactos de
hu-01-frontend-formations con NIV-6, README, AGENTS.md y la spec
vigente del backend. Solo lectura: lista errores y decisiones
pendientes. No implementes ni modifiques archivos o estados.
```

**Resultado y revisión humana:** la revisión adversarial detectó
inconsistencias y huecos en la especificación sobre URL, tiempos
de espera, navegación durante el envío, accesibilidad, configuración
y aislamiento de Playwright, y cobertura de pruebas. Algunas
observaciones se comprobaron con scripts y otras quedaron como
riesgos de diseño. No se modificaron archivos ni estados.
Los ajustes y mi aprobación quedaron pendientes antes de implementar.


**Continuación — Ajustes tras la revisión adversarial**

```text
Ajusta solo los artefactos con las recomendaciones de la revisión.

- Tiempo límite configurable de 15 segundos. Ante un alta incierta,
  conserva los campos, avisa y no reenvíes automáticamente.
- Evita cambios o redirecciones tardías al salir del formulario.
  Consulta de nuevo el listado al entrar.
- Conserva las validaciones locales acordadas y muestra los errores
  de URL de la API junto al campo.
- Completa accesibilidad, configuración, aislamiento de Playwright
  y trazabilidad de pruebas. Corrige las afirmaciones no demostradas.

Valida y resume los ajustes. No implementes ni cambies Jira.
```

**Resultado y revisión humana:** Claude ajustó los cuatro artefactos
y reportó una validación estricta correcta, con 17 requisitos,
52 escenarios y 16 tareas pendientes. Incorporó tiempos límite,
manejo del resultado incierto, navegación, accesibilidad y aislamiento
de Playwright. No implementó código ni cambió Jira. Quedaron por
confirmar los puertos de pruebas, el tratamiento de errores 5xx
y una diferencia entre la validación de URL del navegador y la API.


**Decisiones posteriores — URL y datos del listado**

```text
Apruebo el ajuste de URL propuesto. Documenta la excepción al rechazo
sin petición en la spec y en NIV-6, conservando las validaciones
indicadas y las pruebas de regresión.

Para el listado, define una comprobación mínima de la estructura
recibida. Ante datos incompatibles, muestra un error controlado;
no los presentes como un listado vacío.

Ajusta los artefactos y valida. No implementes ni amplíes la
investigación de URL. Resume solo los cambios y pendientes.
```

**Resultado y revisión humana:** Claude documentó la excepción de
validación de URL y la registró en NIV-6. Definió la comprobación de
la estructura de los datos usados por el listado y un error controlado
ante respuestas incompatibles. Añadió escenarios y tareas de regresión.
Informó que la validación estricta pasó. No implementó código.
Quedaron pendientes las comprobaciones de ejecución y mi aprobación
de la especificación completa.

**Continuación — Implementación del frontend de HU-01**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Excepción de proceso:** AGENTS.md pide generar un artefacto de
  OpenSpec cada vez. Autoricé expresamente generar los cuatro juntos y
  revisarlos antes de implementar. Mi orden de aplicar el cambio fue la
  aprobación de la especificación.

```text
/openspec-apply-change hu-01-frontend-formations
```

**Resultado y revisión humana:** Claude implementó las tareas 1.1 a 6.1
y 6.3. Resultados registrados el 2026-12-02: `npm run build`,
`npm run lint` y `npm run format:check` sin errores; Vitest 220 de 220;
Playwright 13 de 13 contra el backend de pruebas (3002) y Vite (5174), sin
usar mis servidores de desarrollo; backend con 122 de 122 pruebas
unitarias y 208 de 208 e2e. Durante la ejecución dos pruebas de resultado
incierto fallaban de forma intermitente al comprobar el foco antes de que
se aplicara; se corrigió esperando el foco y la suite pasó seis ejecuciones
seguidas. Pendientes: la comprobación manual (tarea 6.2), el contraste final
con la especificación (6.4), mi revisión de NIV-6 y la autorización de
commit, push y PR. No se crearon commits ni se cambió el estado de Jira.

**Revisión manual:** comprobé la creación con nombre y tipo, su
aparición en el listado y persistencia tras recargar, los errores
por nombre vacío y URL inválida, la navegación con teclado y el
estado de error con el backend detenido. Los cinco puntos
funcionaron como esperaba.

**Continuación — Revisión manual y contraste final**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Excepción de proceso:** Revision con adversarial-reviewer para encontrar fallos...

```text
Corrige el registro de mi revisión: confirmé los cinco puntos,
incluido el estado de error con el backend detenido. No comprobé
manualmente el estado vacío.

Conserva las cuatro observaciones como mejoras pendientes.
Comprueba los criterios de NIV-6 y, si se cumplen, registra los
resultados y muévelo a «En revisión». No lo finalices ni crees commits.
```

**Resultado y revisión humana:** el revisor no encontró bloqueos
de código. Ejecutó 220 pruebas de frontend, lint y formato, sin errores;
no repitió Playwright, build ni las pruebas del backend. Las 16 tareas
quedaron completadas y se señalaron cuatro mejoras no bloqueantes.
Solicité precisar el registro de mi revisión manual y pasar NIV-6
a «En revisión» si cumple sus criterios.


**Continuación — Aprobación de cierre de NIV-6**

```text
Apruebo NIV-6 y acepto dejar las cuatro mejoras como pendientes.
Registra mi aprobación y muévelo a «Finalizada».
No comiences NIV-7 ni crees commits todavía.
```

**Resultado y revisión humana:** Claude registró mi aprobación y
movió NIV-6 a «Finalizada», dejando las cuatro mejoras pendientes.
Actualizó tasks.md e informó que la validación estricta pasó.
No inició NIV-7 ni creó commits.

El cambio hu-01-frontend-formations se archivó y su spec se sincronizó.
Claude informó que la validación estricta de ambas specs pasó.
El recuento correcto es 17 requisitos y 56 escenarios.

**Prompt 3:**

**Prompt 2:**

**Prompt 3:**

### **2.4. Infraestructura y despliegue**

**Prompt 1 — Preparación del entorno local de PostgreSQL y Prisma**

- **Herramienta:** Claude Code.
- **Modelo:** Opus 5.5.
- **Contexto:** NIV-3 está finalizada. /priority-ticket seleccionó
  NIV-4 y presentó el plan para preparar PostgreSQL y Prisma,
  sin modelos de dominio ni migraciones.

```text
Apruebo el plan de NIV-4 con estas precisiones:

- Conserva DATABASE_URL, DATABASE_URL_TEST, PORT y FRONTEND_ORIGIN.
  No introduzcas TEST_DATABASE_URL ni CORS_ORIGIN.
- Comprueba la configuración oficial de PostgreSQL 18 y Prisma
  antes de implementarla.
- Si Prisma no genera el cliente sin modelos, no crees modelos
  ficticios ni uses $queryRaw como alternativa. Verifica ambas
  conexiones mediante una opción compatible de la CLI o mediante pg.
  Documenta la limitación y deja el criterio de conexión mediante
  PrismaService como pendiente, sin declararlo cumplido.
- Comprueba la persistencia al recrear los contenedores conservando
  sus volúmenes. No elimines volúmenes ni datos.
- Ya detuve el backend. Comprueba que el puerto 3001 sigue libre
  antes de arrancarlo. No detengas procesos de otros proyectos.

Mueve NIV-4 a «En curso», implementa y verifica el entorno.
Registra los resultados reales y los pendientes. Pásalo a «En revisión»
si está listo para revisar, indicando cualquier criterio no cumplido.

No lo finalices, no comiences NIV-5, no ejecutes OpenSpec ni crees commits.
```

**Resultado y revisión humana:** Claude implementó el entorno de
PostgreSQL y Prisma y movió NIV-4 a «En revisión». Comprobó las
conexiones mediante la CLI, la separación de las bases y la persistencia.
Quedó pendiente verificar una consulta real mediante PrismaService.
No inició NIV-5 ni creó commits.

**Continuación — Verificación de PrismaService**

```text
Completa la verificación pendiente de NIV-4.

La restricción de no usar $queryRaw era para el caso de no disponer
de un cliente Prisma generado. Ya confirmaste que se genera sin
modelos, así que puedes realizar una consulta constante SELECT 1
mediante PrismaService, sin crear tablas ni modelos de dominio.

Añade una prueba de integración que:
- Obtenga PrismaService desde el módulo de Nest.
- Use exclusivamente DATABASE_URL_TEST.
- Ejecute SELECT 1 y compruebe el resultado.
- Cierre correctamente las conexiones.
- Falle si la base de pruebas no está disponible.

No añadas un endpoint de diagnóstico ni una consulta en cada petición.
Comprueba también que una configuración de prueba con credenciales
incorrectas falla realmente, sin modificar los .env existentes.

Ejecuta las comprobaciones afectadas y actualiza Jira y la documentación:
distingue arranque del backend, conexión por CLI y conexión comprobada
mediante PrismaService. Evita presentar como universal el comportamiento
de $connect(); descríbelo para la versión y configuración comprobadas.

Mantén NIV-4 en «En revisión». No comiences NIV-5 ni crees commits.
```

**Resultado de la verificación:** Claude añadió una prueba de integración
que obtiene PrismaService desde PrismaModule y ejecuta SELECT 1 contra
la base de pruebas. Comprobó el rechazo de credenciales incorrectas,
el fallo cuando la base no está disponible y el cierre de conexiones.
Los archivos .env no se modificaron. Informó que pasaron lint, formato,
build, comprobación de tipos, una prueba unitaria y tres pruebas e2e.
NIV-4 continúa en revisión, sin commits ni trabajo iniciado en NIV-5.

**Continuación — Revisión final del entorno de BD**

```text
Realiza una revisión final de NIV-4, sin modificar archivos ni estados:

1. Comprueba que, si falta DATABASE_URL_TEST, las pruebas fallan con
   un mensaje claro y nunca usan DATABASE_URL como alternativa.
2. Revisa el aviso alto de effect usando su fuente oficial. Resume
   la condición de explotación, si es alcanzable desde los comandos
   de Prisma que usamos y qué incertidumbre queda. No deduzcas que
   no hay riesgo solo porque pertenece a una herramienta de desarrollo.
3. Confirma que los ejemplos de Compose y del backend son coherentes,
   que los .env están ignorados y que no hay credenciales reales
   entre los cambios que entrarían en Git.

Presenta los hallazgos y una recomendación de cierre. No crees commits
ni comiences NIV-5.
```

**Resultado de la revisión final:** Claude comprobó que las pruebas fallan si falta DATABASE_URL_TEST,
sin recurrir a la base de desarrollo. Revisó el aviso de effect,
identificó una copia empaquetada en la CLI y documentó las limitaciones
de su análisis. Confirmó la coherencia de los ejemplos y la exclusión
de secretos. Solicité actualizar la documentación y proteger las
pruebas frente al uso accidental de la BD de desarrollo. NIV-4 continúa
en revisión.

**Continuación — Ajustes finales del entorno de BD**

```text
Apruebo estos ajustes finales de NIV-4:

1. Actualiza README §2.5 y el comentario de Jira con el análisis de
   effect. Distingue los hechos observados de las inferencias y conserva
   las limitaciones del análisis. El riesgo sigue pendiente; no apliques
   overrides ni actualizaciones forzadas.

2. Añade una protección en la configuración de pruebas que rechace
   DATABASE_URL_TEST cuando apunte a la misma base que DATABASE_URL,
   aunque cambien las credenciales o los parámetros de conexión.
   Compara host, puerto y nombre de base antes de sustituir DATABASE_URL.
   No muestres credenciales en los errores.

3. Comprueba que la configuración separada actual funciona y que
   los casos sin DATABASE_URL_TEST o apuntando a la BD de desarrollo
   fallan antes de ejecutar pruebas.

Acepto las variables POSTGRES_* de Compose y mantener sin aprobar
los scripts de instalación de Prisma mientras los comandos necesarios
funcionen y esta condición permanezca documentada.

Ejecuta las comprobaciones afectadas y registra los resultados.
Mantén NIV-4 en «En revisión» para revisar el resultado final.
No comiences NIV-5 ni crees commits.
```

**Resultado de los ajustes finales y revisión humana:** Claude añadió
la protección para impedir que las pruebas utilicen la misma base
de datos que desarrollo, comparando host, puerto y nombre sin exponer
credenciales. Informó que pasaron las pruebas con bases separadas
y que las configuraciones inválidas fueron rechazadas antes de
ejecutarlas. Actualizó el análisis de effect, conservándolo como
riesgo pendiente. Los archivos .env permanecieron intactos.
NIV-4 quedó en «En revisión».

Posteriormente, revisé y aprobé el cierre, aceptando los riesgos
y limitaciones documentados. Claude registró mi aprobación y movió
NIV-4 a «Finalizada». No inició NIV-5 ni creó commits durante el cierre.

**Prompt 2 — Preparación y arranque local con Makefile**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Contexto:** HU-01 está terminada. Se busca preparar el proyecto
  después de clonarlo y arrancar frontend y backend con un único comando.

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

**Resultado y revisión humana:** Claude creó el Makefile y documentó
su uso en README §1.4. Informó que setup funcionó en un clon aislado
y que repetirlo conservó los .env y no aplicó migraciones adicionales.
Comprobó el arranque de ambas aplicaciones, su cierre con Ctrl+C
y la limpieza de procesos ante fallos, manteniendo PostgreSQL activo.
Corrigió un fallo inicial de cierre de procesos. Las comprobaciones
se realizaron en Linux con puertos alternativos; macOS y WSL no se
verificaron. No creó commits, no hizo push ni abrió PR.

**Revisión manual:** comprobé que make start levantó ambas aplicaciones
y que Ctrl+C las detuvo, manteniendo las dos bases PostgreSQL activas
y sanas. Apruebo el resultado.

**Prompt 3:**

### **2.5. Seguridad**

**Prompt 1 — Auditoría de dependencias antes de iniciar NIV-5**

- **Herramienta:** Claude Code.
- **Modelo:** Opus 5.5.
- **Contexto:** la base técnica de Nivelia está implementada.
  Antes de desarrollar HU-01, se revisaron las dependencias del
  frontend, backend, Node y la imagen de PostgreSQL, incluidos
  los riesgos previamente documentados.

```text
Realiza una auditoría de dependencias de Nivelia, sin modificar
archivos, instalar paquetes ni cambiar estados de Jira.

Revisa frontend, backend, Node y la imagen PostgreSQL de Compose.
Usa los package.json y lockfiles para identificar las versiones
realmente instaladas y distingue dependencias directas, transitivas,
de ejecución y de desarrollo.

Consulta avisos de seguridad y documentación oficiales. Revisa también
los riesgos ya registrados de minimatch, glob y effect, evitando
duplicar hallazgos.

Presenta una tabla con:
- Componente y versión instalada.
- Aviso y severidad, si existe.
- Versión corregida y fuente oficial.
- Exposición en nuestro uso y limitaciones de la evaluación.
- Acción recomendada y posibles incompatibilidades.
- Pruebas necesarias para validar el cambio.

Distingue claramente:
- Actualización de seguridad disponible y compatible.
- Corrección que exige una migración o cambio mayor.
- Vulnerabilidad sin corrección compatible.
- Componente sin avisos conocidos en las fuentes consultadas;
  esto no equivale a garantizar que sea seguro.

No uses audit fix --force ni overrides automáticos.
No muestres secretos ni crees tablas de prueba.

Propón un único lote de correcciones compatibles y separa los cambios
que necesiten decisiones. Todavía no apliques nada.
```

**Resultado y revisión humana:** Claude identificó las versiones
instaladas y contrastó los avisos mediante npm audit, Trivy y fuentes
oficiales. Según su informe, no encontró correcciones directamente
compatibles dentro de los rangos actuales. Confirmó los avisos ya
registrados y detectó otros en componentes de la imagen de PostgreSQL.
Distinguió la exposición y las limitaciones del análisis. No modificó
dependencias, lockfiles ni configuración. Revisé el informe y solicité
documentar los hallazgos y sus condiciones de revisión, sin aplicar
actualizaciones forzadas.

**Continuación — Registro de los hallazgos de seguridad**

```text
Registra la auditoría en README §2.5, sin modificar dependencias,
lockfiles, Docker Compose ni estados de Jira.

Integra los hallazgos con los riesgos existentes, evitando duplicarlos.
Incluye fecha, versiones o digest analizados, fuentes oficiales,
exposición evaluada, limitaciones y acción pendiente.

Para gosu usa «alcanzabilidad no verificada»; no lo declares falso
positivo. Para effect conserva la distinción entre el árbol de
dependencias y lo que carga el servidor.

No presentes como garantizado que un downgrade elimina los riesgos:
eso requeriría auditar y probar la configuración resultante.

Deja como condición de revisión:
- nuevas versiones compatibles de las dependencias afectadas;
- una imagen oficial reconstruida con los paquetes corregidos;
- antes del despliegue o de ejecutar contribuciones externas en CI.

No instales herramientas, no hagas actualizaciones ni crees commits.
Resume únicamente los cambios documentales realizados.
```

**Resultado del registro y revisión humana:** Claude actualizó únicamente README §2.5 con la auditoría fechada,
las versiones y los digest analizados, las fuentes, los hallazgos
y las limitaciones. Integró los avisos existentes sin duplicarlos
y dejó gosu como alcanzabilidad no verificada. Registró las acciones
pendientes y las condiciones de revisión. No modificó dependencias,
lockfiles, Docker Compose ni Jira, y no creó commits.

**Prompt 2:**

**Prompt 3:**

### **2.6. Tests**

**Prompt 1 — Verificación final y preparación de evidencia de HU-01**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Contexto:** NIV-5 y NIV-6 están finalizadas. Se verifica HU-01
  contra las specs vigentes y se prepara la documentación de entrega,
  sin añadir funcionalidades ni crear otro cambio OpenSpec.

```text
Apruebo el plan de NIV-7 sin crear otro cambio OpenSpec.
Usa las specs vigentes como referencia.

Muévelo a «En curso», ejecuta las comprobaciones existentes y registra
comandos, fecha, resultados y diferencias. Verifica las instrucciones
de instalación en un entorno aislado, sin alterar mis .env ni datos.

Prepara las instrucciones de demo y el guion del vídeo de 2–3 minutos.
Revisa prompts.md para detectar duplicados y modelos pendientes,
sin inventar información.

La comprobación manual ya realizada debe conservar su fecha.
Si necesitas otra, indícame los pasos. No presentes el vídeo como
grabado ni el despliegue como realizado.

No añadas funcionalidades, crees commits ni hagas push o PR.
Al terminar, pasa NIV-7 a «En revisión» si cumple sus criterios.
```

**Resultado y revisión humana:** Claude movió NIV-7 a «En curso»,
ejecutó las comprobaciones existentes (frontend: build, lint,
format:check, Vitest 220 de 220 y Playwright 13 de 13; backend: lint,
format:check, Jest 122 de 122 y e2e 208 de 208) y verificó las
instrucciones de instalación con un clon de `HEAD` y dos PostgreSQL
desechables en otros puertos, sin tocar mis `.env` ni mis datos. Añadió
al README la demo local, el guion del vídeo (sin grabar) y los
resultados con sus diferencias. No añadió funcionalidades, no hizo
commits ni push, y el despliegue sigue sin realizarse. Mi comprobación
manual conserva la fecha 2026-12-03.


**Continuación — Comprobaciones pendientes de cierre**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Contexto:** continuación de cierre.

```text
Completa las comprobaciones pendientes de NIV-7:

- Prueba el Compose real en aislamiento, con otro nombre de proyecto
  y puertos distintos mediante un override temporal. No alteres mis
  servicios ni datos. Comprueba el arranque y limpia solo lo temporal.
- Contrasta la implementación con ambas specs vigentes y registra
  cualquier diferencia.
- Distingue que la instalación del navegador de Playwright no se
  verificó desde cero porque había caché.

Corrige «Sonet» y el encabezado vacío duplicado de prompts.md.
No inventes modelos pendientes ni cambies los prompts históricos.
Mantén NIV-7 en revisión, sin commits.
```

**Resultado y revisión humana:** Claude levantó el `docker-compose.yml`
real con otro nombre de proyecto (`nivelia-verify`) y los puertos 5460 y
5461 mediante un override temporal, comprobó el arranque, las
migraciones y el e2e del backend, y limpió solo lo temporal. Contrastó las dos specs vigentes con los títulos de las pruebas, sin releer todos sus cuerpos. Informó que no encontró diferencias
y dejó documentada esa limitación, además de la instalación de
Chromium no comprobada desde cero.

**Aprobación de cierre:** revisé la documentación y aprobé NIV-7
con las limitaciones registradas. Solicité moverlo a «Finalizada»,
sin crear commits, hacer push ni abrir PR.

**Resultado del cierre:** Claude registró mi aprobación y movió
NIV-7 a «Finalizada», conservando las limitaciones documentadas.
En esa ejecución no creó commits, no hizo push ni abrió PR.

Posteriormente comprobó los criterios y las tareas vinculadas
de HU-01 y movió la historia NIV-1 a «Finalizada» en Jira,
manteniendo las limitaciones registradas.

**Prompt 2:**

**Prompt 3:**

---

### 3. Modelo de Datos

**Prompt 1:**

**Prompt 2:**

**Prompt 3:**

---

### 4. Especificación de la API

**Prompt 1 — Aclaración del contrato del backend de HU-01**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Contexto:** antes de iniciar OpenSpec para NIV-5, se detectaron
  ambigüedades en los límites, los campos vacíos y null, y su
  representación en OpenAPI.

```text
Confirmo estas decisiones para NIV-5:

- Los límites 200/100/150/2048 quedan acordados.
- name se recorta; si queda vacío, se rechaza con HTTP 400.
- category, institution y url se recortan. Si quedan vacíos,
  se normalizan a null.
- Los opcionales aceptan omisión y null explícito.
- Solo se recortan valores que sean strings; otros tipos de entrada
  se rechazan, sin convertirlos automáticamente a texto.
- La URL no vacía debe ser absoluta y usar http o https.

Alinea únicamente los puntos afectados del README:
etiqueta de los límites, reglas y errores de validación, Ticket 2
y esquema OpenAPI. El contrato debe representar correctamente
la aceptación de cadenas vacías en los opcionales.

Mantén el índice de created_at como decisión técnica pendiente
del diseño de OpenSpec.

No generes código, migraciones ni artefactos de OpenSpec.
Resume brevemente los cambios documentales.
```

**Resultado y revisión humana:** Claude actualizó las reglas, el esquema OpenAPI y el Ticket 2 del
README con las decisiones acordadas: límites, recorte de strings,
rechazo de name vacío y normalización de opcionales a null.
Comprobó la lectura del YAML y ejemplos de los patrones. Documentó
la limitación de maxLength respecto al recorte. La validación del
contrato y de las URL absolutas queda pendiente de implementación
y pruebas. No generó código, migraciones ni artefactos de OpenSpec.


**Prompt 2 — Ajustes de la especificación tras la revisión adversarial**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Contexto:** la revisión adversarial de los cuatro artefactos de
  OpenSpec de NIV-5 detectó inconsistencias y decisiones pendientes.
  Se solicitaron ajustes en la especificación y la documentación antes
  de implementar.

```text
Ajusta únicamente los artefactos y la documentación afectada:

- A1–A3: registra la versión usada en la reproducción y exige verificar
  el comportamiento con las dependencias reales al implementar.
- Rechaza claves adicionales comprobando el cuerpo original; incluye
  las claves especiales señaladas en las pruebas.
- POST acepta application/json. Un Content-Type no admitido devuelve
  415; documenta su respuesta. JSON mal formado devuelve 400.
- Evita validaciones propias si el framework ya cumple el requisito.
- Corrige la estrategia de reversión sin editar manualmente el historial
  de Prisma ni proponer resets destructivos por defecto.
- Completa la trazabilidad de criterios a pruebas y comprueba la solución
  de OpenAPI contra los tipos de la versión prevista.

Decisiones:
- No crear el índice de created_at por ahora.
- Aceptar HTTP/HTTPS sin distinguir mayúsculas.
- Rechazar U+0000 con 400.
- Añadir un CHECK para impedir name vacío o solo espacios en la BD,
  coherente con su obligatoriedad.
- El commit, push y PR requieren mi autorización explícita; las reglas
  de cierre se aplican cuando la dé. Acláralo brevemente en AGENTS.md.

No añadas otras restricciones de URL sin justificarlas. Conserva los
riesgos no verificados como preguntas de diseño y prioriza los que
afectan al contrato o a los datos.

Valida el cambio y resume los ajustes y las decisiones aún pendientes.
No implementes código, instales dependencias ni apliques migraciones.
```

**Resultado y revisión humana:** Claude ajustó los artefactos,
README y AGENTS.md con las decisiones aprobadas y los hallazgos de
la revisión. Informó que openspec validate --strict pasó. Quedaron
preguntas de diseño y comprobaciones pendientes con las dependencias
reales. No implementó código, instaló dependencias en el proyecto
ni aplicó migraciones. La aprobación final quedó pendiente.


**Continuación — Confirmación del contrato y pendientes**

```text
Confirmo 415 para POST sin Content-Type o con uno no admitido.
Esta regla solo afecta al POST; no debe bloquear GET ni el preflight
OPTIONS de CORS.

Registra en NIV-5 las decisiones aprobadas: 415, CHECK de name,
rechazo de U+0000, esquemas HTTP/HTTPS sin distinguir mayúsculas
y ausencia de índice en created_at.

Asegura que tasks.md incluya resolver y comprobar los pendientes
enumerados. Si alguno exige cambiar el contrato, consúltamelo antes
de implementarlo. Las pruebas definitivas usarán las versiones reales
del proyecto.

No implementes todavía. Resume únicamente los cambios.
```

**Resultado y revisión humana:** Claude limitó la respuesta 415
al POST y añadió comprobaciones para que GET y OPTIONS no resulten
afectados. Actualizó el diseño y las tareas para resolver los pendientes
con las dependencias reales y consultar antes de cambiar el contrato.
Registró las cinco decisiones aprobadas en NIV-5, que continúa
«En curso». Informó que openspec validate --strict pasó.
No implementó código ni creó commits.

**Prompt 3 — Implementación del backend de HU-01 con OpenSpec**

- **Herramienta:** Claude Code.
- **Modelo:** Sonnet 5.5.
- **Excepción al flujo:** los cuatro artefactos (`proposal`, `specs`,
  `design` y `tasks`) se generaron de una vez con
  `/openspec-propose hu-01-backend-formations`, por elección explícita del
  usuario («elije la opcion 2»), en lugar de uno cada vez. Después se
  revisaron con `adversarial-reviewer` en solo lectura y se ajustaron
  (Prompt 2).

```text
/openspec-apply-change hu-01-backend-formations
```

**Resultado y revisión humana:** Claude creó el modelo y el borrador de
la migración y se detuvo para presentar el SQL.

**Continuación — Aprobación del SQL**

```text
Apruebo el SQL de la migración. Continúa con la tarea 1.4.
```

**Resultado y revisión humana:** Claude aplicó la migración, implementó
la validación, los dos endpoints, CORS y OpenAPI con sus pruebas, y se
detuvo con cuatro decisiones que afectaban al contrato: suplentes
sueltos guardados alterados, URL incompatibles con `format: uri`, el 413
no documentado y URL permisivas.

**Continuación — Decisiones sobre los pendientes**

```text
Apruebo 1A, 2A, 3A y 4B:

- Rechaza caracteres suplentes sueltos con 400, conservando Unicode válido.
- Quita format: uri de Formation.url.
- Documenta el 413 y el límite efectivo del cuerpo.
- Rechaza URL con usuario o contraseña con 400. No añadas otras restricciones.

Actualiza la especificación, el contrato y las pruebas afectadas.
Completa las verificaciones y la documentación pendientes.
Deja NIV-5 en «En revisión» si cumple sus criterios.
No crees commits ni comiences NIV-6.
```

**Resultado y revisión humana:** Claude aplicó las cuatro decisiones y
actualizó la especificación, README §4, OpenAPI y las pruebas. Ejecutó
`build`, `lint`, `format:check`, la comprobación de tipos, 122 pruebas
unitarias y 192 e2e, además de una prueba manual con reinicio del
backend. No creó commits. La revisión del resultado queda pendiente.

**Continuación — Revisión adversarial de la implementación**

```text
Usa adversarial-reviewer para revisar la implementación de NIV-5
contra la especificación y sus criterios de aceptación.
Solo lectura; devuelve hallazgos relevantes. No modifiques archivos
ni estados.
```

**Resultado y revisión humana:** la revisión adversarial detectó un
error confirmado: un JSON muy anidado respondía 500 en lugar de 400
durante la transformación. También señaló huecos de pruebas,
documentación desactualizada y una sospecha sobre `VARCHAR` pendiente
de comprobar. No modificó archivos ni estados. NIV-5 permanecía
«En revisión»; la corrección y su verificación quedaban pendientes.

**Continuación — Correcciones tras la revisión adversarial**

```text
Corrige el 500 rechazando los valores no permitidos antes de la
transformación, sin recorrer recursivamente el contenido.
Conserva null en los opcionales y añade pruebas de regresión
contra el endpoint real con cuerpos y campos muy anidados.

Comprueba la sospecha de VARCHAR en db-test y corrige la comparación
de OpenAPI para contrastarla con README §4. Actualiza la documentación
obsoleta y el comentario de Jira con los resultados reales.

Mi orden de ejecutar apply-change fue la aprobación de la especificación.
No inventes el modelo histórico pendiente en prompts.md.

Ejecuta las comprobaciones afectadas y la suite e2e.
Mantén NIV-5 en revisión, sin commits.
```

**Resultado y revisión humana:** el usuario confirmó que su orden de
ejecutar `/openspec-apply-change` fue la aprobación de la
especificación. Claude corrigió en el *guard* el 500 causado por
entradas muy anidadas y añadió pruebas de regresión; los 12 casos que
fallaban pasaron a responder 400. Hizo que la prueba de OpenAPI
contraste el documento generado con README §4. Informó que pasaron la
instalación reproducible, build, lint, formato, tipos, 122 pruebas
unitarias y 208 e2e. Los 21 avisos de dependencias permanecían
pendientes.

Confirmó que PostgreSQL trunca el exceso de espacios finales en
escrituras directas sobre `VARCHAR`, sin afectar a la validación de la
API. Quedaron pendientes decidir cómo reflejarlo en la especificación y
completar el modelo histórico en `prompts.md`. NIV-5 seguía
«En revisión», sin commits.

**Continuación — Decisión sobre el comportamiento de `VARCHAR`**

```text
Elijo A. Ajusta la especificación y la documentación para describir
con precisión el comportamiento de VARCHAR: el exceso compuesto
solo por espacios finales puede truncarse en escrituras SQL directas.
La API mantiene la validación acordada.

Mantén NIV-5 en revisión, sin commits.
```

**Resultado y revisión humana:** elegí documentar el comportamiento
de `VARCHAR` sin cambiar código ni migraciones. Claude actualizó la
especificación, el diseño y README §3.2, manteniendo la validación de
la API. Informó que pasaron la validación estricta de OpenSpec, el
formato y 48 pruebas e2e de integridad y OpenAPI; no repitió la suite
completa. Quedaron pendientes actualizar el comentario de Jira y
completar el modelo histórico. NIV-5 seguía «En revisión», sin commits.

**Continuación — Cierre de la tarea 5.3**

```text
Actualiza el comentario de NIV-5 con la decisión A ya resuelta.
En el modelo histórico pendiente, registra «no confirmado».
Comprueba si con ello se completa la tarea 5.3.

Mantén NIV-5 en revisión, sin commits.
```

**Resultado y revisión humana:** por decisión del usuario, el modelo de
«Aprobación final del plan técnico» consta como «no confirmado». Claude
comprobó los requisitos de la tarea 5.3, la completó (25 de 25 tareas)
y actualizó el comentario de NIV-5 en Jira con la decisión resuelta.
Informó validación estricta correcta y 122 pruebas unitarias y 208 e2e
aprobadas. NIV-5 permanecía «En revisión», sin commits.

**Revisión manual:** comprobé la creación con HTTP 201, el listado
con HTTP 200 y la persistencia de la formación con el mismo id tras
reiniciar el backend. Un nombre con solo espacios devolvió HTTP 400.

**Aprobación de cierre:** confirmé que el intento inválido no creó
otro registro y aprobé NIV-5. Solicité registrar mi revisión y moverlo
a «Finalizada», sin iniciar NIV-6 ni crear commits.

Claude registró mi revisión manual y movió NIV-5 a «Finalizada».
No inició NIV-6 ni creó commits.

El cambio OpenSpec se archivó con su especificación sincronizada.
Claude informó que la validación estricta de las specs pasó.

---

### 5. Historias de Usuario

**Prompt 1:**

**Prompt 2:**

**Prompt 3:**

---

### 6. Tickets de Trabajo

**Prompt 1 — Planificación de HU-01 en Jira para la Entrega 2**

- **Herramienta:** Claude Code.
- **Modelo:** opus 5.5.
- **Contexto:** ejecuté Claude Code desde la raíz del repositorio de
  Nivelia, con la documentación de la Entrega 1 en `readme.md` y las
  instrucciones en `CLAUDE.md`. OpenSpec ya estaba inicializado y el MCP
  `atlassian` estaba instalado. Todavía no existían el proyecto de Jira,
  sus tickets ni el scaffolding de frontend y backend. El objetivo era
  organizar HU-01 en Jira y actualizar el estado documentado antes de
  comenzar la especificación y la implementación.

```text
Actúa como analista técnico y responsable de planificación de Nivelia.
Prepara en Jira el trabajo de HU-01 para la Entrega 2 de AI4Devs,
utilizando el MCP atlassian.

Esta ejecución es de planificación y organización. Crea los elementos
en Jira y realiza únicamente los ajustes de documentación indicados
abajo. Todavía no implementes el proyecto.

## 1. Revisa el contexto real

Lee:
- readme.md, especialmente las secciones 2, 3, 4, 5 y 6.
- CLAUDE.md.
- openspec/config.yaml, si existe.
- .claude/skills/priority-ticket/SKILL.md, si existe, solo para conocer
  sus expectativas sobre Jira. No ejecutes esa skill.
- .claude/settings.json, si existe, para conocer los hooks antes de editar.

Comprueba el estado del repositorio y conserva los cambios existentes.
No muestres credenciales, tokens ni valores secretos.

Estado comunicado por el usuario:
- La Entrega 1 ya contiene la documentación del producto.
- OpenSpec ya está instalado e inicializado en este proyecto.
- Se seleccionaron Claude Code y Codex.
- El MCP atlassian está instalado.
- Todavía no se ha creado el proyecto de Nivelia ni sus tickets en Jira.
- No existen frontend, backend, esquema Prisma, migraciones ni Docker Compose.
- La rama prevista para esta entrega es feature/entrega-2-dg.

Verifica lo que puedas antes de afirmarlo. No reinstales OpenSpec,
no actualices herramientas y no modifiques sus skills o enlaces.

## 2. Alcance que debes planificar

Implementar únicamente HU-01: registrar y consultar formaciones.

Historia:
Como persona que estudia en varias plataformas,
quiero registrar mis formaciones y verlas en un solo listado,
para saber qué estoy estudiando y dónde.

Definición de terminado:
Crear una formación desde «Añadir formación», verla en
«Mis formaciones», recargar la página y comprobar que continúa
en el listado porque está persistida en PostgreSQL.

La demo será local, de un solo usuario y sin autenticación.

Conserva los criterios de aceptación de HU-01 del README, incluyendo:
- Guardar con solo nombre y tipo.
- Validación de campos y de URL.
- Los siete tipos de formación.
- Enlaces externos seguros cuando exista URL.
- Estado vacío con la acción «Añadir formación».
- «Sin temario» para las formaciones de este primer flujo.

Stack:
- Frontend: React, TypeScript y Vite.
- Interfaz: Tailwind CSS 4 y shadcn/ui con Radix.
- Backend: NestJS y TypeScript, monolito modular.
- Persistencia: PostgreSQL y Prisma.
- API REST con OpenAPI.
- Vitest en frontend.
- Jest y Supertest con PostgreSQL de prueba en backend.
- Playwright para el flujo completo.

El contrato, los campos, las longitudes, los valores del enum y las
respuestas HTTP deben proceder del README y de CLAUDE.md.

Aclara en los tickets que la conversión de cadenas vacías a null
corresponde exclusivamente a los campos opcionales. Un name vacío
después de recortar espacios debe rechazarse.

No añadas login, usuarios, feedback, temarios, avance, sugerencias de IA,
importación desde URL, landing, despliegue, CI/CD, circuit breaker,
observabilidad ni evals a esta planificación. Se incorporarán en
trabajos posteriores.

## 3. Prepara Jira mediante MCP atlassian

Primero descubre las operaciones disponibles y comprueba el acceso.
Consulta los proyectos antes de crear nada.

- Si ya existe un proyecto inequívocamente identificado como Nivelia,
  reutilízalo.
- Si no existe, crea un proyecto de software llamado Nivelia.
- Usa NIV como clave si está disponible.
- Si NIV pertenece a otro proyecto, no lo reutilices ni modifiques:
  informa del conflicto y solicita una clave alternativa.
- Si el MCP no permite crear proyectos, indica exactamente qué debe
  crear el usuario desde Jira. No afirmes que el proyecto se creó.
- Si hay varios proyectos candidatos y no puedes distinguirlos,
  solicita únicamente ese dato.

Consulta los tipos de incidencia, los campos obligatorios, los estados
y las relaciones disponibles en el proyecto seleccionado. Utiliza
los valores reales; no inventes nombres ni identificadores.

Busca posibles incidencias existentes de HU-01 y sus tareas antes de
crearlas para evitar duplicados. Si una operación falla o su respuesta
es ambigua, verifica si se creó el elemento antes de reintentar.

No modifiques la configuración global de Jira ni proyectos ajenos.

## 4. Crea la historia y sus tareas

Crea una historia:
«HU-01 — Registrar y consultar formaciones».

Incluye:
- Historia de usuario.
- Alcance.
- Criterios de aceptación verificables del README.
- Definición de terminado del flujo.
- Exclusiones.
- Referencias a las secciones relevantes del README.

Crea las siguientes tareas vinculadas a esa historia. Si Jira admite
subtareas, puedes usarlas; si no, usa tareas con una relación disponible.
Conserva la trazabilidad de los tres tickets originales del README.

A. [Especificación] Preparar HU-01 con OpenSpec
- OpenSpec ya está inicializado: no incluir su instalación como trabajo.
- Preparar propuesta, diseño, requisitos y tareas usando el workflow
  instalado en el proyecto.
- Incluir los requisitos de scaffolding, persistencia, API, interfaz
  y verificación.
- Mantener coherencia con README y CLAUDE.md.
- Identificar decisiones técnicas pendientes y revisar la especificación
  antes de implementar.
- Esta tarea se ejecutará después; no generes los artefactos ahora.

B. [Scaffolding] Inicializar frontend y backend
- Crear las aplicaciones conforme a la estructura prevista del README.
- Preparar rutas y layout del dashboard, organización por funcionalidad
  y separación de responsabilidades.
- Preparar NestJS y la organización necesaria para HU-01.
- Configurar Tailwind CSS 4 y shadcn/ui con Radix.
- Preparar scripts reales de desarrollo, build, lint y pruebas según
  las herramientas elegidas.
- Documentar los requisitos y comandos comprobados.
- No crear implementaciones de HU-02, HU-03 o HU-04.
- Criterio: ambas aplicaciones arrancan y compilan; la conexión real
  del flujo se completa en las tareas siguientes.

C. [Base de datos] Crear Formation y la migración de formations
- Corresponde al Ticket 1 de la sección 6 del README.
- Incluir Docker Compose para PostgreSQL local, configuración de Prisma,
  DATABASE_URL y .env.example.
- Definir Formation y FormationType según el README.
- Respetar UUID, tipos, longitudes, campos opcionales, timestamps y
  mapeo de nombres.
- Generar, revisar y aplicar la primera migración.
- Comprobar que se aplica sobre una base de datos vacía.
- No crear blocks ni lessons en este primer flujo.
- El índice sobre created_at figura como propuesta en el README:
  conservarlo como decisión pendiente para la especificación,
  sin presentarlo como implementado o aprobado.

D. [Backend] Implementar POST /formations y GET /formations
- Corresponde al Ticket 2 de la sección 6 del README.
- Controlador, servicio, DTO y acceso compartido mediante Prisma.
- ValidationPipe global y rechazo de campos adicionales.
- Normalización y validación conforme al contrato.
- POST devuelve 201 y el recurso creado.
- GET devuelve 200 y un array por createdAt descendente.
- CORS para el origen configurado del frontend.
- Documentación OpenAPI coherente con el README.
- Pruebas de validación e integración contra PostgreSQL de prueba,
  separado de la base de desarrollo.

E. [Frontend] Construir «Añadir formación» y «Mis formaciones»
- Corresponde al Ticket 3 de la sección 6 del README.
- Formulario y listado conectados a la API real.
- Cliente HTTP separado de los componentes.
- Tipos y validaciones coherentes con el contrato.
- Estados de carga, vacío, envío y error.
- Etiquetas en español, navegación con teclado y campos etiquetados.
- Enlaces externos seguros.
- Mostrar «Sin temario» sin implementar HU-02.
- Pruebas del formulario con Vitest.
- Incluir la prueba Playwright «crear → recargar → sigue en el listado»,
  ya prevista en el Ticket 3 original.

F. [Verificación y documentación] Comprobar HU-01 y preparar evidencia
- Ejecutar build, lint y las pruebas implementadas.
- Comprobar el flujo completo con frontend, backend y PostgreSQL reales.
- Registrar comandos ejecutados, resultados y comprobaciones pendientes.
- Documentar instalación, entorno, migración y arranque.
- Preparar las instrucciones para demostrar el flujo local y grabar
  un video de 2–3 minutos como evidencia de la entrega.
- Actualizar README y prompts.md con lo efectivamente realizado.
- Reutilizar las pruebas de los tickets anteriores; no duplicarlas.

Para cada tarea escribe:
- Objetivo.
- Alcance y actividades.
- Dependencias.
- Criterios de aceptación verificables.
- Fuera de alcance.
- Referencia al ticket original del README, cuando corresponda.

Orden previsto:
A → B → C → D → E → F.

Representa las dependencias con las relaciones reales disponibles.
Si Jira no dispone de una relación adecuada, descríbelas explícitamente
en cada tarea.

Deja los elementos en el estado inicial del proyecto.
No los marques «En curso» ni «Hecho».
No asignes fechas, responsables o estimaciones que no se hayan acordado.
No crees tareas de funcionalidades futuras.

## 5. Ajusta únicamente CLAUDE.md

Después de verificar el estado local y las operaciones de Jira:

- Sustituye la afirmación de que OpenSpec no está inicializado por
  el estado comprobado.
- Cambia «Tras inicializar OpenSpec...» para reflejar que ya existe
  la estructura y que la especificación de HU-01 sigue pendiente.
- Reordena el flujo: Jira → especificación OpenSpec y revisión →
  scaffolding → PostgreSQL/Prisma/migración → API → frontend →
  verificación y documentación.
- Actualiza el estado de Jira únicamente con lo realmente creado
  o encontrado, incluyendo la clave confirmada del proyecto.
- Conserva el resto de las instrucciones.

No modifiques readme.md ni prompts.md en esta ejecución.
No generes código ni artefactos de cambios OpenSpec.
No instales dependencias, levantes contenedores, ejecutes migraciones,
hagas commits, push o PRs.
No invoques /priority-ticket ni comiences a implementar.

## 6. Resultado final

Devuelve:
1. Proyecto Jira utilizado y enlace.
2. Tabla con claves, tipos, títulos, estado y enlaces de la historia
   y las tareas realmente creadas o reutilizadas.
3. Dependencias establecidas y cualquier limitación del MCP.
4. Resumen de los ajustes realizados en CLAUDE.md.
5. Siguiente paso concreto: tomar la tarea de especificación de HU-01
   con OpenSpec.

Distingue claramente lo confirmado de lo pendiente.
Si falta una capacidad o permiso, completa las operaciones independientes
que sí sean posibles e informa del bloqueo sin inventar resultados.
```

**Resultado y revisión humana:** pendiente de ejecución y revisión.

**Prompt 2 — Ajuste del orden de trabajo de HU-01**

- **Herramienta:** Claude Code.
- **Modelo:** Opus 5.5.
- **Contexto:** HU-01 y sus tareas ya están creadas en Jira. Se necesita actualizar la sección 6 del README para incluir
  especificación, scaffolding y verificación, y comprobar su coherencia con CLAUDE.md.

```text
Revisa la coherencia entre readme.md y CLAUDE.md respecto al orden de trabajo de HU-01 para la Entrega 2.

Actualiza únicamente la sección 6 del README para reflejar:
1. Especificación y revisión con OpenSpec.
2. Scaffolding de frontend y backend.
3. PostgreSQL, Prisma, modelo Formation y migración.
4. Endpoints del backend.
5. Formulario y listado del frontend.
6. Verificación del flujo completo y documentación.

Conserva el contenido de los tres tickets originales y aclara que las tareas previas y de cierre complementan esos tickets.

Indica que los estados, responsables, prioridades y dependencias operativas se consultan en Jira.

Comprueba que CLAUDE.md coincide y modifícalo solo si encuentras una contradicción. No alteres el alcance de HU-01 ni presentes trabajo pendiente como realizado.

No modifiques prompts.md, no cambies Jira, no generes código ni crees commits. Al terminar, resume los cambios.
```

**Resultado y revisión humana:** pendiente de ejecución y revisión.

**Prompt 3 — Ajuste de NIV-2 para especificar el scaffolding**

- **Herramienta:** Claude Code.
- **Modelo:** Opus 5.5.
- **Contexto:** se decidió especificar primero el scaffolding de frontend y backend. El objetivo es ajustar NIV-2 en Jira y detectar los cambios necesarios en README y AGENTS.md, sin editar todavía esos documentos ni generar código.

```text
Vamos a concentrar el primer cambio de OpenSpec en el scaffolding
de frontend y backend de Nivelia.

Consulta NIV-2 y NIV-3 en Jira y lee el README y las instrucciones
del proyecto.

Ajusta NIV-2:
- Título: [Especificación] Preparar el scaffolding de frontend
  y backend con OpenSpec.
- Objetivo: definir y revisar la estructura y configuración inicial
  de ambas aplicaciones antes de implementarlas.
- Alcance frontend: React + TypeScript + Vite, Tailwind CSS 4,
  shadcn/ui con Radix y la organización prevista en el README.
- Alcance backend: NestJS + TypeScript como monolito modular,
  con separación de responsabilidades.
- Incluir configuración base de desarrollo, build, lint y pruebas.
- Criterios: propuesta, diseño, requisitos y tareas revisados;
  validación del cambio sin errores; comprobaciones previstas
  para verificar el arranque y build de ambas aplicaciones.
- Fuera de alcance: implementar el scaffolding, configurar
  PostgreSQL o Prisma, crear migraciones e implementar HU-01.

Conserva su relación con HU-01 y el bloqueo sobre NIV-3.
No cambies responsables, prioridades ni estados.
No crees tickets duplicados ni modifiques otros tickets.

Comprueba si este ajuste contradice el README o AGENTS.md.
Si hay contradicciones, enuméralas y propone los cambios mínimos,
sin editar esos archivos todavía.

Después presenta un plan breve para trabajar NIV-2 con OpenSpec:
revisaré cada artefacto antes de generar el siguiente.

En esta ejecución solo ajusta el ticket y presenta el plan.
No generes archivos de OpenSpec, no instales dependencias,
no escribas código ni crees commits.
```

**Ajuste posterior de alcance**
No ejecutes el plan anterior. Hemos acordado organizar Nivelia
en dos etapas:

1. Preparación de la base técnica, sin utilizar OpenSpec todavía.
2. Desarrollo de HU-01 mediante OpenSpec, dirigido manualmente
   por el usuario, con revisión de cada artefacto.

Alinea los tickets existentes y la documentación con este acuerdo:

- NIV-2: preparación y revisión del plan técnico de la base.
  Incluir decisiones de herramientas, estructura, configuración
  y comprobaciones. No exigir artefactos ni validación de OpenSpec.
- NIV-3: implementar el scaffolding de frontend y backend.
- NIV-4: preparar PostgreSQL local, Prisma, conexión y variables
  de entorno. Separar de esta preparación el modelo Formation
  y su migración, que pertenecen al desarrollo posterior de HU-01.

Consulta las descripciones reales antes de editar. Conserva el
trabajo previsto: no elimines los requisitos de Formation ni su
migración. Reubícalos explícitamente en la tarea de backend de HU-01,
antes de implementar los endpoints.

En las tareas de implementación de HU-01, deja indicado que primero
prepararemos y revisaremos la especificación correspondiente mediante
OpenSpec. No generes esas especificaciones ahora.

Conserva los tickets existentes, su trazabilidad con HU-01 y el orden:
plan técnico → scaffolding → entorno de BD → desarrollo de HU-01
→ verificación. No cambies responsables, prioridades ni estados.

Actualiza README y AGENTS.md para reflejar estas dos etapas.
Conserva la estructura del README y comprueba que CLAUDE.md sigue
importando AGENTS.md. No alteres los prompts históricos.

Esta ejecución solo ajusta Jira y documentación. No instales
dependencias, no generes código ni archivos de OpenSpec, no levantes
contenedores, no ejecutes migraciones ni crees commits.

Al terminar, muestra los cambios realizados y el plan técnico
propuesto para preparar la base. Espera mi revisión antes de construir.

**Resultado y revisión humana:** Claude actualizó únicamente el título y la descripción de NIV-2, conservando sus relaciones, responsable, prioridad y estado. Identificó diferencias con README y AGENTS.md. No modificó archivos ni generó artefactos de OpenSpec. Tras revisar el resultado, decidí preparar primero la base técnica y utilizar OpenSpec después para HU-01. El plan propuesto no se ejecutó.

**Resultado del ajuste y revisión humana:** Claude informó que actualizó
los siete tickets de Jira, la sección 6 del README y AGENTS.md para
separar la preparación de la base técnica del desarrollo de HU-01
mediante OpenSpec. Conservó responsables, prioridades, estados y la
cadena de dependencias. Reubicó Formation y su migración en la tarea
de backend. Comprobó la importación de AGENTS.md desde CLAUDE.md.
No generó código ni artefactos de OpenSpec. El plan técnico quedó
pendiente de mi revisión.

Claude actualizó los tickets de Jira, la sección 6 del README y
AGENTS.md para separar la preparación de la base técnica del
desarrollo de HU-01 mediante OpenSpec. Conservó responsables,
prioridades, estados y dependencias. Trasladó el modelo Formation
y su migración a la tarea de backend. No generó código ni artefactos
de OpenSpec. El plan técnico quedó pendiente de mi revisión.


**Revisión del plan técnico**

- **Modelo:** Opus 5.5.

```text
Vamos a cerrar el plan técnico de NIV-2. Acepto estas decisiones:

- Node 24, fijando en .nvmrc la versión exacta comprobada.
- npm, con frontend y backend independientes y sus respectivos lockfiles.
- React Router para el frontend.
- ESLint y Prettier configurados explícitamente en ambas aplicaciones.
- Frontend en 5173 y backend en 3000, previa comprobación de disponibilidad.
- PostgreSQL de desarrollo y de pruebas en servicios separados,
  con credenciales y almacenamiento separados.
- Las herramientas de pruebas previstas en el README.

Comprueba la compatibilidad de las versiones propuestas antes de
cerrar el plan. Para NIV-4, define cómo comprobar la conexión de Prisma
sin crear modelos ni tablas ficticias. Formation y su migración
siguen correspondiendo a NIV-5.

Registra el plan y estas decisiones en NIV-2. Muévelo a «En curso»
mientras completas esta revisión y después a «En revisión» si cumple
sus criterios. No lo marques como finalizado: revisaré el resultado.

No implementes NIV-3 ni NIV-4, no instales dependencias, no generes
código ni artefactos de OpenSpec y no crees commits.

Devuelve el plan definitivo, las comprobaciones realizadas y cualquier
decisión que siga pendiente.
```

**Resultado de la revisión:** Claude registró el plan técnico y movió
NIV-2 a «En revisión». Detectó que el puerto 3000 estaba ocupado.
Quedaron pendientes la elección del puerto del backend y la versión
de PostgreSQL. No instaló dependencias ni generó código.


**Aprobación final del plan técnico**

- **Modelo:** no confirmado.

```text
Acepto el puerto 3001 para el backend y PostgreSQL 18 para Nivelia.
No detengas ni modifiques contenedores de otros proyectos.

Actualiza el plan de NIV-2 con estas decisiones. Mantén:
- Frontend: 5173.
- Backend: 3001.
- PostgreSQL de desarrollo: 5432.
- PostgreSQL de pruebas: 5433.
- Las variables de entorno correspondientes.

Aclara en el plan que la compatibilidad consultada en npm es
preliminar: se confirmará con instalación, build, lint y pruebas
en NIV-3 y NIV-4. Si aparecen conflictos, informa del motivo;
no uses --force ni --legacy-peer-deps para ocultarlos.

En NIV-4 comprueba la configuración oficial de PostgreSQL 18,
incluidas las rutas de persistencia de su imagen Docker.
Mantén documentada la incertidumbre sobre Prisma sin modelos;
no crees modelos ficticios para resolverla.

Con estas condiciones, apruebo el plan técnico. Registra la aprobación
y mueve NIV-2 a «Finalizada» si sus criterios de planificación están
cumplidos. Las verificaciones de implementación pertenecen a NIV-3
y NIV-4 y no deben declararse ejecutadas.

No comiences todavía NIV-3, no instales dependencias ni generes código.
Devuelve el estado final de NIV-2 y cualquier pendiente.
```

**Resultado y revisión humana:** Claude registró la aprobación del
plan y movió NIV-2 a «Finalizada». Quedaron establecidos el backend
en 3001 y PostgreSQL 18, con servicios separados para desarrollo y
pruebas. La compatibilidad y las comprobaciones de implementación
quedan pendientes para NIV-3 y NIV-4. No instaló dependencias ni
generó código. NIV-3 quedó desbloqueado.

---

### 7. Pull Requests

**Prompt 1:**

**Prompt 2:**

**Prompt 3:**
