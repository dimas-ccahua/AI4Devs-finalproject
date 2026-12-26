import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateBlockDto } from './dto/block.dto';
import type { CreateLessonDto } from './dto/lesson.dto';
import type { MoveDirection } from './dto/move.dto';
import {
  blockSelect,
  lessonSelect,
  type BlockView,
  type LessonView,
} from './syllabus.select';

type Tx = Prisma.TransactionClient;

const notFound = (what: 'Formation' | 'Block' | 'Lesson') =>
  new NotFoundException(`${what} not found`);

// Prisma lanza P2025 si el elemento que se edita o elimina no existe.
function rethrowAsNotFound(error: unknown, what: 'Block' | 'Lesson'): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  ) {
    throw notFound(what);
  }
  throw error;
}

// Las posiciones solo las decide el servidor. Las operaciones que añaden o
// mueven bloquean antes la fila del padre en la misma transacción, así que dos
// peticiones sobre el mismo padre se serializan y no chocan con la unicidad
// de `position` (ver design.md, D4).
@Injectable()
export class SyllabusService {
  constructor(private readonly prisma: PrismaService) {}

  private async lockFormation(tx: Tx, id: string): Promise<void> {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM formations WHERE id = ${id}::uuid FOR UPDATE`;
    if (rows.length === 0) {
      throw notFound('Formation');
    }
  }

  private async lockBlock(tx: Tx, id: string): Promise<void> {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM blocks WHERE id = ${id}::uuid FOR UPDATE`;
    if (rows.length === 0) {
      throw notFound('Block');
    }
  }

  createBlock(formationId: string, dto: CreateBlockDto): Promise<BlockView> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockFormation(tx, formationId);
      const { _max } = await tx.block.aggregate({
        where: { formationId },
        _max: { position: true },
      });
      return tx.block.create({
        data: {
          formationId,
          title: dto.title,
          position: (_max.position ?? -1) + 1,
        },
        select: blockSelect,
      });
    });
  }

  createLesson(blockId: string, dto: CreateLessonDto): Promise<LessonView> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockBlock(tx, blockId);
      const { _max } = await tx.lesson.aggregate({
        where: { blockId },
        _max: { position: true },
      });
      return tx.lesson.create({
        data: {
          blockId,
          title: dto.title,
          description: dto.description ?? null,
          position: (_max.position ?? -1) + 1,
        },
        select: lessonSelect,
      });
    });
  }

  async updateBlock(id: string, dto: CreateBlockDto): Promise<BlockView> {
    try {
      return await this.prisma.block.update({
        where: { id },
        data: { title: dto.title },
        select: blockSelect,
      });
    } catch (error) {
      return rethrowAsNotFound(error, 'Block');
    }
  }

  // Una descripción omitida conserva su valor; `null` la borra.
  async updateLesson(id: string, dto: CreateLessonDto): Promise<LessonView> {
    try {
      return await this.prisma.lesson.update({
        where: { id },
        data: {
          title: dto.title,
          ...(dto.description !== undefined && {
            description: dto.description,
          }),
        },
        select: lessonSelect,
      });
    } catch (error) {
      return rethrowAsNotFound(error, 'Lesson');
    }
  }

  // Las lecciones desaparecen con su bloque (`ON DELETE CASCADE`).
  async deleteBlock(id: string): Promise<void> {
    try {
      await this.prisma.block.delete({ where: { id } });
    } catch (error) {
      rethrowAsNotFound(error, 'Block');
    }
  }

  async deleteLesson(id: string): Promise<void> {
    try {
      await this.prisma.lesson.delete({ where: { id } });
    } catch (error) {
      rethrowAsNotFound(error, 'Lesson');
    }
  }

  // Intercambia el bloque con su vecino. `position` es único por formación y
  // no es diferible: se pasa por una posición libre (`max + 1`) en tres
  // escrituras de una misma transacción. Sin vecino, 409 sin escribir nada.
  async moveBlock(id: string, direction: MoveDirection): Promise<void> {
    try {
      await this.moveBlockInTransaction(id, direction);
    } catch (error) {
      // Borrar no bloquea al padre: otra petición pudo borrar el bloque o su
      // vecino tras leerlos. La transacción se revierte entera (404).
      rethrowAsNotFound(error, 'Block');
    }
  }

  private moveBlockInTransaction(
    id: string,
    direction: MoveDirection,
  ): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.block.findUnique({
        where: { id },
        select: { formationId: true },
      });
      if (!found) {
        throw notFound('Block');
      }
      await this.lockFormation(tx, found.formationId);

      // Con el bloqueo ya tomado, se vuelve a leer: pudo moverse o borrarse.
      const block = await tx.block.findUnique({ where: { id } });
      if (!block) {
        throw notFound('Block');
      }
      const up = direction === 'UP';
      const neighbour = await tx.block.findFirst({
        where: {
          formationId: block.formationId,
          position: up ? { lt: block.position } : { gt: block.position },
        },
        orderBy: { position: up ? 'desc' : 'asc' },
      });
      if (!neighbour) {
        throw new ConflictException(
          `Block is already the ${up ? 'first' : 'last'} one`,
        );
      }
      const { _max } = await tx.block.aggregate({
        where: { formationId: block.formationId },
        _max: { position: true },
      });
      const free = (_max.position ?? 0) + 1;
      await tx.block.update({ where: { id }, data: { position: free } });
      await tx.block.update({
        where: { id: neighbour.id },
        data: { position: block.position },
      });
      await tx.block.update({
        where: { id },
        data: { position: neighbour.position },
      });
    });
  }

  // Igual que `moveBlock`, dentro del bloque de la lección.
  async moveLesson(id: string, direction: MoveDirection): Promise<void> {
    try {
      await this.moveLessonInTransaction(id, direction);
    } catch (error) {
      rethrowAsNotFound(error, 'Lesson');
    }
  }

  private moveLessonInTransaction(
    id: string,
    direction: MoveDirection,
  ): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.lesson.findUnique({
        where: { id },
        select: { blockId: true },
      });
      if (!found) {
        throw notFound('Lesson');
      }
      await this.lockBlock(tx, found.blockId);

      const lesson = await tx.lesson.findUnique({ where: { id } });
      if (!lesson) {
        throw notFound('Lesson');
      }
      const up = direction === 'UP';
      const neighbour = await tx.lesson.findFirst({
        where: {
          blockId: lesson.blockId,
          position: up ? { lt: lesson.position } : { gt: lesson.position },
        },
        orderBy: { position: up ? 'desc' : 'asc' },
      });
      if (!neighbour) {
        throw new ConflictException(
          `Lesson is already the ${up ? 'first' : 'last'} one`,
        );
      }
      const { _max } = await tx.lesson.aggregate({
        where: { blockId: lesson.blockId },
        _max: { position: true },
      });
      const free = (_max.position ?? 0) + 1;
      await tx.lesson.update({ where: { id }, data: { position: free } });
      await tx.lesson.update({
        where: { id: neighbour.id },
        data: { position: lesson.position },
      });
      await tx.lesson.update({
        where: { id },
        data: { position: neighbour.position },
      });
    });
  }
}
