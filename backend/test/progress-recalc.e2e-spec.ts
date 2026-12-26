import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createApp } from './formations-app';
import type { DetailBody } from './syllabus-helpers';
import { syllabusApi } from './syllabus-helpers';

// El avance y la próxima lección reflejan siempre el temario vigente (spec
// `progress`, «Recalcular el avance tras cambiar el temario»). Todo por la API.
// Borra filas: solo contra la base de prueba.

type Detail = DetailBody & {
  progress: {
    totalLessons: number;
    completedLessons: number;
    percentage: number | null;
  };
  nextLesson: {
    id: string;
    title: string;
    blockId: string;
    blockTitle: string;
  } | null;
};

describe('Recálculo del avance al cambiar el temario (e2e)', () => {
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

  afterAll(async () => {
    await api.prisma?.formation.deleteMany();
    await app?.close();
  });

  const detail = async () => (await api.detail(formationId)) as Detail;
  const mark = (id: string, completed = true) =>
    api.http().put(`/lessons/${id}/completion`).send({ completed }).expect(200);
  const move = (kind: 'blocks' | 'lessons', id: string, direction: string) =>
    api.http().post(`/${kind}/${id}/move`).send({ direction }).expect(204);

  // Dos bloques: A con A1, A2 y B con B1, B2.
  const seed = async () => {
    const a = await api.addBlock(formationId, 'A');
    const b = await api.addBlock(formationId, 'B');
    const a1 = await api.addLesson(a, 'A1');
    const a2 = await api.addLesson(a, 'A2');
    const b1 = await api.addLesson(b, 'B1');
    const b2 = await api.addLesson(b, 'B2');
    return { a, b, a1, a2, b1, b2 };
  };

  it('eliminar una lección completada recalcula el total y el porcentaje', async () => {
    const { a1, a2, b1 } = await seed();
    await mark(a1);
    await mark(a2);
    expect((await detail()).progress).toEqual({
      totalLessons: 4,
      completedLessons: 2,
      percentage: 50,
    });

    await api.http().delete(`/lessons/${a1}`).expect(204);

    expect((await detail()).progress).toEqual({
      totalLessons: 3,
      completedLessons: 1,
      percentage: 33,
    });
    expect((await detail()).nextLesson?.id).toBe(b1);
  });

  it('eliminar un bloque deja de contar sus lecciones, completadas o no', async () => {
    const { a, b1, b2 } = await seed();
    await mark(b1);

    await api.http().delete(`/blocks/${a}`).expect(204);

    const after = await detail();
    expect(after.progress).toEqual({
      totalLessons: 2,
      completedLessons: 1,
      percentage: 50,
    });
    expect(after.nextLesson?.id).toBe(b2);
  });

  it('eliminar el único bloque con lecciones deja «sin lecciones»', async () => {
    const { a, b, a1 } = await seed();
    await mark(a1);
    await api.http().delete(`/blocks/${a}`).expect(204);
    await api.http().delete(`/blocks/${b}`).expect(204);

    expect(await detail()).toMatchObject({
      progress: { totalLessons: 0, completedLessons: 0, percentage: null },
      nextLesson: null,
    });
  });

  it('eliminar la próxima lección pasa a la siguiente pendiente', async () => {
    const { a1, a2 } = await seed();

    await api.http().delete(`/lessons/${a1}`).expect(204);

    expect((await detail()).nextLesson?.id).toBe(a2);
  });

  it('eliminar la última pendiente deja 100 % y ninguna próxima lección', async () => {
    const { a1, a2, b1, b2 } = await seed();
    await mark(a1);
    await mark(a2);
    await mark(b1);

    await api.http().delete(`/lessons/${b2}`).expect(204);

    expect(await detail()).toMatchObject({
      progress: { totalLessons: 3, completedLessons: 3, percentage: 100 },
      nextLesson: null,
    });
  });

  it('añadir una lección a una formación completa quita el 100 % y la hace la próxima', async () => {
    const { a, a1, a2, b1, b2 } = await seed();
    for (const id of [a1, a2, b1, b2]) {
      await mark(id);
    }
    expect((await detail()).progress.percentage).toBe(100);

    const added = await api.addLesson(a, 'A3');

    const after = await detail();
    expect(after.progress).toEqual({
      totalLessons: 5,
      completedLessons: 4,
      percentage: 80,
    });
    expect(after.nextLesson).toMatchObject({ id: added, blockTitle: 'A' });
  });

  it('subir una lección pendiente por encima de la próxima la hace la próxima', async () => {
    const block = await api.addBlock(formationId, 'A');
    const [first, second, third] = [
      await api.addLesson(block, 'A1'),
      await api.addLesson(block, 'A2'),
      await api.addLesson(block, 'A3'),
    ];
    await mark(first);
    expect((await detail()).nextLesson?.id).toBe(second);

    await move('lessons', third, 'UP');

    expect((await detail()).nextLesson).toMatchObject({
      id: third,
      title: 'A3',
    });
  });

  it('subir un bloque cambia la próxima lección sin cambiar el avance', async () => {
    const { b } = await seed();
    const before = await detail();
    expect(before.nextLesson?.title).toBe('A1');

    await move('blocks', b, 'UP');

    const after = await detail();
    expect(after.nextLesson).toMatchObject({ title: 'B1', blockTitle: 'B' });
    expect(after.progress).toEqual(before.progress);
  });

  it('editar el título o la descripción de una lección no cambia su estado ni el avance', async () => {
    const { a1 } = await seed();
    await mark(a1);
    const before = await detail();

    await api
      .http()
      .patch(`/lessons/${a1}`)
      .send({ title: 'A1 renombrada', description: 'Nueva' })
      .expect(200);

    const after = await detail();
    expect(after.progress).toEqual(before.progress);
    expect(after.blocks[0].lessons[0]).toMatchObject({
      title: 'A1 renombrada',
      completed: true,
    });
  });

  it('el título del bloque de la próxima lección sigue al nombre vigente', async () => {
    const { a } = await seed();

    await api
      .http()
      .patch(`/blocks/${a}`)
      .send({ title: 'Renombrado' })
      .expect(200);

    expect((await detail()).nextLesson).toMatchObject({
      blockId: a,
      blockTitle: 'Renombrado',
    });
  });
});
