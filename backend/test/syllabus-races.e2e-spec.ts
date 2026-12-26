import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import type { Prisma } from './../src/generated/prisma/client';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp } from './formations-app';
import { syllabusApi } from './syllabus-helpers';

// Mover mientras otra petición borra un elemento. Borrar no bloquea al padre,
// así que puede confirmarse entre la lectura del vecino y su actualización
// dentro del movimiento. Borra filas: solo contra la base de prueba.

type Tx = Prisma.TransactionClient;
type Model = 'block' | 'lesson';

// Ejecuta `onRead` (por otra conexión, ya confirmado) justo después de que el
// movimiento lea a su vecino: la ventana exacta en la que otra petición puede
// borrar un elemento. Devuelve el espía para restaurarlo.
function afterNeighbourRead(
  prisma: PrismaService,
  model: Model,
  onRead: () => Promise<unknown>,
) {
  const original = prisma.$transaction.bind(prisma) as unknown as (
    fn: (tx: Tx) => Promise<unknown>,
  ) => Promise<unknown>;

  function intercept(tx: Tx): Tx {
    const delegate = tx[model] as unknown as {
      findFirst: (...args: unknown[]) => Promise<unknown>;
    };
    const wrapped = new Proxy(delegate, {
      get(target, property, receiver) {
        if (property !== 'findFirst') {
          return Reflect.get(target, property, receiver) as unknown;
        }
        return async (...args: unknown[]) => {
          const result = await target.findFirst(...args);
          await onRead();
          return result;
        };
      },
    });
    return new Proxy(tx, {
      get(target, property, receiver) {
        return property === model
          ? wrapped
          : (Reflect.get(target, property, receiver) as unknown);
      },
    });
  }

  return jest
    .spyOn(prisma, '$transaction')
    .mockImplementation((fn: (tx: Tx) => Promise<unknown>) =>
      original((tx) => fn(intercept(tx))),
    );
}

