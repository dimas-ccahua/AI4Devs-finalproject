# HU-02 — Organizar el temario de una formación

> **Instantánea del backlog para la entrega.** Copia fiel de Jira extraída el **2026-12-27**. Jira sigue gestionando el trabajo y OpenSpec especifica el comportamiento; si algo difiere, mandan Jira (estado y alcance) y las specs vigentes (comportamiento). Ver el [índice](README.md).

| Campo | Valor en Jira |
|---|---|
| Identificador de la historia | **HU-02** |
| Clave de Jira | [**KAN-2**](https://technanobig.atlassian.net/browse/KAN-2) (proyecto `KAN`, «nivelia 1») |
| Tipo de incidencia | Historia |
| Estado | **Completado** |
| Responsable | sin asignar |
| Etiquetas | ninguna |
| Creada / actualizada | 2026-12-21 20:05 / 2026-12-26 03:30 (hora de Jira, UTC−5) |
| Aprobación | Comentario 10050 de KAN-2 («Aprobación de HU-02», 2026-12-26) |

## Historia de usuario

**Como** persona que sigue una formación,
**quiero** organizar su temario en bloques y lecciones desde el detalle de la formación,
**para** tener una estructura que pueda seguir aunque la plataforma original no la muestre.

## Alcance

**Entra:**

* Una pantalla de detalle de formación. Se llega desde un enlace en el nombre, en «Mis formaciones».
* Alta, edición, borrado con confirmación y reordenación (Subir y Bajar) de bloques y lecciones.
* Un temario de dos niveles: bloque → lección.

## Exclusiones (queda fuera)

* Mover lecciones entre bloques.
* Editar o borrar la formación.
* Marcar lecciones y calcular el avance (HU-03).
* Sugerencias con IA (HU-04).
* Pegar un índice en texto.

## Criterios de aceptación

1. **Entrada al detalle.** En «Mis formaciones», el nombre de cada formación es un enlace. Al pulsarlo se abre el detalle, con el nombre y el temario. El enlace externo a la URL de la formación sigue siendo independiente. Si la formación no existe, se muestra un mensaje de «no encontrada» con un camino de vuelta al listado.
2. **Temario vacío.** Si la formación no tiene bloques, el detalle muestra un estado vacío con la acción «Añadir bloque».
3. **Añadir bloque.** Con o sin temario previo, puedo añadir un bloque con un título libre. El bloque aparece al final del orden actual y sigue ahí tras recargar.
4. **Añadir lección.** Puedo añadir a un bloque una lección con título y, opcionalmente, una descripción. Aparece al final de ese bloque y sigue ahí tras recargar.
5. **Editar.** Puedo editar el título de un bloque y el título y la descripción de una lección. El cambio se ve tras recargar.
6. **Reordenar.** Cada bloque, y cada lección dentro de su bloque, tiene las acciones Subir y Bajar. El primer elemento no puede subir y el último no puede bajar. El nuevo orden se mantiene al recargar.
7. **Eliminar un bloque.** Al eliminar un bloque, la aplicación pide confirmación. Si confirmo, desaparecen el bloque y todas sus lecciones. Si cancelo, no cambia nada.
8. **Eliminar una lección.** Al eliminar una lección, la aplicación pide confirmación. Si confirmo, se elimina solo esa lección y el resto del bloque y del temario queda igual. Si cancelo, no cambia nada.
9. **Título obligatorio.** No se puede guardar un bloque ni una lección con el título vacío o solo con espacios. Se indica qué campo falla. El máximo es de 200 caracteres.
10. **Solo dos niveles.** No existe forma de anidar bloques ni lecciones. Los subtítulos internos se escriben en la descripción de la lección.
11. **Listado sin texto fijo.** En “Mis formaciones”, las tarjetas dejan de mostrar el texto fijo “Sin temario”. Si una formación no tiene bloques, su detalle muestra el estado vacío con la acción “Añadir bloque”.

## Dependencias

**No documentadas en Jira**: la descripción de KAN-2 no tiene sección de dependencias y no hay vínculos de incidencia (ni «Blocks» ni de otro tipo) entre KAN-2 y sus subtareas ni entre las propias subtareas. No se han inferido retrospectivamente.

## Definition of Done

**No documentada en Jira** para esta historia (no hay una sección «Definición de terminado» ni equivalente). No se ha añadido una a posteriori. Lo que sí consta son los criterios de aceptación de arriba y el comentario de aprobación (10050).

## Subtareas

Las cuatro son de tipo «Subtask», sin asignar, sin etiquetas, creadas el 2026-12-21 20:05 y actualizadas el 2026-12-26 03:30.

| Clave | Título | Estado |
|---|---|---|
| [KAN-3](https://technanobig.atlassian.net/browse/KAN-3) | Especificación OpenSpec de HU-02 | Completado |
| [KAN-4](https://technanobig.atlassian.net/browse/KAN-4) | Persistencia y API con pruebas | Completado |
| [KAN-5](https://technanobig.atlassian.net/browse/KAN-5) | Interfaz del temario | Completado |
| [KAN-6](https://technanobig.atlassian.net/browse/KAN-6) | Verificación E2E y documentación | Completado |

### KAN-3 — Especificación OpenSpec de HU-02

Propuesta, requisitos y tareas de OpenSpec, revisadas artefacto a artefacto.

* Contraste con README §3.2, §4 y §5.
* Cubre los 10 criterios de aceptación de KAN-2.

### KAN-4 — Persistencia y API con pruebas

* Modelos `Block` y `Lesson` con su migración revisada.
* Lectura de una formación por identificador, incluido el caso «no existe», y de su temario.
* Alta, edición, borrado y reordenación de bloques y lecciones. El borrado de un bloque elimina sus lecciones. El borrado de una lección elimina solo esa lección.
* Pruebas de integración con PostgreSQL de prueba: validación de títulos, orden, borrado en cascada y borrado de una sola lección.

### KAN-5 — Interfaz del temario

* Enlace en el nombre desde «Mis formaciones».
* Detalle con nombre, temario y estado vacío con «Añadir bloque».
* Alta y edición de bloques y lecciones con validación del título.
* Subir y Bajar.
* Borrado con confirmación de bloques y de lecciones.
* Pruebas de componentes.

### KAN-6 — Verificación E2E y documentación

* E2E con un temario pequeño: crear, reordenar, recargar y comprobar que el orden persiste.
* Comprobación manual con un temario de 5 bloques y 20 lecciones como ejemplo. No es un límite del producto.
* Actualizar README (§4, §2.6, §1.4) y `AGENTS.md`.
* Recoger el resultado y las decisiones para el registro final de IA.
* Contrastar lo implementado con la especificación.

## Specs vigentes y archivo de OpenSpec

* Specs nuevas de esta historia: [`syllabus`](../../openspec/specs/syllabus/spec.md) (API) y [`syllabus-ui`](../../openspec/specs/syllabus-ui/spec.md) (interfaz).
* Specs de HU-01 que HU-02 actualizó: [`formation-registry`](../../openspec/specs/formation-registry/spec.md) y [`formation-registry-ui`](../../openspec/specs/formation-registry-ui/spec.md).
* Cambio archivado: [`2026-12-26-hu-02-syllabus`](../../openspec/changes/archive/2026-12-26-hu-02-syllabus/).

## Observaciones de la instantánea

* **Incoherencia en Jira, conservada tal cual:** KAN-3 dice «Cubre los 10 criterios de aceptación de KAN-2», pero KAN-2 contiene **11** criterios (el 11, «Listado sin texto fijo», aparece en la descripción de KAN-2). No se ha corregido en Jira ni aquí; los 11 criterios de arriba son los vigentes de KAN-2.
* La descripción de KAN-2 conserva las comillas curvas (“Sin temario”, “Añadir bloque”) del criterio 11, como en Jira.
* Jira no contiene estimaciones, tallas ni story points para esta historia ni sus subtareas, y no se han añadido.
