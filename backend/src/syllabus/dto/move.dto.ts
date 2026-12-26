import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const MOVE_DIRECTIONS = ['UP', 'DOWN'] as const;
export type MoveDirection = (typeof MOVE_DIRECTIONS)[number];

@ApiSchema({ name: 'MoveRequest' })
export class MoveDto {
  @ApiProperty({
    type: 'string',
    enum: MOVE_DIRECTIONS,
    description:
      'UP sube una posición y DOWN la baja, intercambiando con su vecino.',
  })
  @IsIn(MOVE_DIRECTIONS)
  direction: MoveDirection;
}
