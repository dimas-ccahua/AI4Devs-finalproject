import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { FormationType } from '../../generated/prisma/enums';
import { formationTypeProperty } from './formation-type.api';

// Describe en OpenAPI el registro que devuelve la API.
@ApiSchema({ name: 'Formation' })
export class FormationResponse {
  @ApiProperty({ type: 'string', format: 'uuid' })
  id: string;

  @ApiProperty({ type: 'string' })
  name: string;

  @ApiProperty(formationTypeProperty)
  type: FormationType;

  @ApiProperty({ type: 'string', nullable: true })
  category: string | null;

  @ApiProperty({ type: 'string', nullable: true })
  institution: string | null;

  @ApiProperty({ type: 'string', nullable: true })
  url: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;
}
