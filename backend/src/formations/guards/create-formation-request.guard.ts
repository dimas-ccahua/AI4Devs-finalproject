import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { Request } from 'express';
import type { CreateFormationDto } from '../dto/create-formation.dto';

const ALLOWED_KEYS = new Set<string>([
  'name',
  'type',
  'category',
  'institution',
  'url',
] satisfies (keyof CreateFormationDto)[]);

// Objetos y arrays; `null` no cuenta.
const isObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;

// Comprobaciones sobre la petición original, antes de los *pipes*:
// - Solo `application/json`. Así un formulario de otro origen no puede
//   escribir sin *preflight* de CORS.
// - Sin claves adicionales. Nest y `class-transformer` descartan claves como
//   `__proto__` o `toString` antes de que `forbidNonWhitelisted` las vea.
// - Sin cuerpos array ni campos con objetos o arrays. `class-transformer` los
//   recorre de forma recursiva y un valor muy anidado agota la pila (500).
//   Basta mirar el primer nivel; `null` sigue admitido en los opcionales.
@Injectable()
export class CreateFormationRequestGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    const mediaType = request.headers['content-type']
      ?.split(';')[0]
      .trim()
      .toLowerCase();
    if (mediaType !== 'application/json') {
      throw new UnsupportedMediaTypeException();
    }

    const body: unknown = request.body;
    if (Array.isArray(body)) {
      throw new BadRequestException('request body must be a JSON object');
    }
    if (isObject(body)) {
      const extra = Object.keys(body).filter((key) => !ALLOWED_KEYS.has(key));
      if (extra.length > 0) {
        throw new BadRequestException(
          extra.map((key) => `property ${key} should not exist`),
        );
      }

      const nested = Object.entries(body).filter(([, value]) =>
        isObject(value),
      );
      if (nested.length > 0) {
        throw new BadRequestException(
          nested.map(([key]) => `${key} must not be an object or array`),
        );
      }
    }
    return true;
  }
}
