import { Body, Controller, Put, UseGuards } from '@nestjs/common';
import {
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrors } from '../common/api-errors';
import { IdParam } from '../common/id-param';
import { LessonResponse } from '../syllabus/dto/lesson.response';
import type { LessonView } from '../syllabus/syllabus.select';
import { SetCompletionDto } from './dto/completion.dto';
import { SetCompletionRequestGuard } from './guards/set-completion-request.guard';
import { ProgressService } from './progress.service';

@ApiTags('Progress')
@Controller()
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Put('lessons/:lessonId/completion')
  @UseGuards(SetCompletionRequestGuard)
  @ApiOperation({
    operationId: 'setLessonCompletion',
    summary: 'Marcar o desmarcar una lección como completada',
    description:
      '`completed: true` la marca como completada y `completed: false` la ' +
      'devuelve a pendiente. Es idempotente: repetir el mismo valor responde ' +
      '`200` y no cambia nada. No cambia su posición ni su bloque. Un ' +
      'identificador sin lección, o con formato no válido, responde 404.',
  })
  @ApiParam({ name: 'lessonId', type: 'string', format: 'uuid' })
  @ApiConsumes('application/json')
  @ApiOkResponse({ type: LessonResponse, description: 'La lección.' })
  @ApiErrors(400, 404, 413, 415, 500)
  setCompletion(
    @IdParam('lessonId') lessonId: string,
    @Body() dto: SetCompletionDto,
  ): Promise<LessonView> {
    return this.progress.setCompleted(lessonId, dto.completed);
  }
}
