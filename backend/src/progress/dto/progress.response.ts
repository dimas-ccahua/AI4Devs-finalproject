import { ApiProperty, ApiSchema } from '@nestjs/swagger';

// Describe en OpenAPI el avance de una formación.
@ApiSchema({ name: 'Progress' })
export class ProgressResponse {
  @ApiProperty({ type: 'integer', minimum: 0 })
  totalLessons: number;

  @ApiProperty({ type: 'integer', minimum: 0 })
  completedLessons: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100,
    nullable: true,
    description:
      'Lecciones completadas sobre el total, redondeado hacia abajo. ' +
      '`null` si la formación no tiene lecciones.',
  })
  percentage: number | null;
}

// Describe en OpenAPI la próxima lección pendiente.
@ApiSchema({ name: 'NextLesson' })
export class NextLessonResponse {
  @ApiProperty({ type: 'string', format: 'uuid' })
  id: string;

  @ApiProperty({ type: 'string' })
  title: string;

  @ApiProperty({ type: 'string', format: 'uuid' })
  blockId: string;

  @ApiProperty({ type: 'string' })
  blockTitle: string;
}
