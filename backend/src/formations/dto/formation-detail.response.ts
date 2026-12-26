import { ApiProperty, ApiSchema } from '@nestjs/swagger';
import { BlockResponse } from '../../syllabus/dto/block.response';
import { FormationListItemResponse } from './formation-list-item.response';

// Describe en OpenAPI la formación con su avance y su temario.
@ApiSchema({ name: 'FormationDetail' })
export class FormationDetailResponse extends FormationListItemResponse {
  @ApiProperty({ type: () => [BlockResponse] })
  blocks: BlockResponse[];
}
