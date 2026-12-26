import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import {
  NextLessonResponse,
  ProgressResponse,
} from '../../progress/dto/progress.response';
import { FormationResponse } from './formation.response';

// Describe en OpenAPI cada elemento del listado: la formación con su avance y
// su próxima lección, sin el temario.
@ApiSchema({ name: 'FormationListItem' })
export class FormationListItemResponse extends FormationResponse {
  @ApiProperty({ type: () => ProgressResponse })
  progress: ProgressResponse;

  @ApiProperty({
    type: () => NextLessonResponse,
    nullable: true,
    description:
      'Primera lección pendiente según el orden del temario; `null` si no ' +
      'hay ninguna pendiente.',
  })
  nextLesson: NextLessonResponse | null;
}
