import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  NotContains,
} from 'class-validator';
import { MaxCodePoints } from '../../common/max-code-points.validator';
import {
  NO_LONE_SURROGATES,
  NULL_CHARACTER,
  trim,
  trimToNull,
  wellFormed,
} from '../../common/text';

// Título de un bloque o de una lección: obligatorio, recortado, de 1 a 200
// caracteres Unicode, sin U+0000 ni suplentes sueltos.
export const Title = (): PropertyDecorator =>
  applyDecorators(
    ApiProperty({
      type: 'string',
      minLength: 1,
      maxLength: 200,
      pattern: String.raw`\S`,
      description:
        'Se recortan los espacios iniciales y finales; la longitud se ' +
        'comprueba tras recortar. Vacío o solo espacios → 400.',
    }),
    Transform(trim),
    IsString(),
    IsNotEmpty(),
    NotContains(NULL_CHARACTER),
    Matches(NO_LONE_SURROGATES, wellFormed),
    MaxCodePoints(200),
  );

// Descripción de una lección: opcional, recortada y sin máximo propio (lo
// limita el tamaño del cuerpo). Vacía o `null` se guarda como `null`.
export const LessonDescription = (): PropertyDecorator =>
  applyDecorators(
    ApiPropertyOptional({
      type: 'string',
      nullable: true,
      description:
        'Se recorta. Omitida, `null`, `""` o solo espacios se guarda como ' +
        '`null`; al editar, omitida conserva el valor actual.',
    }),
    Transform(trimToNull),
    IsOptional(),
    IsString(),
    NotContains(NULL_CHARACTER),
    Matches(NO_LONE_SURROGATES, wellFormed),
  );
