import { applyDecorators } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';
import { ErrorResponse } from './error-response';

const DESCRIPTIONS: Record<number, string> = {
  400: 'Datos inválidos o cuerpo que no es un objeto JSON válido.',
  404: 'El elemento indicado no existe, o su identificador no es válido.',
  409: 'No se puede mover el elemento más allá de un extremo.',
  413: 'El cuerpo supera 102400 bytes (100 KiB), ya descomprimido.',
  415: '`Content-Type` ausente o distinto de `application/json`, o codificación de caracteres no admitida.',
  500: 'Error inesperado del servidor.',
};

// Documenta en OpenAPI las respuestas de error con el formato `ErrorResponse`.
export const ApiErrors = (...statuses: number[]): MethodDecorator =>
  applyDecorators(
    ...statuses.map((status) =>
      ApiResponse({
        status,
        type: ErrorResponse,
        description: DESCRIPTIONS[status],
      }),
    ),
  );