describe('Mover y borrar a la vez (e2e)', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof syllabusApi>;
  let formationId: string;

  beforeAll(async () => {
    app = await createApp();
    api = syllabusApi(app);
  });

  beforeEach(async () => {
    await api.prisma.formation.deleteMany();
    formationId = await api.formation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await api.prisma?.formation.deleteMany();
    await app?.close();
  });

  const move = (kind: 'blocks' | 'lessons', id: string, direction: string) =>
    api.http().post(`/${kind}/${id}/move`).send({ direction });

  describe('bloques', () => {
    it('si el vecino se borra durante el movimiento: 404, nada cambia y no hay 500', async () => {
      const a = await api.addBlock(formationId, 'A');
      const b = await api.addBlock(formationId, 'B');
      const c = await api.addBlock(formationId, 'C');
      afterNeighbourRead(api.prisma, 'block', () =>
        api.prisma.block.delete({ where: { id: b } }),
      );

      const response = await move('blocks', c, 'UP');

      expect(response.status).toBe(404);
      expect(response.body).toMatchObject({ statusCode: 404 });
      jest.restoreAllMocks();
      // El movimiento se revierte entero: no queda la posición intermedia.
      await expect(api.titles(formationId)).resolves.toEqual(['A', 'C']);
      await expect(api.blockPositions(formationId)).resolves.toEqual([0, 2]);
      expect(a).toBeDefined();
    });

    it('si se borra el propio bloque durante el movimiento: 404 y nada cambia', async () => {
      await api.addBlock(formationId, 'A');
      await api.addBlock(formationId, 'B');
      const c = await api.addBlock(formationId, 'C');
      afterNeighbourRead(api.prisma, 'block', () =>
        api.prisma.block.delete({ where: { id: c } }),
      );

      const response = await move('blocks', c, 'UP');

      expect(response.status).toBe(404);
      jest.restoreAllMocks();
      await expect(api.titles(formationId)).resolves.toEqual(['A', 'B']);
      await expect(api.blockPositions(formationId)).resolves.toEqual([0, 1]);
    });

    it('con peticiones simultáneas de verdad no hay ningún 500 y el orden es coherente', async () => {
      for (let i = 0; i < 15; i += 1) {
        const f = await api.formation(`Estrés ${i}`);
        const ids: string[] = [];
        for (const title of ['A', 'B', 'C', 'D']) {
          ids.push(await api.addBlock(f, title));
        }

        // Subir C y D mientras se borra B, y subir B mientras se borra a sí mismo.
        const responses = await Promise.all([
          move('blocks', ids[2], 'UP'),
          api.http().delete(`/blocks/${ids[1]}`),
          move('blocks', ids[3], 'UP'),
          move('blocks', ids[1], 'UP'),
        ]);

        for (const response of responses) {
          expect([204, 404, 409]).toContain(response.status);
        }
        // Posiciones sin duplicados y ningún elemento de más.
        const positions = await api.blockPositions(f);
        expect(new Set(positions).size).toBe(positions.length);
        expect(positions).toHaveLength(3);
        expect([...(await api.titles(f))].sort()).toEqual(['A', 'C', 'D']);
      }
    }, 60_000);
  });

  describe('lecciones', () => {
    it('si la vecina se borra durante el movimiento: 404, nada cambia y no hay 500', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      await api.addLesson(blockId, 'L1');
      const l2 = await api.addLesson(blockId, 'L2');
      const l3 = await api.addLesson(blockId, 'L3');
      afterNeighbourRead(api.prisma, 'lesson', () =>
        api.prisma.lesson.delete({ where: { id: l2 } }),
      );

      const response = await move('lessons', l3, 'UP');

      expect(response.status).toBe(404);
      jest.restoreAllMocks();
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L1',
        'L3',
      ]);
      await expect(api.lessonPositions(blockId)).resolves.toEqual([0, 2]);
    });

    it('si se borra la propia lección durante el movimiento: 404 y nada cambia', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      await api.addLesson(blockId, 'L1');
      await api.addLesson(blockId, 'L2');
      const l3 = await api.addLesson(blockId, 'L3');
      afterNeighbourRead(api.prisma, 'lesson', () =>
        api.prisma.lesson.delete({ where: { id: l3 } }),
      );

      const response = await move('lessons', l3, 'UP');

      expect(response.status).toBe(404);
      jest.restoreAllMocks();
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L1',
        'L2',
      ]);
    });

    it('con peticiones simultáneas de verdad no hay ningún 500 y el orden es coherente', async () => {
      for (let i = 0; i < 15; i += 1) {
        const f = await api.formation(`Estrés lecciones ${i}`);
        const blockId = await api.addBlock(f, 'M1');
        const ids: string[] = [];
        for (const title of ['A', 'B', 'C', 'D']) {
          ids.push(await api.addLesson(blockId, title));
        }

        const responses = await Promise.all([
          move('lessons', ids[2], 'UP'),
          api.http().delete(`/lessons/${ids[1]}`),
          move('lessons', ids[3], 'UP'),
          move('lessons', ids[1], 'UP'),
        ]);

        for (const response of responses) {
          expect([204, 404, 409]).toContain(response.status);
        }
        const positions = await api.lessonPositions(blockId);
        expect(new Set(positions).size).toBe(positions.length);
        expect(positions).toHaveLength(3);
        expect([...(await api.lessonTitles(f, blockId))].sort()).toEqual([
          'A',
          'C',
          'D',
        ]);
      }
    }, 60_000);

    it('mover una lección mientras se borra su bloque: sin 500 y sin lecciones huérfanas', async () => {
      for (let i = 0; i < 10; i += 1) {
        const f = await api.formation(`Estrés bloque ${i}`);
        const blockId = await api.addBlock(f, 'M1');
        const l1 = await api.addLesson(blockId, 'L1');
        const l2 = await api.addLesson(blockId, 'L2');

        const responses = await Promise.all([
          move('lessons', l2, 'UP'),
          api.http().delete(`/blocks/${blockId}`),
          move('lessons', l1, 'DOWN'),
        ]);

        for (const response of responses) {
          expect([204, 404, 409]).toContain(response.status);
        }
        await expect(
          api.prisma.lesson.count({ where: { blockId } }),
        ).resolves.toBe(0);
      }
    }, 60_000);
  });
});
