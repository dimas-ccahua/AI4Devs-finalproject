import {
  Body,
  Controller,
  Delete,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiConsumes,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrors } from '../common/api-errors';
import { IdParam } from '../common/id-param';
import { CreateBlockDto, UpdateBlockDto } from './dto/block.dto';
import { BlockResponse } from './dto/block.response';
import { MoveDto } from './dto/move.dto';
import {
  BlockRequestGuard,
  MoveRequestGuard,
} from './guards/syllabus-request.guards';
import { SyllabusService } from './syllabus.service';
import type { BlockView } from './syllabus.select';

const uuid = (name: string) =>
  ApiParam({ name, type: 'string', format: 'uuid' });

// Los guards solo se aplican a los manejadores con cuerpo.
@ApiTags('Syllabus')
@Controller()
export class BlocksController {
  constructor(private readonly syllabus: SyllabusService) {}

  @Post('formations/:formationId/blocks')
  @UseGuards(BlockRequestGuard)
  @ApiOperation({
    operationId: 'createBlock',
    summary: 'Añadir un bloque al temario de una formación',
    description:
      'Crea un bloque al final de los bloques de la formación, con o sin ' +
      'temario previo. Se crea sin lecciones.',
  })
  @uuid('formationId')
  @ApiConsumes('application/json')
  @ApiCreatedResponse({ type: BlockResponse, description: 'Bloque creado.' })
  @ApiErrors(400, 404, 413, 415, 500)
  createBlock(
    @IdParam('formationId') formationId: string,
    @Body() dto: CreateBlockDto,
  ): Promise<BlockView> {
    return this.syllabus.createBlock(formationId, dto);
  }

  @Patch('blocks/:blockId')
  @UseGuards(BlockRequestGuard)
  @ApiOperation({
    operationId: 'updateBlock',
    summary: 'Editar el título de un bloque',
    description: 'No cambia la posición del bloque ni sus lecciones.',
  })
  @uuid('blockId')
  @ApiConsumes('application/json')
  @ApiOkResponse({ type: BlockResponse, description: 'Bloque actualizado.' })
  @ApiErrors(400, 404, 413, 415, 500)
  updateBlock(
    @IdParam('blockId') blockId: string,
    @Body() dto: UpdateBlockDto,
  ): Promise<BlockView> {
    return this.syllabus.updateBlock(blockId, dto);
  }

  @Delete('blocks/:blockId')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'deleteBlock',
    summary: 'Eliminar un bloque',
    description:
      'Elimina el bloque y todas sus lecciones. Los demás bloques conservan ' +
      'su orden relativo.',
  })
  @uuid('blockId')
  @ApiNoContentResponse({ description: 'Bloque eliminado.' })
  @ApiErrors(404, 500)
  deleteBlock(@IdParam('blockId') blockId: string): Promise<void> {
    return this.syllabus.deleteBlock(blockId);
  }

  @Post('blocks/:blockId/move')
  @HttpCode(204)
  @UseGuards(MoveRequestGuard)
  @ApiOperation({
    operationId: 'moveBlock',
    summary: 'Subir o bajar un bloque una posición',
    description:
      'Lo intercambia con su vecino. Subir el primero o bajar el último ' +
      'responde 409 sin cambiar nada.',
  })
  @uuid('blockId')
  @ApiConsumes('application/json')
  @ApiNoContentResponse({ description: 'Bloque movido.' })
  @ApiErrors(400, 404, 409, 413, 415, 500)
  moveBlock(
    @IdParam('blockId') blockId: string,
    @Body() dto: MoveDto,
  ): Promise<void> {
    return this.syllabus.moveBlock(blockId, dto.direction);
  }
}
