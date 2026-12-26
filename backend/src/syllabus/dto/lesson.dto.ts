import { ApiSchema } from '@nestjs/swagger';
import { LessonDescription, Title } from './title.decorators';

@ApiSchema({ name: 'CreateLessonRequest' })
export class CreateLessonDto {
  @Title()
  title: string;

  @LessonDescription()
  description?: string | null;
}

// Mismo cuerpo que al crear. La diferencia está en el servidor: al editar, una
// descripción omitida conserva su valor.
@ApiSchema({ name: 'UpdateLessonRequest' })
export class UpdateLessonDto extends CreateLessonDto {}
