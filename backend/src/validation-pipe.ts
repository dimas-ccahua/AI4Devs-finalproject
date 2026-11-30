import { ValidationPipe } from '@nestjs/common';

// Validación global de las entradas. Sin conversión implícita de tipos.
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });
}
