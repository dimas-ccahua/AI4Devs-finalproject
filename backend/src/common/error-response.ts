import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';

// Formato de error de Nest. Solo describe el contrato en OpenAPI.
@ApiSchema({ name: 'ErrorResponse' })
export class ErrorResponse {
  @ApiProperty({ type: 'integer' })
  statusCode: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiPropertyOptional({ type: 'string' })
  error?: string;
}
