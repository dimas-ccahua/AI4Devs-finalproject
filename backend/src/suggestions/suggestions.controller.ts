import {
  Controller,
  Get,
  HttpCode,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiErrors } from '../common/api-errors';
import { ErrorResponse } from '../common/error-response';
import { IdParam } from '../common/id-param';
import {
  SuggestionsErrorResponse,
  SuggestionsLimitResponse,
  SuggestionsResponse,
} from './dto/suggestions.response';
import { SuggestionsRequestGuard } from './guards/suggestions-request.guard';
import { GenerationLimitException } from './suggestions.errors';
import {
  SuggestionsService,
  type SuggestionsLimitView,
  type SuggestionsView,
} from './suggestions.service';

@ApiTags('Suggestions')
@Controller()
export class SuggestionsController {
  constructor(private readonly suggestions: SuggestionsService) {}

  @Get('suggestions/limit')
  @ApiOperation({
    operationId: 'getSuggestionsLimit',
    summary: 'Consultar el límite de peticiones de generación configurado',
    description:
      'Devuelve el máximo de peticiones de generación por ventana y la ' +
      'duración de la ventana. Es de solo lectura: no llama a la IA, no ' +
      'cuenta para el límite y no indica cuántas peticiones quedan.',
  })
  @ApiOkResponse({
    type: SuggestionsLimitResponse,
    description: 'El límite configurado.',
  })
  @ApiErrors(500)
  limit(): SuggestionsLimitView {
    return this.suggestions.getLimit();
  }

  @Post('formations/:formationId/suggestions')
  @HttpCode(200)
  @UseGuards(SuggestionsRequestGuard)
  @ApiOperation({
    operationId: 'createSuggestions',
    summary: 'Pedir de 1 a 3 ideas de proyecto de práctica',
    description:
      'Genera ideas a partir de las lecciones completadas de la formación, ' +
      'con una IA local. Se pide sin cuerpo o con `{}`. Cada idea cita al ' +
      'menos una lección completada de esa formación. Nada se guarda. Con ' +
      'una respuesta inválida de la IA no se devuelve ninguna idea (502). ' +
      'Los errores `409`, `422`, `429` y los rechazos previos no cuentan para ' +
      'el límite de peticiones; tampoco el `503`.',
  })
  @ApiParam({ name: 'formationId', type: 'string', format: 'uuid' })
  @ApiOkResponse({
    type: SuggestionsResponse,
    description: 'De 1 a 3 ideas con las lecciones que las respaldan.',
  })
  @ApiErrors(400, 404, 413, 415, 500)
  @ApiResponse({
    status: 409,
    type: SuggestionsErrorResponse,
    description:
      'Ya hay una generación en curso (`GENERATION_IN_PROGRESS`), o las ' +
      'lecciones citadas cambiaron mientras se generaba y la respuesta se ' +
      'descartó (`CONTENT_CHANGED`): hay que pedirlas de nuevo. Un 409 por ' +
      'cambio sí cuenta para el límite; uno por generación en curso, no.',
  })
  @ApiResponse({
    status: 422,
    type: SuggestionsErrorResponse,
    description:
      'Sin lecciones completadas (`NO_COMPLETED_LESSONS`) o contenido ' +
      'demasiado grande para enviarlo (`CONTENT_TOO_LARGE`).',
  })
  @ApiResponse({
    status: 429,
    type: SuggestionsErrorResponse,
    description: 'Límite de peticiones de generación superado.',
  })
  @ApiResponse({
    status: 502,
    type: ErrorResponse,
    description:
      'La IA falló, agotó el tiempo o devolvió una respuesta inválida.',
  })
  @ApiResponse({
    status: 503,
    type: ErrorResponse,
    description: 'La IA no está disponible (Ollama apagado o modelo ausente).',
  })
  async create(
    @IdParam('formationId') formationId: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SuggestionsView> {
    try {
      return await this.suggestions.suggest(formationId);
    } catch (error) {
      if (error instanceof GenerationLimitException) {
        response.setHeader('Retry-After', String(error.retryAfterSeconds));
      }
      throw error;
    }
  }
}
