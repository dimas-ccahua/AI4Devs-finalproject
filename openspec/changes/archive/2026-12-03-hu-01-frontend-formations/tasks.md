# Tasks

Antes de empezar: el usuario ha revisado la especificación y la rama es `feature/entrega-2-dg`.

Reglas para todas las tareas:

- No se modifica el contrato ni el código del backend. Si algo lo exige, se consulta al usuario antes.
- No se añaden dependencias npm sin consultarlo.

## 1. Base, cliente HTTP y entorno de pruebas

- [x] 1.1 Generar `input`, `label` y `native-select` con shadcn; verificar el diff (sin dependencias nuevas ni cambios ajenos), `npm run build` y `npm run lint`
- [x] 1.2 Crear los tipos del contrato, `listFormations`, `createFormation` y `ApiError` en `src/lib/api/` (D3), documentar `VITE_API_URL` y `VITE_API_TIMEOUT_MS` en `.env.example` y crear `frontend/.env` solo si no existe; verificar con Vitest la URL base con y sin barra final, su ausencia sin petición, el límite por defecto, configurado y no válido, la lectura del cuerpo dentro del límite, cabeceras y cuerpo, 201 sin leer el cuerpo, 200, listado con estructura incompatible (no es una lista, elemento `null`, array o sin `id`, `name` o `type`, `type` desconocido, opcionales ausentes o de otro tipo, campos adicionales admitidos), 400 con lista y con texto, 413, 415, otro `4xx`, 500, fallo de red, tiempo límite y ausencia de reintentos
- [x] 1.3 Configurar el entorno aislado de Playwright (D7); verificar con `npm run test:e2e` que las pruebas actuales pasan con los servidores en 3002 y 5174, con los puertos de desarrollo ocupados o libres; que `backend/dist` no cambia; que una `DATABASE_URL_TEST` igual a la de desarrollo se rechaza sin mostrar la URL; que falla con `db-test` sin la tabla o inaccesible sin alterar sus datos ni volúmenes (basta una URL de prueba que apunte a una base inexistente); y, con un nombre único creado por la API de 3002, que está en la base de prueba y no en la de desarrollo

## 2. Reglas del formulario

- [x] 2.1 Crear las etiquetas de tipo y la validación pura (D4); verificar con Vitest los siete tipos, obligatorios, recorte, opcionales a `null`, cada límite exacto y excedido con emojis, U+0000, suplentes sueltos y las URL válidas e inválidas de las specs `formation-registry-ui` y `formation-registry`, como pruebas de regresión: todas las que ya se rechazaban siguen rechazándose, con puerto fuera de rango, corchetes, `<` y credenciales (también con host no ASCII), y la excepción de D4 en cada rama (`https://a\u0870b.com`, `https://@a\u0870b.com`, host con `%` y con `xn--`)
- [x] 2.2 Crear la asignación de errores del servidor (D6); verificar con Vitest, usando los mensajes reales de la API, cada campo, varios a la vez, texto y lista, mensajes no reconocidos y los estados 413 y 415

## 3. Navegación y «Mis formaciones»

- [x] 3.1 Crear las rutas, la pantalla de ruta desconocida y de fallo, el foco al cambiar de ruta y el enlace del encabezado (D1, D8), y actualizar el layout y sus pruebas; verificar con Vitest ruta desconocida, fallo de una vista, foco tras navegar y no en la carga inicial (con `StrictMode`), y con `npm test` y `npm run test:e2e`
- [x] 3.2 Crear el hook y la vista del listado; verificar con Vitest carga con rol de estado, vacío con acción, error con rol de alerta, datos incompatibles (error con reintento, sin estado vacío ni listado parcial), tiempo límite, reintento y su foco, nueva petición al volver a entrar, orden, datos completos y solo obligatorios, etiquetas de los siete tipos, «Sin temario», y enlace en minúsculas, en mayúsculas, ausente y con esquema no admitido; verificar con `npm test`

## 4. «Añadir formación»

