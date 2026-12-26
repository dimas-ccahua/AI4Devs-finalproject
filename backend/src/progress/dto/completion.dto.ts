import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

// Sin conversión de tipos: `"true"` o `1` no son booleanos (400).
@ApiSchema({ name: 'SetCompletionRequest' })
export class SetCompletionDto {
  @ApiProperty({
    type: 'boolean',
    description:
      '`true` marca la lección como completada y `false` la devuelve a ' +
      'pendiente. Es obligatorio.',
  })
  @IsBoolean()
  completed: boolean;
}
