import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createApp } from './formations-app';
import { MISSING_ID, syllabusApi } from './syllabus-helpers';

// Eliminación de bloques y de lecciones contra la base de prueba. Borra filas.

describe('Eliminación de bloques y lecciones (e2e)', () => {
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

  const lessons = async (blockId: string, ...titles: string[]) => {
    const ids: string[] = [];
    for (const title of titles) {
      ids.push(await api.addLesson(blockId, title));
    }
    return ids;
  };

  describe('DELETE /blocks/:blockId', () => {
    it('elimina el bloque y todas sus lecciones, con 204 sin cuerpo', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      await lessons(blockId, 'L1', 'L2', 'L3');

      const response = await api
        .http()
        .delete(`/blocks/${blockId}`)
        .expect(204);

      expect(response.body).toEqual({});
      expect((await api.detail(formationId)).blocks).toEqual([]);
      await expect(api.prisma.block.count()).resolves.toBe(0);
      await expect(api.prisma.lesson.count()).resolves.toBe(0);
    });

    it('los demás bloques conservan su contenido y su orden relativo', async () => {
      const a = await api.addBlock(formationId, 'A');
      const b = await api.addBlock(formationId, 'B');
      const c = await api.addBlock(formationId, 'C');
      await lessons(a, 'A1');
      await lessons(b, 'B1', 'B2');
      await lessons(c, 'C1');

      await api.http().delete(`/blocks/${b}`).expect(204);

      const detail = await api.detail(formationId);
      expect(detail.blocks.map((block) => block.title)).toEqual(['A', 'C']);
      expect(detail.blocks[0].lessons.map((l) => l.title)).toEqual(['A1']);
      expect(detail.blocks[1].lessons.map((l) => l.title)).toEqual(['C1']);
    });

    it('un bloque añadido después va al final, sin chocar con las posiciones restantes', async () => {
      const a = await api.addBlock(formationId, 'A');
      await api.addBlock(formationId, 'B');
      await api.addBlock(formationId, 'C');
      await api.http().delete(`/blocks/${a}`).expect(204);

      await api.addBlock(formationId, 'D');

      await expect(api.titles(formationId)).resolves.toEqual(['B', 'C', 'D']);
    });

    it('se puede mover un bloque tras eliminar otro (la numeración tiene un hueco)', async () => {
      const [a, b] = [
        await api.addBlock(formationId, 'A'),
        await api.addBlock(formationId, 'B'),
      ];
      const c = await api.addBlock(formationId, 'C');
      await api.http().delete(`/blocks/${b}`).expect(204);

      await api
        .http()
        .post(`/blocks/${c}/move`)
        .send({ direction: 'UP' })
        .expect(204);

      await expect(api.titles(formationId)).resolves.toEqual(['C', 'A']);
      expect(a).toBeDefined();
    });

    it('no toca los bloques ni las lecciones de otras formaciones', async () => {
      const other = await api.formation('Otra');
      const otherBlock = await api.addBlock(other, 'Ajeno');
      await lessons(otherBlock, 'X1', 'X2');
      const mine = await api.addBlock(formationId, 'Mío');
      await lessons(mine, 'M1');

      await api.http().delete(`/blocks/${mine}`).expect(204);

      expect((await api.detail(other)).blocks).toEqual([
        expect.objectContaining({
          title: 'Ajeno',
          lessons: [
            expect.objectContaining({ title: 'X1' }),
            expect.objectContaining({ title: 'X2' }),
          ],
        }),
      ]);
    });

    it('la formación sigue existiendo, con temario vacío si era el último bloque', async () => {
      const only = await api.addBlock(formationId, 'Único');

      await api.http().delete(`/blocks/${only}`).expect(204);

      await expect(api.detail(formationId)).resolves.toMatchObject({
        id: formationId,
        blocks: [],
      });
    });

    it('la eliminación persiste tras reiniciar la aplicación', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      await lessons(blockId, 'L1');
      await api.http().delete(`/blocks/${blockId}`).expect(204);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      expect((await api.detail(formationId)).blocks).toEqual([]);
    });

    it('responde 404 al eliminarlo dos veces y no toca nada más', async () => {
      const keep = await api.addBlock(formationId, 'Se queda');
      const gone = await api.addBlock(formationId, 'Se va');
      await api.http().delete(`/blocks/${gone}`).expect(204);

      await api.http().delete(`/blocks/${gone}`).expect(404);

      await expect(api.titles(formationId)).resolves.toEqual(['Se queda']);
      expect(keep).toBeDefined();
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si el bloque no existe (%s)',
      async (id) => {
        const response = await api.http().delete(`/blocks/${id}`).expect(404);

        expect(response.body).toMatchObject({ statusCode: 404 });
      },
    );

    it('no exige Content-Type ni cuerpo', async () => {
      const blockId = await api.addBlock(formationId, 'M1');

      await api.http().delete(`/blocks/${blockId}`).expect(204);
    });

    it('dos eliminaciones simultáneas del mismo bloque: una 204 y otra 404, nunca 500', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      await lessons(blockId, 'L1', 'L2');

      const responses = await Promise.all([
        api.http().delete(`/blocks/${blockId}`),
        api.http().delete(`/blocks/${blockId}`),
      ]);

      expect(responses.map((r) => r.status).sort()).toEqual([204, 404]);
      await expect(api.prisma.lesson.count()).resolves.toBe(0);
    });
  });

  describe('DELETE /lessons/:lessonId', () => {
    it('elimina solo esa lección, con 204 sin cuerpo', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      const [, l2] = await lessons(blockId, 'L1', 'L2', 'L3');

      const response = await api.http().delete(`/lessons/${l2}`).expect(204);

      expect(response.body).toEqual({});
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L1',
        'L3',
      ]);
    });

    it('el bloque y los demás bloques no cambian', async () => {
      const a = await api.addBlock(formationId, 'A');
      const b = await api.addBlock(formationId, 'B');
      const [a1] = await lessons(a, 'A1', 'A2');
      await lessons(b, 'B1');

      await api.http().delete(`/lessons/${a1}`).expect(204);

      const detail = await api.detail(formationId);
      expect(detail.blocks.map((block) => block.title)).toEqual(['A', 'B']);
      expect(detail.blocks[0].lessons.map((l) => l.title)).toEqual(['A2']);
      expect(detail.blocks[1].lessons.map((l) => l.title)).toEqual(['B1']);
    });

    it('la última lección deja el bloque, sin lecciones', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      const [only] = await lessons(blockId, 'Única');

      await api.http().delete(`/lessons/${only}`).expect(204);

      expect((await api.detail(formationId)).blocks).toEqual([
        { id: blockId, title: 'M1', lessons: [] },
      ]);
    });

    it('conserva el orden relativo y una lección nueva va al final', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      const [l1] = await lessons(blockId, 'L1', 'L2', 'L3');
      await api.http().delete(`/lessons/${l1}`).expect(204);

      await api.addLesson(blockId, 'L4');

      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L2',
        'L3',
        'L4',
      ]);
    });

    it('la eliminación persiste tras reiniciar la aplicación', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      const [l1] = await lessons(blockId, 'L1', 'L2');
      await api.http().delete(`/lessons/${l1}`).expect(204);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L2',
      ]);
    });

    it('responde 404 al eliminarla dos veces', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      const [l1] = await lessons(blockId, 'L1', 'L2');
      await api.http().delete(`/lessons/${l1}`).expect(204);

      await api.http().delete(`/lessons/${l1}`).expect(404);

      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L2',
      ]);
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si la lección no existe (%s)',
      async (id) => {
        const response = await api.http().delete(`/lessons/${id}`).expect(404);

        expect(response.body).toMatchObject({ statusCode: 404 });
      },
    );

    it('un id de bloque no sirve como id de lección', async () => {
      const blockId = await api.addBlock(formationId, 'M1');

      await api.http().delete(`/lessons/${blockId}`).expect(404);

      await expect(api.titles(formationId)).resolves.toEqual(['M1']);
    });
  });

  describe('cascada desde la formación', () => {
    it('borrar la formación en la base elimina su temario', async () => {
      const blockId = await api.addBlock(formationId, 'M1');
      await lessons(blockId, 'L1', 'L2');

      await api.prisma.formation.delete({ where: { id: formationId } });

      await expect(api.prisma.block.count()).resolves.toBe(0);
      await expect(api.prisma.lesson.count()).resolves.toBe(0);
      await api.http().get(`/formations/${formationId}`).expect(404);
    });
  });
});
