import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { createJsonRequestGuard } from '../../common/json-request.guard';

// La petición no lleva datos: se admite sin cuerpo o con `{}`. Si trae cuerpo
// se aplican las reglas comunes: solo JSON, sin claves (415 y 400).
export class SuggestionsRequestGuard extends createJsonRequestGuard([]) {
  override canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const hasBody =
      request.headers['content-type'] !== undefined ||
      Number(request.headers['content-length'] ?? 0) > 0 ||
      request.headers['transfer-encoding'] !== undefined;
    return hasBody ? super.canActivate(context) : true;
  }
}
