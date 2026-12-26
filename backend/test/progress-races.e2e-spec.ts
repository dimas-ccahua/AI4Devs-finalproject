import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp } from './formations-app';
import { syllabusApi } from './syllabus-helpers';

// Marcar mientras otra petición borra la lección (spec `progress`, «Rechazar el
// marcado de una lección inexistente»): 404 y no 500. La ventana es
// determinista: el borrado se confirma por otra conexión justo en el punto
// exacto en que se carrera. Borra filas: solo contra la base de prueba.

type Delegate = Record<string, (...args: unknown[]) => Promise<unknown>>;

// Envuelve un método de `prisma.lesson` para ejecutar `hook` antes o después de
// la llamada original. Devuelve la función que lo deshace.
function aroundLesson(
  prisma: PrismaService,
  method: 'update' | 'updateMany' | 'findUnique',
  when: 'before' | 'after',
  hook: () => Promise<unknown>,
): () => void {
  const delegate = prisma.lesson as unknown as Delegate;
  const original = delegate[method].bind(delegate);
  const spy = jest
    .spyOn(delegate, method)
    .mockImplementation(async (...args: unknown[]) => {
      if (when === 'before') await hook();
      const result = await original(...args);
      if (when === 'after') await hook();
      return result;
    });
  return () => spy.mockRestore();
}

describe('Marcar y borrar a la vez (e2e)', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof syllabusApi>;
  let formationId: string;
  let blockId: string;

  beforeAll(async () => {
    app = await createApp();
    api = syllabusApi(app);
  });

  beforeEach(async () => {
    await api.prisma.formation.deleteMany();
    formationId = await api.formation();
    blockId = await api.addBlock(formationId, 'Módulo 1');
  });

  let restore: (() => void) | undefined;
  afterEach(() => {
    restore?.();
    restore = undefined;
  });

  afterAll(async () => {
    await api.prisma?.formation.deleteMany();
    await app?.close();
  });

  const put = (id: string, completed: boolean) =>
    api.http().put(`/lessons/${id}/completion`).send({ completed });

  it('marcar: si la lección se borra después de escribir y antes de leerla, 404 y no 500', async () => {
    const lessonId = await api.addLesson(blockId, 'L1');
    const other = await api.addLesson(blockId, 'L2');
    restore = aroundLesson(api.prisma, 'updateMany', 'after', () =>
      api.prisma.lesson.delete({ where: { id: lessonId } }),
    );

    const response = await put(lessonId, true);
    restore?.();
    restore = undefined;

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ statusCode: 404 });
    await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
      'L2',
    ]);
    expect(other).toBeDefined();
  });

  it('desmarcar: si la lección se borra justo antes de escribir, 404 y no 500', async () => {
    const lessonId = await api.addLesson(blockId, 'L1');
    await put(lessonId, true).expect(200);
    restore = aroundLesson(api.prisma, 'update', 'before', () =>
      api.prisma.lesson.delete({ where: { id: lessonId } }),
    );

    const response = await put(lessonId, false);
    restore?.();
    restore = undefined;

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({ statusCode: 404 });
    await expect(api.prisma.lesson.count()).resolves.toBe(0);
  });

  it('marcar: si la lección se borra antes de escribir, 404 y no queda ningún dato huérfano', async () => {
    const lessonId = await api.addLesson(blockId, 'L1');
    restore = aroundLesson(api.prisma, 'updateMany', 'before', () =>
      api.prisma.lesson.delete({ where: { id: lessonId } }),
    );

    const response = await put(lessonId, true);
    restore?.();
    restore = undefined;

    expect(response.status).toBe(404);
    await expect(api.prisma.lesson.count()).resolves.toBe(0);
  });

  it('varios marcados y desmarcados simultáneos de la misma lección terminan en un estado coherente y sin errores', async () => {
    const lessonId = await api.addLesson(blockId, 'L1');

    const responses = await Promise.all(
      Array.from({ length: 12 }, (_, index) => put(lessonId, index % 2 === 0)),
    );

    expect(responses.map((response) => response.status)).toEqual(
      Array(12).fill(200),
    );
    const detail = await api.detail(formationId);
    expect(typeof detail.blocks[0].lessons[0].completed).toBe('boolean');
  });
});
