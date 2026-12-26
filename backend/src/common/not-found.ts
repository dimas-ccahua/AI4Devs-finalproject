import { NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';

export type Resource = 'Formation' | 'Block' | 'Lesson';

export const notFound = (what: Resource) =>
  new NotFoundException(`${what} not found`);

// Prisma lanza P2025 si el elemento que se edita o elimina no existe, por
// ejemplo porque otra petición lo borró entre medias.
export function rethrowAsNotFound(error: unknown, what: Resource): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  ) {
    throw notFound(what);
  }
  throw error;
}