- [x] 4.1 Crear la vista del formulario y su ruta; verificar con Vitest etiquetas, opciones del selector, foco al abrir y al cancelar, cancelar sin petición, errores en cliente sin petición, texto recortado, corregir y reenviar, foco en el primer campo inválido, descripción accesible y saltos de línea eliminados por el campo
- [x] 4.2 Conectar el envío; verificar con Vitest el cuerpo enviado, botón deshabilitado sin doble envío (también con Intro), estado «Guardando» con su advertencia y foco, vuelta al listado reemplazando el historial, errores 400 por campo y general, 413 y 415 con datos conservados y foco
- [x] 4.3 Tratar el resultado incierto y la salida durante un envío (D6, D9); verificar con Vitest sin respuesta, tiempo límite y 500 (aviso, campos, foco, enlace en pestaña nueva, ningún reenvío automático y una sola petición al reenviar a mano), y respuesta correcta y fallida tardías tras salir, también con un formulario nuevo abierto y con `StrictMode`

## 5. Extremo a extremo

- [x] 5.1 Añadir las pruebas contra el backend real: alta con teclado → listado con foco en el encabezado → «atrás» no vuelve al formulario → recargar → sigue; enlace en pestaña nueva con la petición interceptada y sin `opener`; `https://exa%20mple.com` rechazada por la API con el error junto al campo; `https://a\u0870b.com` aceptada por la API y visible con su enlace; regreso desde el encabezado en pantalla pequeña. Verificar con `npm run test:e2e`
- [x] 5.2 Añadir las pruebas de listado vacío y con error con reintento, interceptando la petición del listado; verificar con `npm run test:e2e`

## 6. Verificación y documentación

- [x] 6.1 Ejecutar en `frontend/` `npm run build`, `npm run lint`, `npm run format:check`, `npm test` y `npm run test:e2e`, y después, no a la vez, en `backend/` `npm test` y `npm run test:e2e`; registrar los resultados
- [x] 6.2 Con los servidores de desarrollo, recorrer manualmente: crear → recargar → sigue; el formulario solo con teclado; y el estado de error deteniendo el backend (si lo arrancó el usuario, con su permiso). El estado vacío solo si la base de desarrollo ya está vacía, sin borrar datos. Registrar lo observado y lo no comprobado
  - Resultado (2026-12-03): el usuario recorrió manualmente los cinco puntos de la revisión manual en sus servidores de desarrollo y informó que funcionan bien, incluido el estado de error con el backend detenido. No comprobó manualmente el estado vacío (sí está cubierto por pruebas automáticas). No aportó el detalle por punto; este registro se limita a esa declaración. La persistencia y el teclado tienen además respaldo automático en `formations.spec.ts`. No comprobado: lectores de pantalla, Firefox y Safari.
- [x] 6.3 Actualizar README (§1.3, §1.4 con la copia de `frontend/.env`, §2.3, §2.5 y §2.6 con las condiciones de las e2e), `AGENTS.md` (estado, comandos y puertos de Playwright) y `prompts.md`, incluida la excepción de generar los cuatro artefactos juntos; verificar que los comandos documentados funcionan tal como están escritos
- [x] 6.4 Contrastar la implementación con la spec y la trazabilidad y entregar los resultados al usuario

## Trazabilidad de criterios de NIV-6

| Criterio | Tareas | Prueba o evidencia |
|---|---|---|
| Especificación revisada antes de implementar | Condición previa | Aprobación del usuario |
| Crear con nombre y tipo; aparece sin recargar | 4.2, 5.1 | Vitest y Playwright |
| Tras recargar sigue en el listado | 5.1, 6.2 | Playwright y manual |
| Vacíos o URL inválida: error en el campo, sin petición (excepción aprobada: URL cuyo host contiene caracteres no ASCII, `%` o `xn--` que el navegador no analiza; se envía y decide la API, con el error en el campo) | 2.1, 4.1, 5.1 | Vitest y Playwright |
| Selector con los siete tipos en español | 2.1, 4.1 | Vitest |
| Enlace en pestaña nueva solo si hay URL | 3.2, 5.1 | Vitest y Playwright |
| «Sin temario» | 3.2 | Vitest |
| Estado vacío con la acción | 3.2, 5.2 | Vitest y Playwright |
| Teclado y etiquetas visibles | 4.1, 5.1, 6.2 | Etiquetas: Vitest; teclado: Playwright y manual |
| Pasan Vitest y Playwright | 6.1 | `npm test` y `npm run test:e2e` |
| Estados de carga y error, incluida una respuesta de estructura incompatible; envío y errores 400 (alcance) | 2.2, 3.2, 4.2 | Vitest |

