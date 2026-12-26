import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { LessonResponse } from './lesson.response';

// Describe en OpenAPI el bloque que devuelve la API, con sus lecciones en orden.
@ApiSchema({ name: 'Block' })
export class BlockResponse {
  @ApiProperty({ type: 'string', format: 'uuid' })
  id: string;

  @ApiProperty({ type: 'string' })
  title: string;

  @ApiProperty({ type: () => [LessonResponse] })
  lessons: LessonResponse[];
}
