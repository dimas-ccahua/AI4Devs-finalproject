import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConsumes,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
  ApiTags,
  ApiUnsupportedMediaTypeResponse,
} from '@nestjs/swagger';
import { ErrorResponse } from '../common/error-response';
import type { Formation } from '../generated/prisma/client';
import { CreateFormationDto } from './dto/create-formation.dto';
import { FormationResponse } from './dto/formation.response';
import { FormationsService } from './formations.service';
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
      'descendente (las más recientes primero). Sin paginación en el MVP.',
  })
  @ApiOkResponse({
    type: [FormationResponse],
    description: 'Listado de formaciones (puede estar vacío).',
  })
  @ApiInternalServerErrorResponse(internalError)
  findAll(): Promise<Formation[]> {
    return this.formations.findAll();
  }
}