## Trazabilidad de la spec

V: Vitest. P: Playwright. M: manual.

| Requisito | Escenarios | Tareas y prueba |
|---|---|---|
| Mostrar «Mis formaciones» | Listado; Volver a entrar | 3.2 V |
| | Pantalla pequeña | 5.1 P |
| Mostrar los datos | Todos; Solo obligatorios; Etiquetas | 3.2 V |
| Enlazar la formación | Con URL | 3.2 V; 5.1 P |
| | Mayúsculas; Sin URL o no admitido | 3.2 V |
| Estado del listado | Cargando; Reintento; Datos incompatibles; Campos no usados | 1.2, 3.2 V |
| | Sin formaciones; Error | 3.2 V; 5.2 P |
| Limitar la espera | Listado sin respuesta | 1.2, 3.2 V |
| | Alta sin respuesta | 1.2, 4.3 V |
| | Otro límite; Límite no válido | 1.2 V |
| Ofrecer el formulario | Abrir; Selector; Cancelar | 4.1 V |
| Obligatorios | Faltan ambos; En blanco; Corregir | 2.1, 4.1 V |
| Textos como la API | Emojis; Recortado; No almacenables | 2.1, 4.1 V |
| Validar la URL | No válida; Válida; Siguen bloqueadas sin petición | 2.1, 4.1 V |
| | Excepción: decide la API | 2.1, 4.1 V; 5.1 P |
| | Rechazo solo en la API | 2.2 V; 5.1 P |
| | Saltos de línea | 4.1 V |
| Guardar | Solo obligatorios; Envío en curso | 4.2 V |
| | Persistencia | 5.1 P; 6.2 M |
| Errores al guardar | 400 de campo; sin campo; Otros | 2.2, 4.2 V |
| Resultado incierto | Sin respuesta, límite o servidor; Consultar; Reenvío manual | 4.3 V |
| Salir durante un envío | Respuesta correcta; Fallo tardío | 4.3 V |
| No volver al formulario | Atrás | 4.2 V; 5.1 P |
| Foco | Abrir y cancelar | 4.1 V |
| | Tras guardar | 4.2 V; 5.1 P |
| | Carga inicial | 3.1 V |
| | Reintentar | 3.2 V |
| | Envío fallido | 4.2, 4.3 V |
| Rutas y fallos | Ruta desconocida; Fallo de la vista | 3.1 V |
| Teclado | Alta con teclado | 5.1 P; 6.2 M |
| | Campo con error; Avisos y estados | 3.2, 4.1, 4.3 V |

Sin verificación prevista: lo que anuncia un lector de pantalla, otros navegadores y URL con diferencias entre analizadores distintas de las de D4.

## Workflow follow-up

- Mover NIV-6 a «En revisión» cuando el usuario indique que está listo.
- Commit, push y PR solo con autorización explícita del usuario.
- Archivar el cambio cuando el usuario lo pida.

## Mejoras pendientes (revisión final, no bloquean NIV-6)

- El enlace «Nivelia» no indica en su nombre accesible que lleva a «Mis formaciones» (valorar `aria-label`).
- Pulsar «Nivelia» o «Mis formaciones» estando ya en `/` no mueve el foco ni vuelve a consultar el listado (cumple la spec a la letra).
- Sin `VITE_API_URL`, el listado muestra «Comprueba tu conexión»; el formulario sí distingue el error de configuración.
- La región «Guardando…» se inserta ya con el foco; algunos lectores de pantalla podrían no anunciarla (no verificado).

Aprobación (2026-12-03): el usuario aprobó NIV-6 y aceptó dejar las cuatro mejoras anteriores como pendientes.
