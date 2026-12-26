import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { ApiErrors } from '../common/api-errors';
import { IdParam } from '../common/id-param';
import { ErrorResponse } from '../common/error-response';
import type { Formation } from '../generated/prisma/client';
import { CreateFormationDto } from './dto/create-formation.dto';
import { FormationDetailResponse } from './dto/formation-detail.response';
import { FormationResponse } from './dto/formation.response';
import {
  FormationsService,
  type FormationDetail,
  type FormationListItem,
} from './formations.service';
import { FormationListItemResponse } from './dto/formation-list-item.response';
import { CreateFormationRequestGuard } from './guards/create-formation-request.guard';

const internalError = {
  type: ErrorResponse,
  description: 'Error inesperado del servidor.',
};

@ApiTags('Formations')
@Controller('formations')
export class FormationsController {
  constructor(private readonly formations: FormationsService) {}

  // El *guard* solo se aplica a la creación.
  @Post()
  @UseGuards(CreateFormationRequestGuard)
  @ApiOperation({
    operationId: 'createFormation',
    summary: 'Crear una formación',
    description:
      'Registra una formación. Solo `name` y `type` son obligatorios. ' +
      'La formación se crea sin temario.',
  })
  @ApiConsumes('application/json')
  @ApiCreatedResponse({
    type: FormationResponse,
    description: 'Formación creada.',
  })
  @ApiBadRequestResponse({
    type: ErrorResponse,
    description: 'Datos inválidos o cuerpo que no es un objeto JSON válido.',
  })
  @ApiPayloadTooLargeResponse({
    type: ErrorResponse,
    description:
      'El cuerpo supera 102400 bytes (100 KiB), ya descomprimido, o un ' +
      'formulario `urlencoded` supera 1000 parámetros.',
  })
  @ApiUnsupportedMediaTypeResponse({
    type: ErrorResponse,
    description:
      '`Content-Type` ausente o distinto de `application/json`, ' +
      'o codificación de caracteres no admitida.',
  })
  @ApiInternalServerErrorResponse(internalError)
  create(@Body() dto: CreateFormationDto): Promise<Formation> {
    return this.formations.create(dto);
  }

  @Get()
  @ApiOperation({
    operationId: 'listFormations',
    summary: 'Listar formaciones («Mis formaciones»)',
    description:
      'Devuelve todas las formaciones registradas, ordenadas por `createdAt` ' +
      'descendente (las más recientes primero). Cada elemento incluye su ' +
      'avance (`progress`) y su próxima lección pendiente (`nextLesson`), ' +
      'pero no su temario. Sin paginación en el MVP.',
  })
  @ApiOkResponse({
    type: [FormationListItemResponse],
    description: 'Listado de formaciones (puede estar vacío).',
  })
  @ApiInternalServerErrorResponse(internalError)
  findAll(): Promise<FormationListItem[]> {
    return this.formations.findAll();
  }

  @Get(':formationId')
  @ApiOperation({
    operationId: 'getFormation',
    summary: 'Consultar una formación con su temario',
    description:
      'Devuelve la formación con su avance (`progress`), su próxima lección ' +
      'pendiente (`nextLesson`) y sus bloques en orden y, en cada bloque, ' +
      'sus lecciones en orden, con su estado `completed`. `blocks` es `[]` ' +
      'si no tiene temario. ' +
      'Un identificador sin formación, o con formato no válido, responde 404.',
  })
  @ApiParam({ name: 'formationId', type: 'string', format: 'uuid' })
  @ApiOkResponse({
    type: FormationDetailResponse,
    description: 'La formación con su temario.',
  })
  @ApiErrors(404, 500)
  findOne(
    @IdParam('formationId')
    formationId: string,
  ): Promise<FormationDetail> {
    return this.formations.findOne(formationId);
  }
}
