import { createJsonRequestGuard } from '../../common/json-request.guard';
import type { SetCompletionDto } from '../dto/completion.dto';

// Solo JSON, solo `completed` y 413 por encima de 102400 bytes.
export class SetCompletionRequestGuard extends createJsonRequestGuard([
  'completed',
] satisfies (keyof SetCompletionDto)[]) {}
