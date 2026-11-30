import type { INestApplication } from '@nestjs/common';
import { setupOpenApi } from './openapi';
import { createValidationPipe } from './validation-pipe';

// Configuración compartida por `main.ts` y las pruebas e2e.
export function configureApp(app: INestApplication): void {
  const frontendOrigin = process.env.FRONTEND_ORIGIN;
  if (frontendOrigin === undefined) {
    throw new Error(
      'FRONTEND_ORIGIN no está definida (ver backend/.env.example)',
    );
  }
  // Vacía no autorizaría ningún origen; `*` los autorizaría todos.
  if (['', '*'].includes(frontendOrigin.trim())) {
    throw new Error(
      'FRONTEND_ORIGIN debe ser un origen concreto, no vacío ni *',
    );
  }

  app.useGlobalPipes(createValidationPipe());
  app.enableCors({ origin: frontendOrigin });
  setupOpenApi(app);
}
