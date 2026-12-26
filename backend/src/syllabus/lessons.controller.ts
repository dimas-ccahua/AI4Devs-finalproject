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
import { CreateLessonDto, UpdateLessonDto } from './dto/lesson.dto';
import { LessonResponse } from './dto/lesson.response';
import { MoveDto } from './dto/move.dto';
import {
  LessonRequestGuard,
  MoveRequestGuard,
} from './guards/syllabus-request.guards';
import { SyllabusService } from './syllabus.service';
import type { LessonView } from './syllabus.select';

const uuid = (name: string) =>
  ApiParam({ name, type: 'string', format: 'uuid' });

// Los guards solo se aplican a los manejadores con cuerpo.
@ApiTags('Syllabus')
@Controller()
export class LessonsController {
  constructor(private readonly syllabus: SyllabusService) {}

  @Post('blocks/:blockId/lessons')
  @UseGuards(LessonRequestGuard)
  @ApiOperation({
    operationId: 'createLesson',
    summary: 'Añadir una lección a un bloque',
    description:
      'Crea la lección al final de las lecciones del bloque. `description` ' +
      'es opcional.',
  })
  @uuid('blockId')
  @ApiConsumes('application/json')
  @ApiCreatedResponse({ type: LessonResponse, description: 'Lección creada.' })
  @ApiErrors(400, 404, 413, 415, 500)
  createLesson(
    @IdParam('blockId') blockId: string,
    @Body() dto: CreateLessonDto,
  ): Promise<LessonView> {
    return this.syllabus.createLesson(blockId, dto);
  }

  @Patch('lessons/:lessonId')
  @UseGuards(LessonRequestGuard)
  @ApiOperation({
    operationId: 'updateLesson',
    summary: 'Editar el título y la descripción de una lección',
    description:
      '`title` es obligatorio. Una `description` omitida conserva su valor; ' +
      'vacía o `null` la borra. No cambia su posición ni su bloque.',
  })
  @uuid('lessonId')
  @ApiConsumes('application/json')
  @ApiOkResponse({ type: LessonResponse, description: 'Lección actualizada.' })
  @ApiErrors(400, 404, 413, 415, 500)
  updateLesson(
    @IdParam('lessonId') lessonId: string,
    @Body() dto: UpdateLessonDto,
  ): Promise<LessonView> {
    return this.syllabus.updateLesson(lessonId, dto);
  }

  @Delete('lessons/:lessonId')
  @HttpCode(204)
  @ApiOperation({
    operationId: 'deleteLesson',
    summary: 'Eliminar una lección',
    description:
      'Elimina solo esa lección. Su bloque y las demás lecciones no cambian.',
  })
  @uuid('lessonId')
  @ApiNoContentResponse({ description: 'Lección eliminada.' })
  @ApiErrors(404, 500)
  deleteLesson(@IdParam('lessonId') lessonId: string): Promise<void> {
    return this.syllabus.deleteLesson(lessonId);
  }

  @Post('lessons/:lessonId/move')
  @HttpCode(204)
  @UseGuards(MoveRequestGuard)
  @ApiOperation({
    operationId: 'moveLesson',
    summary: 'Subir o bajar una lección una posición',
    description:
      'La intercambia con su vecina dentro del bloque; nunca cambia de ' +
      'bloque. Subir la primera o bajar la última responde 409 sin cambiar nada.',
  })
  @uuid('lessonId')
  @ApiConsumes('application/json')
  @ApiNoContentResponse({ description: 'Lección movida.' })
  @ApiErrors(400, 404, 409, 413, 415, 500)
  moveLesson(
    @IdParam('lessonId') lessonId: string,
    @Body() dto: MoveDto,
  ): Promise<void> {
    return this.syllabus.moveLesson(lessonId, dto.direction);
  }
}
