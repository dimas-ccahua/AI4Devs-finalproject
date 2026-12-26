import { ApiSchema } from '@nestjs/swagger';
import { Title } from './title.decorators';

@ApiSchema({ name: 'CreateBlockRequest' })
export class CreateBlockDto {
  @Title()
  title: string;
}

// Editar un bloque exige el mismo cuerpo que crearlo.
@ApiSchema({ name: 'UpdateBlockRequest' })
export class UpdateBlockDto extends CreateBlockDto {}
