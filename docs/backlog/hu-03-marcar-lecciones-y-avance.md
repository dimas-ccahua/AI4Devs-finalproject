# HU-03 — Marcar lecciones y consultar el avance

> **Instantánea del backlog para la entrega.** Copia fiel de Jira extraída el **2026-12-27**. Jira sigue gestionando el trabajo y OpenSpec especifica el comportamiento; si algo difiere, mandan Jira (estado y alcance) y las specs vigentes (comportamiento). Ver el [índice](README.md).

| Campo | Valor en Jira |
|---|---|
| Identificador de la historia | **HU-03** |
| Clave de Jira | [**KAN-7**](https://technanobig.atlassian.net/browse/KAN-7) (proyecto `KAN`, «nivelia 1») |
| Tipo de incidencia | Historia |
| Estado | **Completado** |
| Responsable | sin asignar |
| Etiquetas | ninguna |
| Creada / actualizada | 2026-12-26 14:36 / 2026-12-26 16:25 (hora de Jira, UTC−5) |
| Aprobación | Comentario 10051 de KAN-7 («Aprobación de HU-03», 2026-12-26) |

## Historia de usuario

**Como** persona que retoma una formación,
**quiero** marcar las lecciones que terminé y ver mi avance y la próxima lección pendiente,
**para** continuar desde donde lo dejé.

## Alcance

**Entra**

* Marcar y desmarcar una lección desde el detalle de la formación (`/formations/:formationId`).
* Avance = lecciones completadas / total, como porcentaje entero redondeado hacia abajo.
* Próxima lección pendiente: la primera sin completar según el orden de bloques y lecciones.
* Avance y próxima lección visibles en el detalle y en «Mis formaciones».
* Persistencia al recargar (`completed_at` en `lessons`; `NULL` = pendiente; migración aditiva). El porcentaje no se guarda: se calcula al consultar.
* Se reutiliza lo de HU-02: detalle y editor, una sola operación a la vez, recarga tras cada operación correcta (sin cambios optimistas), `createJsonRequestGuard`, API falsa de Vitest y patrón de pruebas.

## Exclusiones (fuera de alcance)

* Sugerencias con IA (HU-04).
* Fecha de completado visible, historial y estadísticas.
* Marcar un bloque entero.
* Sincronizar el progreso con otras plataformas.
* Cambios en la edición del temario.

## Decisiones acordadas (2026-12-26)

* «Sin temario» cuando no hay lecciones, incluidas las formaciones que solo tienen bloques vacíos.
* En «Mis formaciones» la próxima lección es texto (título de la lección y de su bloque), sin enlace propio; el enlace del nombre de la formación lleva al detalle.
* Desmarcar no pide confirmación.
* Al marcar o desmarcar hay tres tratamientos de fallo: la API rechaza el cambio con un error de cliente (criterio 10), «no encontrada» `404` (criterio 10) y resultado incierto (criterio 11). Son resultado incierto la pérdida de conexión, el tiempo de espera y **cualquier error 5xx**: en ellos no se afirma que el cambio no se guardó, se ofrece recargar y no se reintenta automáticamente.

## Criterios de aceptación

1. **Dado que** una lección está pendiente, **cuando** la marco como completada, **entonces** se muestra completada y sigue así tras recargar.
2. **Dado que** una lección está completada, **cuando** la desmarco, **entonces** vuelve a pendiente, también tras recargar. Desmarcar no pide confirmación.
3. **Dado que** una formación tiene 10 lecciones y 4 completadas, **cuando** consulto el avance, **entonces** veo «40 %». Con 1 de 3 veo «33 %» (se redondea hacia abajo).
4. **Dado que** una formación no tiene lecciones (incluidas las que solo tienen bloques vacíos), **cuando** consulto el avance, **entonces** veo «Sin temario» en lugar de un porcentaje y no hay próxima lección.
5. **Dado que** hay lecciones pendientes, **cuando** consulto la formación, **entonces** veo como próxima lección la primera pendiente según el orden de bloques y lecciones, aunque haya completadas después. Se muestran su título y el de su bloque.
6. **Dado que** todas las lecciones están completadas, **cuando** consulto la formación, **entonces** veo «100 %» y no se muestra próxima lección pendiente.
7. El avance y la próxima lección pendiente se ven en «Mis formaciones» y en el detalle, y coinciden para la misma formación. En «Mis formaciones» la próxima lección es texto, sin enlace propio.
8. El avance y la próxima lección se recalculan tras cualquier cambio del temario: si borro una lección o un bloque, o muevo una lección, reflejan el temario actual. Editar el título o la descripción de una lección no cambia su estado.
9. Una lección nueva nace pendiente. Las lecciones que ya existían antes de la migración quedan pendientes.
10. **Rechazo de la API y «no encontrada».** **Dado que** la API responde al marcar o desmarcar con un error de cliente (4xx), **cuando** ocurre, **entonces** veo un aviso de que la API rechazó el cambio y el estado mostrado no cambia. Si la respuesta es «no encontrada» (identificador inexistente o con formato no UUID, `404`), el detalle se recarga y avisa, como en HU-02.
11. **Resultado incierto.** **Dado que** se pierde la conexión, se agota el tiempo de espera (15 s) o la API responde con un error 5xx al marcar o desmarcar, **cuando** ocurre, **entonces** veo un aviso que dice que no se sabe si el cambio se guardó, con la opción de recargar el detalle. No se reintenta automáticamente, no se recarga solo y no se afirma que el servidor no guardó el cambio.
12. Marcar y desmarcar sigue la regla de una operación a la vez: con una en curso, los controles son `aria-disabled` y abrir otro formulario o confirmación se ignora.
13. Cada lección tiene un control con nombre accesible que indica a qué lección pertenece. Se puede operar con teclado y el estado completado no se comunica solo con el color. (La comprobación se limita a lo probado; no se declara conformidad de accesibilidad.)

## Notas de contrato

* HU-03 modifica dos specs vigentes: `syllabus-ui` (hoy el detalle no puede mostrar avance) y `formation-registry-ui` (hoy no puede mostrar texto fijo sobre el temario; HU-03 reintroduce «Sin temario» como parte del avance).
* La API de HU-02 rechaza `completedAt` como campo no previsto: marcar una lección será una operación propia, no un campo del `PATCH` de edición (decisión de diseño de la subtarea 1).
* Subtareas: OpenSpec, persistencia y API con pruebas, interfaz, y verificación E2E con documentación.

## Dependencias

**No hay sección de dependencias ni vínculos de incidencia** en Jira (ni entre KAN-7 y sus subtareas ni entre ellas). Lo único documentado en la descripción es que **reutiliza lo de HU-02** (ver «Alcance», último punto) y que **modifica dos specs vigentes** (ver «Notas de contrato»). No se han inferido dependencias adicionales.

## Definition of Done

**No documentada en Jira** para esta historia (no hay una sección «Definición de terminado» ni equivalente). No se ha añadido una a posteriori. Lo que sí consta son los 13 criterios de aceptación de arriba y el comentario de aprobación (10051).

## Subtareas

Las cuatro son de tipo «Subtask», sin asignar, sin etiquetas, creadas el 2026-12-26 14:37 y actualizadas el 2026-12-26 16:25.

| Clave | Título | Estado |
|---|---|---|
| [KAN-8](https://technanobig.atlassian.net/browse/KAN-8) | Especificación OpenSpec de HU-03 | Completado |
| [KAN-9](https://technanobig.atlassian.net/browse/KAN-9) | Persistencia y API del avance con pruebas | Completado |
| [KAN-10](https://technanobig.atlassian.net/browse/KAN-10) | Interfaz del avance y marcado de lecciones | Completado |
| [KAN-11](https://technanobig.atlassian.net/browse/KAN-11) | Verificación E2E y documentación de HU-03 | Completado |

### KAN-8 — Especificación OpenSpec de HU-03

Preparar el cambio de OpenSpec de HU-03 (propuesta, specs, diseño y tareas).

* Capacidad nueva `progress`: marcado, cálculo del avance y próxima lección.
* `syllabus`: el contrato de lección incorpora el estado de completado.
* `formation-registry`: `GET /formations` incluye el avance y la próxima lección.
* `syllabus-ui` y `formation-registry-ui` (MODIFIED): el detalle y el listado muestran avance y próxima lección; «Sin temario» vuelve como parte del avance.
* Diseño: operación propia para marcar/desmarcar; error de cliente y `404` frente a resultado incierto (pérdida de conexión, 15 s y 5xx), criterios 10 y 11 de KAN-7.

Criterios de KAN-7: 1 a 13.

### KAN-9 — Persistencia y API del avance con pruebas

Backend de HU-03.

* Migración aditiva `completed_at` en `lessons` (sin editar migraciones aplicadas; lecciones existentes quedan pendientes).
* Operación para marcar y desmarcar una lección (`404` con identificador inexistente o no UUID; cuerpos inválidos rechazados como en HU-02).
* Avance (porcentaje entero hacia abajo, «Sin temario» sin lecciones) y próxima lección en el detalle y en `GET /formations`.
* Pruebas Jest y e2e: 0/N, 1 de 3, 4 de 10, todas completadas, bloques vacíos, borrado y movimiento de lecciones, `404`, cuerpos inválidos.
* Actualizar README §4 y el contrato OpenAPI a la vez (el test de OpenAPI compara ambos).

Criterios de KAN-7: 1 a 6, 8, 9 y 10.

### KAN-10 — Interfaz del avance y marcado de lecciones

Frontend de HU-03.

* Control accesible por lección en el detalle para marcar y desmarcar (una operación a la vez, `aria-disabled` mientras hay una en curso).
* Avance y próxima lección en el detalle y en «Mis formaciones» (en el listado, texto sin enlace propio).
* Error de cliente (4xx): aviso de rechazo y estado sin cambios. «No encontrada» (`404`): recarga y aviso. Resultado incierto (pérdida de conexión, 15 s o 5xx): aviso que no afirma que no se guardó, con opción de recargar, sin reintento ni recarga automáticos.
* Pruebas Vitest con la API falsa de HU-02 ampliada; adaptar las pruebas de HU-01/HU-02 que prohíben avance o «Sin temario».

Criterios de KAN-7: 1 a 7 y 10 a 13.

### KAN-11 — Verificación E2E y documentación de HU-03

Cierre de HU-03.

* Playwright: marcar, recargar, desmarcar, 0/N y 100 %, avance en el listado y en el detalle.
* Contrastar los 13 criterios de KAN-7 con las pruebas y registrar lo no comprobado.
* Actualizar README, `AGENTS.md` y `docs/prd/`.
* Recoger el resultado y las decisiones para el registro final de IA.

## Specs vigentes y archivo de OpenSpec

* Specs nuevas de esta historia: [`progress`](../../openspec/specs/progress/spec.md) (API) y [`progress-ui`](../../openspec/specs/progress-ui/spec.md) (interfaz).
* Specs que HU-03 actualizó: [`formation-registry`](../../openspec/specs/formation-registry/spec.md), [`syllabus`](../../openspec/specs/syllabus/spec.md), [`syllabus-ui`](../../openspec/specs/syllabus-ui/spec.md) y [`formation-registry-ui`](../../openspec/specs/formation-registry-ui/spec.md).
* Cambio archivado: [`2026-12-26-hu-03-progress`](../../openspec/changes/archive/2026-12-26-hu-03-progress/).

## Observaciones de la instantánea

* Algunas frases de KAN-7 describen el estado **anterior** a HU-03 («hoy el detalle no puede mostrar avance», «hoy no puede mostrar texto fijo»); se conservan tal cual, porque son parte de la historia aprobada. Las specs vigentes recogen el comportamiento actual.
* HU-04 (KAN-12) modificó después `syllabus-ui` y `progress-ui` para admitir la sección de sugerencias; esto no cambió KAN-7 en Jira.
* Jira no contiene estimaciones, tallas ni story points para esta historia ni sus subtareas, y no se han añadido.
