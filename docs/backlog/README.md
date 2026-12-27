# Backlog de Nivelia — instantánea para la entrega

**Fecha de extracción: 2026-12-27.** Copia de lo que consta en Jira ese día, solo de lectura: no se modificó ninguna incidencia al extraerla.

> **Esto es una instantánea para la entrega, no la fuente de verdad.**
> **Jira sigue gestionando el trabajo** (estado, alcance, criterios y subtareas) y **OpenSpec especifica el comportamiento** (`openspec/specs/`). Si algo de aquí difiere de Jira o de las specs vigentes, mandan ellos. Estos archivos no se mantienen a mano: si Jira cambia, hay que volver a extraerlos.

## Historias

| HU | Jira | Proyecto | Estado en Jira | Subtareas | Archivo | Specs vigentes | Cambio archivado |
|---|---|---|---|---|---|---|---|
| **HU-01** Registrar y consultar formaciones | [NIV-1](https://technanobig.atlassian.net/browse/NIV-1) (tipo «Flujo de trabajo») | `NIV` (Entrega 2, histórico) | **Finalizada** | 6 tareas vinculadas (NIV-2 a NIV-7), todas «Finalizada» | [hu-01-registrar-y-consultar-formaciones.md](hu-01-registrar-y-consultar-formaciones.md) | [`formation-registry`](../../openspec/specs/formation-registry/spec.md), [`formation-registry-ui`](../../openspec/specs/formation-registry-ui/spec.md) | [`2026-11-30-hu-01-backend-formations`](../../openspec/changes/archive/2026-11-30-hu-01-backend-formations/), [`2026-12-03-hu-01-frontend-formations`](../../openspec/changes/archive/2026-12-03-hu-01-frontend-formations/) |
| **HU-02** Organizar el temario de una formación | [KAN-2](https://technanobig.atlassian.net/browse/KAN-2) (Historia) | `KAN` (Entrega Final) | **Completado** | 4 (KAN-3 a KAN-6), todas «Completado» | [hu-02-organizar-el-temario.md](hu-02-organizar-el-temario.md) | [`syllabus`](../../openspec/specs/syllabus/spec.md), [`syllabus-ui`](../../openspec/specs/syllabus-ui/spec.md) | [`2026-12-26-hu-02-syllabus`](../../openspec/changes/archive/2026-12-26-hu-02-syllabus/) |
| **HU-03** Marcar lecciones y consultar el avance | [KAN-7](https://technanobig.atlassian.net/browse/KAN-7) (Historia) | `KAN` | **Completado** | 4 (KAN-8 a KAN-11), todas «Completado» | [hu-03-marcar-lecciones-y-avance.md](hu-03-marcar-lecciones-y-avance.md) | [`progress`](../../openspec/specs/progress/spec.md), [`progress-ui`](../../openspec/specs/progress-ui/spec.md) | [`2026-12-26-hu-03-progress`](../../openspec/changes/archive/2026-12-26-hu-03-progress/) |
| **HU-04** Recibir sugerencias de proyectos de práctica | [KAN-12](https://technanobig.atlassian.net/browse/KAN-12) (Historia) | `KAN` | **Completado** | 4 (KAN-13 a KAN-16), todas «Completado» | [hu-04-sugerencias-de-proyectos.md](hu-04-sugerencias-de-proyectos.md) | [`suggestions`](../../openspec/specs/suggestions/spec.md), [`suggestions-ui`](../../openspec/specs/suggestions-ui/spec.md), [`local-ai`](../../openspec/specs/local-ai/spec.md) | [`2026-12-26-hu-04-suggestions`](../../openspec/changes/archive/2026-12-26-hu-04-suggestions/) |

Las specs de HU-02, HU-03 y HU-04 también actualizaron otras vigentes (por ejemplo, `syllabus-ui` y `progress-ui` con HU-04, o `formation-registry-ui` con HU-02 y HU-03); el detalle está al final de cada archivo.

### Cierre o aprobación registrados en Jira

| HU | Comentario de Jira | Fecha |
|---|---|---|
| HU-01 | NIV-1, comentario 10017 («Cierre de HU-01») | 2026-12-04 |
| HU-02 | KAN-2, comentario 10050 («Aprobación de HU-02») | 2026-12-26 |
| HU-03 | KAN-7, comentario 10051 («Aprobación de HU-03») | 2026-12-26 |
| HU-04 | KAN-12, comentario 10055 («Aprobación de HU-04 por el usuario») | 2026-12-26 |

## Qué contiene cada archivo

Identificador HU, clave y enlace reales de Jira; la formulación «Como…, quiero…, para…»; alcance, exclusiones y criterios de aceptación **conservando su contenido**; las subtareas con clave, título, descripción y estado; y las secciones «Dependencias» y «Definition of Done».

## Qué no se ha copiado ni inventado

* **Dependencias y Definition of Done: solo cuando están documentadas.**
    * **HU-01**: sí están documentadas en NIV-1 y sus tareas (vínculos «Blocks» NIV-2 → NIV-3 → NIV-4 → NIV-5 → NIV-6 → NIV-7, secciones «Dependencias» y «Definición de terminado»).
    * **HU-02, HU-03 y HU-04**: **no** están documentadas como secciones ni como vínculos en Jira, y cada archivo lo indica. HU-03 solo documenta que reutiliza lo de HU-02 y que modifica dos specs vigentes. No se han añadido retrospectivamente.
* **Tallas, estimaciones y story points: no existen en Jira** para estas historias ni sus subtareas; no se han añadido.
* **Prioridades: no se copian.** Jira muestra «Medium» en todas las incidencias; no se trata aquí como una priorización decidida.
* **Criterios técnicos:** se copian los de Jira tal cual. No se reformulan ni se presentan como aprobados otros distintos. Donde el comportamiento posterior difiere de la redacción de Jira (por ejemplo, el criterio 8 de NIV-1), se indica como observación y se remite a las specs vigentes.

## Diferencias y particularidades conocidas de Jira (conservadas, no corregidas)

* **HU-01.** NIV-1 es de tipo «Flujo de trabajo» porque el proyecto `NIV` no tenía el tipo «Historia». Su criterio 8 («Sin temario» en el listado) lo superó HU-02 (KAN-2, criterio 11) y lo reintrodujo HU-03 como estado del avance; NIV-1 no se actualizó en Jira.
* **HU-02.** KAN-3 dice «Cubre los 10 criterios de aceptación de KAN-2», pero KAN-2 tiene 11.
* **HU-03.** KAN-7 conserva frases que describen el estado anterior a HU-03 («hoy el detalle no puede mostrar avance»).
* **HU-04.** La descripción de KAN-16 conserva su redacción de planificación («queda pendiente hasta que el usuario autorice…») aunque la comprobación con el modelo real se hizo el 2026-12-26; el resultado consta en KAN-12.

## Cómo se extrajo y se verificó

Se leyeron en Jira, solo en lectura, las 4 historias y sus 18 incidencias hijas (6 tareas de NIV-1 y 4 subtareas por cada historia de `KAN`), es decir, 22 incidencias en total (NIV-1 a NIV-7 y KAN-2 a KAN-16), con su descripción, estado, responsable, etiquetas, fechas, vínculos y comentarios de cierre. La copia se contrastó después con Jira (resultado en la sección siguiente).

## Resultado de la verificación contra Jira (2026-12-27)

Las 22 incidencias se volvieron a leer en Jira (solo lectura) y se compararon con estos archivos. **Resultado: la copia es fiel a Jira.**

* **Coinciden en las 22:** clave, enlace, título, tipo, estado, responsable, etiquetas, fechas de creación y de última actualización, descripciones, criterios de aceptación (uno por uno y en el mismo orden), subtareas con su descripción y estado, y los vínculos «Blocks» de NIV-2 a NIV-7.
* **Sin vínculos ni estimaciones:** KAN-2 a KAN-16 no tienen vínculos de incidencia ni campos de estimación, talla o story points, y KAN-2, KAN-7 y KAN-12 no tienen una sección «Definición de terminado»; por eso esos apartados dicen «no documentada».
* **Comentarios citados:** existen con ese identificador, incidencia y fecha (NIV-1 10017, KAN-2 10050, KAN-7 10051, KAN-12 10055).
* **Enlaces:** los 44 enlaces relativos de estos archivos apuntan a rutas que existen.
* **Diferencias que no son de texto:** el orden de algunas secciones no es idéntico al de Jira (por ejemplo, en NIV-1 las exclusiones van aquí antes de los criterios y en Jira después de las etapas; en KAN-2 «Entra» y «Queda fuera» van aquí como «Alcance» y «Exclusiones»), y los encabezados «Definition of Done» y «Dependencias» de HU-02 a HU-04 son **encabezados añadidos** para decir que no están documentadas. En HU-01 su contenido sí es el de Jira («Definición de terminado» y «Dependencias»). Nada de esto cambia el contenido copiado.

**Límites de la verificación.** La comparación del texto se hizo leyéndolo, no con una herramienta de diferencias automática, así que una discrepancia de una sola palabra en un párrafo muy largo (sobre todo en KAN-12) podría haberse escapado. No se verificó el nombre de los proyectos de Jira («Nivelia» y «nivelia 1»), porque las respuestas no lo incluyen. Los comentarios de las incidencias que no son de cierre o aprobación (varias de NIV-2 a NIV-7 y los comentarios 10052 a 10054 de KAN-12) no se copian aquí; los archivos citan solo los de cierre y aprobación.
