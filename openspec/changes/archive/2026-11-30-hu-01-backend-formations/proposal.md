# Proposal

## Why

Nivelia todavía no puede guardar ni mostrar formaciones: el backend solo tiene el scaffolding y la conexión a PostgreSQL. HU-01 (Jira NIV-5, README §3.2, §4 y §6, Tickets 1 y 2) es el primer flujo de la Entrega 2 y bloquea el formulario y el listado del frontend (NIV-6).

## What Changes

- Persistencia: enum `FormationType`, modelo `Formation` y primera migración versionada (tabla `formations`), con una restricción que impide un `name` vacío o solo con espacios y sin índice sobre `created_at` por ahora.
- `POST /formations`: valida, normaliza y guarda una formación; solo admite `application/json`; responde `201` con el recurso, o `400`, `413` (cuerpo de más de 102400 bytes) o `415` con `ErrorResponse`.
- `GET /formations`: responde `200` con todas las formaciones, la más reciente primero, sin paginación.
- Validación global de entradas: campos no permitidos rechazados (también claves como `__proto__` o `constructor`), U+0000 y suplentes sueltos rechazados, URL con usuario o contraseña rechazadas, recorte solo de strings, sin conversión automática de otros tipos, opcionales vacíos a `null`.
- CORS para el origen configurado del frontend.
- Documentación OpenAPI generada por el backend, coherente con README §4.
- Pruebas unitarias del DTO y pruebas de integración contra la base de datos de prueba.

Fuera de alcance: temario (`blocks`, `lessons`), avance, sugerencias de IA, edición o borrado de formaciones, autenticación, paginación, frontend y despliegue.

## Capabilities

### New Capabilities

- `formation-registry`: registrar y consultar las formaciones del usuario a través de la API, con sus reglas de validación, persistencia, formato de errores, acceso desde el frontend y documentación del contrato.

### Modified Capabilities

Ninguna: `openspec/specs/` está vacío.

## Impact

- **API:** dos endpoints nuevos (`POST /formations`, `GET /formations`) y la documentación OpenAPI. No hay cambios incompatibles.
- **Código:** módulo `backend/src/formations/`, configuración de la aplicación Nest y pruebas en `backend/`.
- **Datos:** primera migración en `backend/prisma/migrations/`; tabla y tipo enum nuevos en PostgreSQL.
- **Dependencias nuevas:** `class-validator`, `class-transformer` y `@nestjs/swagger`.
- **Configuración:** el backend pasa a usar `FRONTEND_ORIGIN`, ya documentada en `backend/.env.example`.
- **Documentación:** `readme.md`, `AGENTS.md` (comandos y estado) y `prompts.md`.
