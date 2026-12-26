import { ApiProperty, ApiSchema } from '@nestjs/swagger';

// Describe en OpenAPI la lección que devuelve la API.
@ApiSchema({ name: 'Lesson' })
export class LessonResponse {
  @ApiProperty({ type: 'string', format: 'uuid' })
  id: string;

  @ApiProperty({ type: 'string' })
  title: string;

  @ApiProperty({ type: 'string', nullable: true })
  description: string | null;

  @ApiProperty({
    type: 'boolean',
    description: 'Si la lección está marcada como completada.',
  })
  completed: boolean;
}
