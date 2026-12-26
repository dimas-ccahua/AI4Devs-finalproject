import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { BlockResponse } from '../../syllabus/dto/block.response';
import { FormationResponse } from './formation.response';

// Describe en OpenAPI la formación con su temario.
@ApiSchema({ name: 'FormationDetail' })
export class FormationDetailResponse extends FormationResponse {
  @ApiProperty({ type: () => [BlockResponse] })
  blocks: BlockResponse[];
}
