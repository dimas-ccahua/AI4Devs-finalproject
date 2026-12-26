import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createApp } from './formations-app';
import type { DetailBody } from './syllabus-helpers';
import { syllabusApi } from './syllabus-helpers';

// Estado `completed`, avance y próxima lección en la consulta de una formación
// y en el listado (spec `progress`, `formation-registry` y `syllabus`). Las
// lecciones se completan directamente en la base: el marcado por la API tiene
// sus propias pruebas. Borra filas.

interface ListItem extends Omit<DetailBody, 'blocks'> {
  progress: unknown;
  nextLesson: unknown;
  blocks?: unknown;
}

describe('Avance y estado de las lecciones (e2e)', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof syllabusApi>;

  beforeAll(async () => {
    app = await createApp();
    api = syllabusApi(app);
  });

  beforeEach(async () => {
    await api.prisma.formation.deleteMany();
  });

  afterAll(async () => {
    await api.prisma.formation.deleteMany();
    await app?.close();
  });

  const complete = (lessonIds: string[]) =>
    api.prisma.lesson.updateMany({
      where: { id: { in: lessonIds } },
      data: { completedAt: new Date() },
    });

  const list = async (): Promise<ListItem[]> =>
    (await api.http().get('/formations').expect(200)).body as ListItem[];

  const summary = async (formationId: string) => {
    const detail = (await api.detail(formationId)) as DetailBody & {
      progress: unknown;
      nextLesson: unknown;
    };
    const item = (await list()).find(({ id }) => id === formationId)!;
    return { detail, item };
  };

  // Un bloque con `count` lecciones; devuelve sus identificadores en orden.
  const lessons = async (
    blockId: string,
    count: number,
    prefix = 'L',
  ): Promise<string[]> => {
    const ids: string[] = [];
    for (let index = 1; index <= count; index += 1) {
      ids.push(await api.addLesson(blockId, `${prefix}${index}`));
    }
    return ids;
  };

  describe('estado de cada lección', () => {
    it('una lección nueva nace pendiente', async () => {
      const blockId = await api.addBlock(await api.formation(), 'Módulo 1');

      const response = await api
        .http()
        .post(`/blocks/${blockId}/lessons`)
        .send({ title: 'L1' })
        .expect(201);

      expect(response.body).toMatchObject({ completed: false });
    });

    it('la consulta muestra true y false según el estado', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const [first] = await lessons(blockId, 2);
      await complete([first]);

      const detail = await api.detail(formationId);

      expect(detail.blocks[0].lessons.map((l) => l.completed)).toEqual([
        true,
        false,
      ]);
    });

    it('editar una lección completada conserva su estado', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const [lessonId] = await lessons(blockId, 1);
      await complete([lessonId]);

      const response = await api
        .http()
        .patch(`/lessons/${lessonId}`)
        .send({ title: 'Nuevo título', description: 'Nueva' })
        .expect(200);

      expect(response.body).toMatchObject({
        title: 'Nuevo título',
        completed: true,
      });
      expect(
        (await api.detail(formationId)).blocks[0].lessons[0].completed,
      ).toBe(true);
    });

    it('un bloque editado devuelve sus lecciones con su estado', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const [lessonId] = await lessons(blockId, 1);
      await complete([lessonId]);

      const response = await api
        .http()
        .patch(`/blocks/${blockId}`)
        .send({ title: 'Renombrado' })
        .expect(200);

      expect(response.body).toMatchObject({
        lessons: [{ id: lessonId, completed: true }],
      });
    });

    it('ninguna respuesta expone una fecha de completado', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const [lessonId] = await lessons(blockId, 1);
      await complete([lessonId]);

      const bodies = [
        (await api.http().patch(`/lessons/${lessonId}`).send({ title: 'x' }))
          .body,
        await api.detail(formationId),
        await list(),
      ];

      for (const body of bodies) {
        expect(JSON.stringify(body)).not.toMatch(/completedAt|completed_at/);
      }
    });
  });

  describe('avance', () => {
    it('sin bloques: sin lecciones y porcentaje nulo', async () => {
      const formationId = await api.formation();

      const { detail, item } = await summary(formationId);

      const expected = {
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        nextLesson: null,
      };
      expect(detail).toMatchObject(expected);
      expect(item).toMatchObject(expected);
    });

    it('con solo bloques vacíos: también «sin lecciones»', async () => {
      const formationId = await api.formation();
      await api.addBlock(formationId, 'Vacío 1');
      await api.addBlock(formationId, 'Vacío 2');

      const { detail, item } = await summary(formationId);

      const expected = {
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        nextLesson: null,
      };
      expect(detail).toMatchObject(expected);
      expect(item).toMatchObject(expected);
    });

    it('4 de 10 completadas: 40 % y la primera pendiente', async () => {
      const formationId = await api.formation();
      const first = await api.addBlock(formationId, 'Módulo 1');
      const second = await api.addBlock(formationId, 'Módulo 2');
      const a = await lessons(first, 6, 'A');
      const b = await lessons(second, 4, 'B');
      await complete([a[0], a[1], b[0], b[3]]);

      const { detail, item } = await summary(formationId);

      const expected = {
        progress: { totalLessons: 10, completedLessons: 4, percentage: 40 },
        nextLesson: {
          id: a[2],
          title: 'A3',
          blockId: first,
          blockTitle: 'Módulo 1',
        },
      };
      expect(detail).toMatchObject(expected);
      expect(item).toMatchObject(expected);
    });

    it('1 de 3 y 2 de 3: 33 % y 66 %', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const ids = await lessons(blockId, 3);

      await complete([ids[0]]);
      expect((await summary(formationId)).detail).toMatchObject({
        progress: { percentage: 33 },
      });

      await complete([ids[1]]);
      expect((await summary(formationId)).detail).toMatchObject({
        progress: { percentage: 66 },
      });
    });

    it('todas completadas: 100 % y sin próxima lección', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      await complete(await lessons(blockId, 3));

      const { detail, item } = await summary(formationId);

      const expected = {
        progress: { totalLessons: 3, completedLessons: 3, percentage: 100 },
        nextLesson: null,
      };
      expect(detail).toMatchObject(expected);
      expect(item).toMatchObject(expected);
    });

    it('con lecciones y ninguna completada: 0 %, no nulo', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const ids = await lessons(blockId, 2);

      const { detail } = await summary(formationId);

      expect(detail).toMatchObject({
        progress: { totalLessons: 2, completedLessons: 0, percentage: 0 },
        nextLesson: { id: ids[0] },
      });
    });
  });

  describe('próxima lección', () => {
    it('es la primera pendiente aunque haya completadas después', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      const ids = await lessons(blockId, 4);
      await complete([ids[0], ids[2], ids[3]]);

      const { detail } = await summary(formationId);

      expect(detail).toMatchObject({ nextLesson: { id: ids[1], title: 'L2' } });
    });

    it('pasa al bloque siguiente, saltando un bloque vacío', async () => {
      const formationId = await api.formation();
      const first = await api.addBlock(formationId, 'Módulo 1');
      await api.addBlock(formationId, 'Vacío');
      const third = await api.addBlock(formationId, 'Módulo 3');
      await complete(await lessons(first, 2));
      const pending = await lessons(third, 1, 'C');

      const { detail } = await summary(formationId);

      expect(detail).toMatchObject({
        nextLesson: {
          id: pending[0],
          blockId: third,
          blockTitle: 'Módulo 3',
        },
      });
    });
  });

  describe('coherencia entre listado y detalle', () => {
    it('muestran el mismo avance y la misma próxima lección en varias formaciones', async () => {
      const formations: string[] = [];
      for (const [name, total, done] of [
        ['Con avance', 5, 2],
        ['Sin avance', 3, 0],
        ['Completa', 2, 2],
        ['Vacía', 0, 0],
      ] as const) {
        const formationId = await api.formation(name);
        const blockId = await api.addBlock(formationId, 'Módulo 1');
        const ids = await lessons(blockId, total);
        await complete(ids.slice(0, done));
        formations.push(formationId);
      }

      for (const formationId of formations) {
        const { detail, item } = await summary(formationId);

        expect(item.progress).toEqual(detail.progress);
        expect(item.nextLesson).toEqual(detail.nextLesson);
      }
    });

    it('el listado no incluye el temario', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');
      await lessons(blockId, 2);

      const [item] = await list();

      expect(Object.keys(item)).not.toContain('blocks');
    });

    it('el alta de una formación sigue devolviendo sus ocho campos', async () => {
      const response = await api
        .http()
        .post('/formations')
        .send({ name: 'Nueva', type: 'COURSE' })
        .expect(201);

      expect(Object.keys(response.body as object).sort()).toEqual([
        'category',
        'createdAt',
        'id',
        'institution',
        'name',
        'type',
        'updatedAt',
        'url',
      ]);
    });
  });
});
