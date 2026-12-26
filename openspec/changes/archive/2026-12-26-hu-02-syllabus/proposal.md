# Proposal

## Why

Una formación registrada (HU-01) solo tiene nombre, tipo y datos de la ficha: el usuario no puede describir su contenido en Nivelia y depende de que la plataforma de origen se lo muestre, si es que lo hace. HU-02 (Jira KAN-2, README §1.2, §3.2 y §5) permite organizar el temario en bloques y lecciones desde el detalle de la formación. Es la base de HU-03 (avance) y HU-04 (sugerencias), que operan sobre lecciones.

Los criterios vigentes son los once de KAN-2. Los de README §5 etiquetados «Entrega 1» son históricos.

## What Changes

- **Detalle de formación.** El nombre de cada formación en «Mis formaciones» pasa a ser un enlace al detalle, que muestra el nombre y el temario, o un estado vacío con la acción «Añadir bloque». Una formación inexistente muestra un mensaje de «no encontrada» con vuelta al listado. El enlace externo a la URL de la formación sigue siendo independiente.
- **Listado.** «Mis formaciones» deja de mostrar el texto fijo «Sin temario» y no lo sustituye por otro indicador. El resto del contenido de las tarjetas no cambia. El estado vacío del detalle conserva la acción «Añadir bloque».
- **Bloques.** Alta con título libre al final del orden (con o sin temario previo), edición del título, eliminación con confirmación (se eliminan también sus lecciones) y reordenación con Subir y Bajar.
- **Lecciones.** Alta con título y descripción opcional al final de su bloque, edición del título y la descripción, eliminación con confirmación (solo esa lección) y reordenación dentro de su bloque con Subir y Bajar.
- **Reglas.** Título obligatorio (no vacío ni solo espacios) y de hasta 200 caracteres en bloques y lecciones. Dos niveles: no se anida; los subtítulos van en la descripción de la lección.
- **Persistencia.** Los cambios y el orden se mantienen al recargar. El modelo de datos de README §3.2 (`Block`, `Lesson`, con `position`) se materializa en una migración nueva, que se revisa antes de aplicarla.
- **API.** Endpoints para leer una formación con su temario y para crear, editar, eliminar y reordenar bloques y lecciones. Su contrato se define en los requisitos y se incorpora a README §4.
- **Pruebas.** Pruebas de integración de la API contra la base de datos de prueba, de componentes de la interfaz y E2E con un temario pequeño (crear, reordenar, recargar y comprobar el orden). La comprobación manual con 5 bloques y 20 lecciones es un ejemplo, no un límite del producto.

### Dentro y fuera de HU-02

Entra: lo anterior.

Queda fuera de HU-02:

- Mover lecciones entre bloques.
- Editar o borrar la formación.
- Marcar lecciones y calcular el avance o la próxima lección (HU-03).
- Sugerencias con IA (HU-04).
- Pegar un índice en texto.

Estas exclusiones delimitan la historia. No fijan por sí solas qué queda fuera del MVP; las decisiones pendientes están en `docs/prd/alcance-mvp.md`.

## Capabilities

### New Capabilities

- `syllabus`: organizar el temario de una formación a través de la API (bloques y lecciones de dos niveles, su orden, validación de títulos, borrado en cascada y persistencia).
- `syllabus-ui`: ver el detalle de una formación y organizar su temario desde el navegador (estado vacío, alta, edición, borrado con confirmación y Subir y Bajar).

### Modified Capabilities

- `formation-registry`: añade la consulta de una sola formación y la respuesta cuando no existe, necesarias para el detalle. Los requisitos de alta y listado no cambian.
- `formation-registry-ui`: el requisito de los datos de cada formación pasa a exigir que el nombre sea un enlace al detalle y a prohibir el texto «Sin temario» y cualquier indicador que lo sustituya. Los demás requisitos de la capacidad no cambian.

## Impact

- **API:** endpoints nuevos para el detalle y el temario; ninguno de los existentes cambia de contrato. Se documentan en OpenAPI y en README §4.
- **Datos:** migración nueva con las tablas `blocks` y `lessons`, claves foráneas con borrado en cascada y unicidad de `position` por padre. Esta propuesta no la genera ni la aplica.
- **Código:** `backend/src/` (módulo del temario), `backend/prisma/` (esquema y migración), `frontend/src/app/` (ruta del detalle), `frontend/src/features/` (detalle y temario), `frontend/src/lib/` (cliente HTTP) y las pruebas de ambas aplicaciones.
- **Dependencias:** no se prevén nuevas; se confirmará en el diseño.
- **Documentación:** `readme.md` (§4, §2.6 y §1.4, y los criterios de §5), `AGENTS.md` y el registro final de IA (KAN-6).

## Decisiones

**Resuelta.** «Sin temario» en «Mis formaciones» (KAN-2, criterio 11). La spec vigente de `formation-registry-ui` exigía ese texto fijo en cada formación, lo que habría sido falso con HU-02. Se retira sin reemplazarlo por otro indicador; el avance, con su propio texto para una formación sin lecciones, es de HU-03.

## Decisiones resueltas por el usuario (2026-12-26)

Ninguna cambió el alcance acordado. El usuario aceptó los comportamientos que KAN-2 no fijaba y que la spec y la implementación adoptaron:

1. **Identificador no válido.** Un identificador con formato no UUID se trata como una formación inexistente (404).
2. **Longitud máxima de la descripción de una lección.** Sin máximo propio; solo la limita el tamaño del cuerpo (100 KiB). Los títulos siguen en 200 caracteres.
3. **Reordenación en los extremos.** La API responde 409 y no cambia nada; la interfaz ya bloquea esas acciones.
4. **Reutilización de HU-01.** El temario aplica las mismas reglas de texto y el mismo límite de espera de 15 s.
5. **README §5.** Ya recoge los 11 criterios de KAN-2 (resuelto al implementar).
