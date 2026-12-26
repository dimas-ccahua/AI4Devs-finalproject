import { Injectable } from '@nestjs/common';
import { notFound, rethrowAsNotFound } from '../common/not-found';
import { PrismaService } from '../prisma/prisma.service';
import {
  lessonSelect,
  toLessonView,
  type LessonView,
} from '../syllabus/syllabus.select';

@Injectable()
export class ProgressService {
  constructor(private readonly prisma: PrismaService) {}

  // Idempotente. Marcar conserva la fecha original de una lección ya completada
  // (solo escribe si `completed_at` es NULL) y desmarcar la devuelve a NULL. Si
  // otra petición borra la lección entre medias, la respuesta es un 404 y no
  // un 500. No toca posiciones, así que no bloquea filas.
  async setCompleted(id: string, completed: boolean): Promise<LessonView> {
    try {
      if (completed) {
        await this.prisma.lesson.updateMany({
          where: { id, completedAt: null },
          data: { completedAt: new Date() },
        });
        const lesson = await this.prisma.lesson.findUnique({
          where: { id },
          select: lessonSelect,
        });
        if (!lesson) {
          throw notFound('Lesson');
        }
        return toLessonView(lesson);
      }
      return toLessonView(
        await this.prisma.lesson.update({
          where: { id },
          data: { completedAt: null },
          select: lessonSelect,
        }),
      );
    } catch (error) {
      return rethrowAsNotFound(error, 'Lesson');
    }
  }
}
