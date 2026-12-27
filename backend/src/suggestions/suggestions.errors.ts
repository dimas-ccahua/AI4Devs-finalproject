import {
  ConflictException,
  HttpException,
  UnprocessableEntityException,
} from '@nestjs/common';

export type UnprocessableReason = 'NO_COMPLETED_LESSONS' | 'CONTENT_TOO_LARGE';

// `422` con el motivo, para que la interfaz distinga los dos casos.
export const unprocessable = (
  reason: UnprocessableReason,
  message: string,
): UnprocessableEntityException =>
  new UnprocessableEntityException({
    statusCode: 422,
    error: 'Unprocessable Entity',
    message,
    reason,
  });

export type ConflictReason = 'GENERATION_IN_PROGRESS' | 'CONTENT_CHANGED';

// `409` con el motivo: ya hay una generación en curso, o las lecciones citadas
// cambiaron mientras se generaba y la respuesta se descartó.
export const conflict = (
  reason: ConflictReason,
  message: string,
): ConflictException =>
  new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message,
    reason,
  });

// `429` con el tiempo restante. Habla de peticiones de generación.
export class GenerationLimitException extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    super(
      {
        statusCode: 429,
        error: 'Too Many Requests',
        message: `Generation request limit reached; try again in ${retryAfterSeconds} seconds`,
        retryAfterSeconds,
      },
      429,
    );
  }
}
