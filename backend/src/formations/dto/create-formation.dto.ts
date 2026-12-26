import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  NotContains,
} from 'class-validator';
import { FormationType } from '../../generated/prisma/enums';
import { MaxCodePoints } from '../../common/max-code-points.validator';
import {
  NO_LONE_SURROGATES,
  NULL_CHARACTER,
  trim,
  trimToNull,
  wellFormed,
} from '../../common/text';
import { IsHttpUrl } from '../validators/http-url.validator';
import { formationTypeProperty } from './formation-type.api';

const OPTIONAL_NOTE =
  'Se recorta; la longitud se comprueba tras recortar. ' +
  'Omitida, `null`, `""` o solo espacios se guarda como `null`.';

@ApiSchema({ name: 'CreateFormationRequest' })
export class CreateFormationDto {
  @ApiProperty({
    type: 'string',
    minLength: 1,
    maxLength: 200,
    pattern: String.raw`\S`,
    description:
      'Nombre de la formación. Se recortan los espacios iniciales y finales; ' +
      'la longitud se comprueba tras recortar. Vacío o solo espacios → 400.',
  })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @NotContains(NULL_CHARACTER)
  @Matches(NO_LONE_SURROGATES, wellFormed)
  @MaxCodePoints(200)
  name: string;

  @ApiProperty(formationTypeProperty)
  @IsEnum(FormationType)
  type: FormationType;

  @ApiPropertyOptional({
    type: 'string',
    nullable: true,
    maxLength: 100,
    description: 'Categoría temática. ' + OPTIONAL_NOTE,
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @NotContains(NULL_CHARACTER)
  @Matches(NO_LONE_SURROGATES, wellFormed)
  @MaxCodePoints(100)
  category?: string | null;

  @ApiPropertyOptional({
    type: 'string',
    nullable: true,
    maxLength: 150,
    description: 'Institución o plataforma. ' + OPTIONAL_NOTE,
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @NotContains(NULL_CHARACTER)
  @Matches(NO_LONE_SURROGATES, wellFormed)
  @MaxCodePoints(150)
  institution?: string | null;

  @ApiPropertyOptional({
    type: 'string',
    nullable: true,
    maxLength: 2048,
    pattern: String.raw`^\s*$|^\s*[Hh][Tt][Tt][Pp][Ss]?://`,
    description:
      'URL de la formación original. ' +
      OPTIONAL_NOTE +
      ' Si no queda vacía, debe ser una URL absoluta `http` o `https` ' +
      '(sin distinguir mayúsculas), sin usuario ni contraseña.',
  })
  @Transform(trimToNull)
  @IsOptional()
  @IsString()
  @NotContains(NULL_CHARACTER)
  @Matches(NO_LONE_SURROGATES, wellFormed)
  @MaxCodePoints(2048)
  @IsHttpUrl()
  url?: string | null;
}
