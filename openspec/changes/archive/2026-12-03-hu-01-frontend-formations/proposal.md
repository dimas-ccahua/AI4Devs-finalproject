# Proposal

## Why

La API de formaciones ya registra y lista (capacidad `formation-registry`), pero el usuario no tiene interfaz: el frontend solo contiene el layout y una vista de marcador. HU-01 (Jira NIV-6, README §5 y §6, Ticket 3) exige crear una formación desde «Añadir formación», verla en «Mis formaciones» y comprobar que sigue tras recargar.

## What Changes

- «Mis formaciones» pasa a ser la página inicial: carga `GET /formations` y muestra nombre, tipo en español, institución o plataforma, categoría, «Sin temario» y el enlace a la URL cuando existe; con estados de carga, vacío y error con reintento.
- Formulario «Añadir formación» en una vista propia, con los dos campos obligatorios y los tres opcionales, operable solo con teclado.
- Validación en el cliente coherente con el contrato vigente, incluidas las reglas añadidas en NIV-5 (puntos de código, URL sin credenciales, U+0000 y suplentes sueltos).
- Envío con botón deshabilitado, errores `400` en español junto a cada campo y vuelta al listado actualizado tras guardar.
- Tiempo límite de 15 segundos, configurable, para el listado y el alta. Un alta con resultado incierto conserva los campos, avisa, permite consultar el listado y nunca se reenvía sola.
- Salir del formulario durante un envío está permitido; su respuesta tardía no cambia la interfaz.
- Gestión del foco, y pantallas mínimas para rutas desconocidas y fallos de la vista.
- Cliente HTTP y tipos de la API en `frontend/src/lib/`, configurados con `VITE_API_URL`.
- Pruebas de Vitest y de Playwright, incluida «crear → recargar → sigue en el listado», en un entorno aislado (puertos propios, backend real y base de prueba).
- La navegación y las pruebas del layout dejan de usar la vista de marcador «Inicio».

Fuera de alcance: detalle de formación, temario (HU-02), avance (HU-03), sugerencias de IA (HU-04), importación desde URL, landing, autenticación, edición, borrado, paginación, despliegue y cambios en el contrato de la API.

## Capabilities

### New Capabilities

- `formation-registry-ui`: registrar y consultar las formaciones desde el navegador, con sus estados, validación, errores y accesibilidad.

### Modified Capabilities

Ninguna: los requisitos de `formation-registry` no cambian.

## Impact

- **Código:** `frontend/src/app/`, `frontend/src/features/formations/`, `frontend/src/lib/`, `frontend/src/components/ui/` y pruebas del frontend.
- **API:** consume `POST /formations` y `GET /formations` sin modificarlos.
- **Configuración:** el frontend pasa a usar `VITE_API_URL`, que exige copiar `frontend/.env.example` a `frontend/.env`, y admite `VITE_API_TIMEOUT_MS` (15000 por defecto).
- **Pruebas e2e:** Playwright pasa a usar Vite en 5174 y un backend propio en 3002, y necesita `db-test` levantado y migrado. Deja libres los puertos de desarrollo.
- **Dependencias:** no se prevén dependencias npm nuevas; se generan componentes de shadcn/ui.
- **Documentación:** `readme.md`, `AGENTS.md` y `prompts.md`.
