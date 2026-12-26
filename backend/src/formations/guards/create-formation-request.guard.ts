import { createJsonRequestGuard } from '../../common/json-request.guard';
import type { CreateFormationDto } from '../dto/create-formation.dto';

const ALLOWED_KEYS = [
  'name',
  'type',
  'category',
  'institution',
  'url',
] satisfies (keyof CreateFormationDto)[];

// Comprobaciones de la petición de `POST /formations` (ver
// `createJsonRequestGuard`).
export class CreateFormationRequestGuard extends createJsonRequestGuard(
  ALLOWED_KEYS,
) {}
