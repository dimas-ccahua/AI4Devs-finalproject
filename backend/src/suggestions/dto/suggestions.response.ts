import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';

// Describe en OpenAPI una lección citada por una idea.
@ApiSchema({ name: 'SuggestionLesson' })
export class SuggestionLessonResponse {
  @ApiProperty({ type: 'string', format: 'uuid' })
  id: string;

  @ApiProperty({ type: 'string' })
  title: string;

  @ApiProperty({ type: 'string' })
  blockTitle: string;
}

// Describe en OpenAPI una idea de proyecto.
@ApiSchema({ name: 'Suggestion' })
export class SuggestionResponse {
  @ApiProperty({ type: 'string' })
  title: string;

  @ApiProperty({ type: 'string', description: 'Descripción breve.' })
  description: string;

  @ApiProperty({
    type: 'string',
    description: 'Qué existiría al terminar el proyecto.',
  })
  expectedOutcome: string;

  @ApiProperty({
    type: () => [SuggestionLessonResponse],
    minItems: 1,
    description: 'Lecciones completadas que respaldan la idea.',
  })
  lessons: SuggestionLessonResponse[];
}

// Describe en OpenAPI la respuesta de las sugerencias.
@ApiSchema({ name: 'SuggestionsResponse' })
export class SuggestionsResponse {
  @ApiProperty({
    type: () => [SuggestionResponse],
    minItems: 1,
    maxItems: 3,
  })
  suggestions: SuggestionResponse[];
}

// Error de la operación de sugerencias: `ErrorResponse` más un motivo (422) o
// el tiempo restante (429).
@ApiSchema({ name: 'SuggestionsErrorResponse' })
export class SuggestionsErrorResponse {
  @ApiProperty({ type: 'integer' })
  statusCode: number;

  @ApiProperty({ type: 'string' })
  message: string;

  @ApiPropertyOptional({ type: 'string' })
  error?: string;

  @ApiPropertyOptional({
    type: 'string',
    enum: [
      'NO_COMPLETED_LESSONS',
      'CONTENT_TOO_LARGE',
      'GENERATION_IN_PROGRESS',
      'CONTENT_CHANGED',
    ],
    description:
      'Solo en el 422 (sin lecciones completadas o contenido demasiado ' +
      'grande) y en el 409 (generación en curso, o las lecciones citadas ' +
      'cambiaron mientras se generaba y la respuesta se descartó).',
  })
  reason?: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    description: 'Solo en el 429: segundos hasta poder volver a pedir.',
  })
  retryAfterSeconds?: number;
}

// Describe en OpenAPI el límite de peticiones de generación configurado. No
// incluye cuántas quedan: solo lo que está configurado.
@ApiSchema({ name: 'SuggestionsLimit' })
export class SuggestionsLimitResponse {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    description: 'Peticiones de generación permitidas por ventana.',
  })
  maxRequests: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    description: 'Duración de la ventana, en segundos.',
  })
  windowSeconds: number;
}
