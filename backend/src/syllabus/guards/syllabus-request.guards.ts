import { createJsonRequestGuard } from '../../common/json-request.guard';
import type { CreateBlockDto } from '../dto/block.dto';
import type { CreateLessonDto } from '../dto/lesson.dto';
import type { MoveDto } from '../dto/move.dto';

// Comprobaciones de la petición (ver `createJsonRequestGuard`) con las claves
// de cada cuerpo. `satisfies` mantiene las claves en sintonía con los DTO.
export class BlockRequestGuard extends createJsonRequestGuard([
  'title',
] satisfies (keyof CreateBlockDto)[]) {}

export class LessonRequestGuard extends createJsonRequestGuard([
  'title',
  'description',
] satisfies (keyof CreateLessonDto)[]) {}

export class MoveRequestGuard extends createJsonRequestGuard([
  'direction',
] satisfies (keyof MoveDto)[]) {}
