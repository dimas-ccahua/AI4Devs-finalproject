import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createApp } from './formations-app';
import { MISSING_ID, syllabusApi } from './syllabus-helpers';

// Subir y bajar bloques y lecciones, a través de la API, contra la base de
// prueba. Borra filas.

type Direction = 'UP' | 'DOWN';

describe('Reordenación del temario (e2e)', () => {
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

  const moveBlock = (id: string, direction: Direction) =>
    api.http().post(`/blocks/${id}/move`).send({ direction });
  const moveLesson = (id: string, direction: Direction) =>
    api.http().post(`/lessons/${id}/move`).send({ direction });

  // Crea bloques con los títulos dados y devuelve sus identificadores.
  const blocks = async (...titles: string[]) => {
    const ids: string[] = [];
    for (const title of titles) {
      ids.push(await api.addBlock(formationId, title));
    }
    return ids;
  };
  const lessons = async (blockId: string, ...titles: string[]) => {
    const ids: string[] = [];
    for (const title of titles) {
      ids.push(await api.addLesson(blockId, title));
    }
    return ids;
  };
  // Posición de cada bloque por título, tal como está en la base.
  const blockPositionByTitle = async () =>
    Object.fromEntries(
      (await api.prisma.block.findMany({ where: { formationId } })).map((b) => [
        b.title,
        b.position,
      ]),
    );
  const lessonPositionByTitle = async (blockId: string) =>
    Object.fromEntries(
      (await api.prisma.lesson.findMany({ where: { blockId } })).map((l) => [
        l.title,
        l.position,
      ]),
    );

  describe('bloques', () => {
    it('sube un bloque una posición y responde 204 sin cuerpo', async () => {
      const [, , c] = await blocks('A', 'B', 'C');

      const response = await moveBlock(c, 'UP').expect(204);

      expect(response.body).toEqual({});
      await expect(api.titles(formationId)).resolves.toEqual(['A', 'C', 'B']);
    });

    it('baja un bloque una posición', async () => {
      const [a] = await blocks('A', 'B', 'C');

      await moveBlock(a, 'DOWN').expect(204);

      await expect(api.titles(formationId)).resolves.toEqual(['B', 'A', 'C']);
    });

    it('intercambia exactamente las posiciones de los dos bloques y deja las demás', async () => {
      const [, b] = await blocks('A', 'B', 'C', 'D');
      const before = await blockPositionByTitle();

      await moveBlock(b, 'UP').expect(204);

      expect(await blockPositionByTitle()).toEqual({
        ...before,
        A: before.B,
        B: before.A,
      });
      await expect(api.blockPositions(formationId)).resolves.toEqual([
        0, 1, 2, 3,
      ]);
    });

    it('con saltos en la numeración intercambia las posiciones reales de los vecinos', async () => {
      const f = formationId;
      const make = (title: string, position: number) =>
        api.prisma.block.create({ data: { formationId: f, title, position } });
      await make('A', 10);
      const b = await make('B', 20);
      const c = await make('C', 40);
      await make('D', 95);

      // C sube: su vecino superior es B (20), no la posición 39.
      await moveBlock(c.id, 'UP').expect(204);
      expect(await blockPositionByTitle()).toEqual({
        A: 10,
        C: 20,
        B: 40,
        D: 95,
      });
      await expect(api.titles(f)).resolves.toEqual(['A', 'C', 'B', 'D']);

      // B baja y salta hasta D: intercambia 40 con 95.
      await moveBlock(b.id, 'DOWN').expect(204);
      expect(await blockPositionByTitle()).toEqual({
        A: 10,
        C: 20,
        D: 40,
        B: 95,
      });
      await expect(api.titles(f)).resolves.toEqual(['A', 'C', 'D', 'B']);
    });

    it('no deja posiciones duplicadas ni huecos nuevos tras muchos movimientos', async () => {
      const ids = await blocks('A', 'B', 'C', 'D', 'E');
      const moves: [number, Direction][] = [
        [4, 'UP'],
        [4, 'UP'],
        [0, 'DOWN'],
        [2, 'UP'],
        [1, 'DOWN'],
        [3, 'DOWN'],
        [0, 'UP'],
        [4, 'DOWN'],
      ];

      for (const [index, direction] of moves) {
        // Los movimientos que no caben en el extremo responden 409 y no cambian nada.
        const response = await moveBlock(ids[index], direction);
        expect([204, 409]).toContain(response.status);
      }

      const positions = await api.blockPositions(formationId);
      expect(positions).toEqual([0, 1, 2, 3, 4]);
      expect([...(await api.titles(formationId))].sort()).toEqual([
        'A',
        'B',
        'C',
        'D',
        'E',
      ]);
    });

    it('subir y bajar el mismo bloque devuelve el orden original', async () => {
      const [, , c] = await blocks('A', 'B', 'C');

      await moveBlock(c, 'UP').expect(204);
      await moveBlock(c, 'DOWN').expect(204);

      await expect(api.titles(formationId)).resolves.toEqual(['A', 'B', 'C']);
    });

    it('lleva un bloque del último al primer puesto con subidas sucesivas', async () => {
      const [, , , d] = await blocks('A', 'B', 'C', 'D');

      await moveBlock(d, 'UP').expect(204);
      await moveBlock(d, 'UP').expect(204);
      await moveBlock(d, 'UP').expect(204);

      await expect(api.titles(formationId)).resolves.toEqual([
        'D',
        'A',
        'B',
        'C',
      ]);
      await moveBlock(d, 'UP').expect(409);
    });

    it('no toca las lecciones de los bloques que se intercambian', async () => {
      const [a, b] = await blocks('A', 'B');
      await lessons(a, 'A1', 'A2');
      await lessons(b, 'B1');

      await moveBlock(a, 'DOWN').expect(204);

      const detail = await api.detail(formationId);
      expect(detail.blocks.map((block) => block.title)).toEqual(['B', 'A']);
      expect(detail.blocks[0].lessons.map((l) => l.title)).toEqual(['B1']);
      expect(detail.blocks[1].lessons.map((l) => l.title)).toEqual([
        'A1',
        'A2',
      ]);
    });

    it('no afecta a otras formaciones', async () => {
      const other = await api.formation('Otra');
      const otherBlocks = [
        await api.addBlock(other, 'X'),
        await api.addBlock(other, 'Y'),
      ];
      const [, b] = await blocks('A', 'B');

      await moveBlock(b, 'UP').expect(204);

      await expect(api.titles(other)).resolves.toEqual(['X', 'Y']);
      await expect(api.blockPositions(other)).resolves.toEqual([0, 1]);
      expect(otherBlocks).toHaveLength(2);
    });

    it('el nuevo orden persiste tras reiniciar la aplicación', async () => {
      const [, , c] = await blocks('A', 'B', 'C');
      await moveBlock(c, 'UP').expect(204);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      await expect(api.titles(formationId)).resolves.toEqual(['A', 'C', 'B']);
    });

    it('un bloque nuevo se añade al final del orden ya reordenado', async () => {
      const [, , c] = await blocks('A', 'B', 'C');
      await moveBlock(c, 'UP').expect(204);

      await api.addBlock(formationId, 'D');

      await expect(api.titles(formationId)).resolves.toEqual([
        'A',
        'C',
        'B',
        'D',
      ]);
    });

    describe('en los extremos', () => {
      it('responde 409 al subir el primero y no cambia nada', async () => {
        const [a] = await blocks('A', 'B', 'C');
        const before = await blockPositionByTitle();

        const response = await moveBlock(a, 'UP').expect(409);

        expect(response.body).toMatchObject({ statusCode: 409 });
        expect(await blockPositionByTitle()).toEqual(before);
      });

      it('responde 409 al bajar el último y no cambia nada', async () => {
        const [, , c] = await blocks('A', 'B', 'C');
        const before = await blockPositionByTitle();

        await moveBlock(c, 'DOWN').expect(409);

        expect(await blockPositionByTitle()).toEqual(before);
      });

      it('un bloque único no puede subir ni bajar', async () => {
        const [only] = await blocks('Único');

        await moveBlock(only, 'UP').expect(409);
        await moveBlock(only, 'DOWN').expect(409);

        await expect(api.blockPositions(formationId)).resolves.toEqual([0]);
      });

      it('el único vecino es de otra formación: sigue siendo el extremo', async () => {
        const other = await api.formation('Otra');
        await api.addBlock(other, 'Ajeno');
        const [mine] = await blocks('Mío');

        await moveBlock(mine, 'UP').expect(409);
        await moveBlock(mine, 'DOWN').expect(409);
      });
    });

    describe('entradas no válidas', () => {
      it.each([MISSING_ID, 'no-es-un-uuid'])(
        'responde 404 si el bloque no existe (%s)',
        async (id) => {
          await moveBlock(id, 'UP').expect(404);
        },
      );

      it.each([
        ['ausente', {}],
        ['en minúsculas', { direction: 'up' }],
        ['desconocida', { direction: 'LEFT' }],
        ['null', { direction: null }],
        ['un número', { direction: 1 }],
        ['un array', { direction: ['UP'] }],
      ])(
        'responde 400 con direction %s y no cambia nada',
        async (_case, body) => {
          const [a] = await blocks('A', 'B');

          await api.http().post(`/blocks/${a}/move`).send(body).expect(400);

          await expect(api.titles(formationId)).resolves.toEqual(['A', 'B']);
        },
      );

      it('responde 400 con un campo no previsto como position', async () => {
        const [a] = await blocks('A', 'B');

        await api
          .http()
          .post(`/blocks/${a}/move`)
          .send({ direction: 'DOWN', position: 5 })
          .expect(400);

        await expect(api.titles(formationId)).resolves.toEqual(['A', 'B']);
      });

      it('responde 415 sin cuerpo JSON y 400 con JSON mal formado', async () => {
        const [a] = await blocks('A', 'B');

        await api.http().post(`/blocks/${a}/move`).expect(415);
        await api
          .http()
          .post(`/blocks/${a}/move`)
          .set('Content-Type', 'application/json')
          .send('{"direction":')
          .expect(400);

        await expect(api.titles(formationId)).resolves.toEqual(['A', 'B']);
      });
    });
  });

  describe('lecciones', () => {
    let blockId: string;
    let otherBlockId: string;

    beforeEach(async () => {
      [blockId, otherBlockId] = await blocks('M1', 'M2');
    });

    it('sube y baja una lección dentro de su bloque, con 204', async () => {
      const [l1, , l3] = await lessons(blockId, 'L1', 'L2', 'L3');

      await moveLesson(l3, 'UP').expect(204);
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L1',
        'L3',
        'L2',
      ]);

      await moveLesson(l1, 'DOWN').expect(204);
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L3',
        'L1',
        'L2',
      ]);
    });

    it('intercambia exactamente las posiciones de las dos lecciones y deja las demás', async () => {
      const [, l2] = await lessons(blockId, 'L1', 'L2', 'L3', 'L4');
      const before = await lessonPositionByTitle(blockId);

      await moveLesson(l2, 'DOWN').expect(204);

      expect(await lessonPositionByTitle(blockId)).toEqual({
        ...before,
        L2: before.L3,
        L3: before.L2,
      });
      await expect(api.lessonPositions(blockId)).resolves.toEqual([0, 1, 2, 3]);
    });

    it('con saltos en la numeración intercambia las posiciones reales', async () => {
      const make = (title: string, position: number) =>
        api.prisma.lesson.create({ data: { blockId, title, position } });
      await make('A', 5);
      await make('B', 50);
      const c = await make('C', 51);

      await moveLesson(c.id, 'UP').expect(204);

      expect(await lessonPositionByTitle(blockId)).toEqual({
        A: 5,
        C: 50,
        B: 51,
      });
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'A',
        'C',
        'B',
      ]);
    });

    it('nunca cambia de bloque ni toca las lecciones de otro bloque con las mismas posiciones', async () => {
      const [, a2] = await lessons(blockId, 'A1', 'A2');
      await lessons(otherBlockId, 'B1', 'B2');
      const otherBefore = await lessonPositionByTitle(otherBlockId);

      await moveLesson(a2, 'UP').expect(204);

      const detail = await api.detail(formationId);
      expect(detail.blocks[0].lessons.map((l) => l.title)).toEqual([
        'A2',
        'A1',
      ]);
      expect(detail.blocks[1].lessons.map((l) => l.title)).toEqual([
        'B1',
        'B2',
      ]);
      expect(await lessonPositionByTitle(otherBlockId)).toEqual(otherBefore);
    });

    it('conserva el título y la descripción al mover', async () => {
      const first = await api.addLesson(blockId, 'L1', 'Detalle 1');
      await api.addLesson(blockId, 'L2', 'Detalle 2');

      await moveLesson(first, 'DOWN').expect(204);

      expect((await api.detail(formationId)).blocks[0].lessons).toEqual([
        expect.objectContaining({ title: 'L2', description: 'Detalle 2' }),
        expect.objectContaining({ title: 'L1', description: 'Detalle 1' }),
      ]);
    });

    it('el nuevo orden persiste tras reiniciar la aplicación', async () => {
      const [, l2] = await lessons(blockId, 'L1', 'L2');
      await moveLesson(l2, 'UP').expect(204);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'L2',
        'L1',
      ]);
    });

    it('responde 409 en los extremos y no cambia nada', async () => {
      const [l1, , l3] = await lessons(blockId, 'L1', 'L2', 'L3');
      const before = await lessonPositionByTitle(blockId);

      await moveLesson(l1, 'UP').expect(409);
      await moveLesson(l3, 'DOWN').expect(409);

      expect(await lessonPositionByTitle(blockId)).toEqual(before);
    });

    it('una lección única no puede subir ni bajar, aunque haya lecciones en otros bloques', async () => {
      const [only] = await lessons(blockId, 'Única');
      await lessons(otherBlockId, 'Ajena');

      await moveLesson(only, 'UP').expect(409);
      await moveLesson(only, 'DOWN').expect(409);
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si la lección no existe (%s)',
      async (id) => {
        await moveLesson(id, 'UP').expect(404);
      },
    );

    it.each([{}, { direction: 'SIDEWAYS' }, { direction: 'UP', blockId: 'x' }])(
      'responde 400 con el cuerpo %j y no cambia nada',
      async (body) => {
        const [l1] = await lessons(blockId, 'L1', 'L2');

        await api.http().post(`/lessons/${l1}/move`).send(body).expect(400);

        await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
          'L1',
          'L2',
        ]);
      },
    );
  });

  describe('simultaneidad', () => {
    it('dos subidas simultáneas del último bloque se aplican una detrás de otra', async () => {
      const [, , c] = await blocks('A', 'B', 'C');

      const responses = await Promise.all([
        moveBlock(c, 'UP'),
        moveBlock(c, 'UP'),
      ]);

      expect(responses.map((r) => r.status)).toEqual([204, 204]);
      await expect(api.titles(formationId)).resolves.toEqual(['C', 'A', 'B']);
    });

    it('dos subidas simultáneas del primero: ambas 409 y nada cambia', async () => {
      const [a] = await blocks('A', 'B', 'C');

      const responses = await Promise.all([
        moveBlock(a, 'UP'),
        moveBlock(a, 'UP'),
      ]);

      expect(responses.map((r) => r.status)).toEqual([409, 409]);
      await expect(api.titles(formationId)).resolves.toEqual(['A', 'B', 'C']);
    });

    it('veinte movimientos mezclados dejan un orden coherente y ningún 500', async () => {
      const ids = await blocks('A', 'B', 'C', 'D', 'E');
      const requests = Array.from({ length: 20 }, (_, i) =>
        moveBlock(ids[i % 5], i % 3 === 0 ? 'DOWN' : 'UP'),
      );

      const responses = await Promise.all(requests);

      for (const response of responses) {
        expect([204, 409]).toContain(response.status);
      }
      await expect(api.blockPositions(formationId)).resolves.toEqual([
        0, 1, 2, 3, 4,
      ]);
      expect([...(await api.titles(formationId))].sort()).toEqual([
        'A',
        'B',
        'C',
        'D',
        'E',
      ]);
    });

    it('veinte movimientos mezclados de lecciones dejan un orden coherente y ningún 500', async () => {
      const [blockId] = await blocks('M1');
      const ids = await lessons(blockId, 'L1', 'L2', 'L3', 'L4');
      const requests = Array.from({ length: 20 }, (_, i) =>
        moveLesson(ids[i % 4], i % 2 === 0 ? 'DOWN' : 'UP'),
      );

      const responses = await Promise.all(requests);

      for (const response of responses) {
        expect([204, 409]).toContain(response.status);
      }
      await expect(api.lessonPositions(blockId)).resolves.toEqual([0, 1, 2, 3]);
      expect(
        [...(await api.lessonTitles(formationId, blockId))].sort(),
      ).toEqual(['L1', 'L2', 'L3', 'L4']);
    });

    it('un alta y un movimiento a la vez no chocan', async () => {
      const [, b] = await blocks('A', 'B');

      const responses = await Promise.all([
        moveBlock(b, 'UP'),
        api
          .http()
          .post(`/formations/${formationId}/blocks`)
          .send({ title: 'C' }),
        api
          .http()
          .post(`/formations/${formationId}/blocks`)
          .send({ title: 'D' }),
      ]);

      expect(responses.map((r) => r.status)).toEqual([204, 201, 201]);
      await expect(api.blockPositions(formationId)).resolves.toEqual([
        0, 1, 2, 3,
      ]);
    });
  });

  it('la API nunca expone position', async () => {
    const [a] = await blocks('A', 'B');
    await lessons(a, 'L1');

    const detail = JSON.stringify(await api.detail(formationId));

    expect(detail).not.toContain('position');
  });
});
