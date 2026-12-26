import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createApp } from './formations-app';
import { MISSING_ID, syllabusApi } from './syllabus-helpers';

// Edición de bloques y de lecciones contra la base de prueba. Borra filas.

describe('Edición de bloques y lecciones (e2e)', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof syllabusApi>;
  let formationId: string;
  let blockId: string;
  let otherBlockId: string;
  let lessonId: string;

  beforeAll(async () => {
    app = await createApp();
    api = syllabusApi(app);
  });

  // Dos bloques; el primero con tres lecciones, la del medio con descripción.
  beforeEach(async () => {
    await api.prisma.formation.deleteMany();
    formationId = await api.formation();
    blockId = await api.addBlock(formationId, 'Módulo 1');
    otherBlockId = await api.addBlock(formationId, 'Módulo 2');
    await api.addLesson(blockId, 'Lección A');
    lessonId = await api.addLesson(blockId, 'Lección B', 'Descripción B');
    await api.addLesson(blockId, 'Lección C');
  });

  afterAll(async () => {
    await api.prisma?.formation.deleteMany();
    await app?.close();
  });

  describe('PATCH /blocks/:blockId', () => {
    it('cambia el título y responde 200 con el bloque y sus lecciones', async () => {
      const response = await api
        .http()
        .patch(`/blocks/${blockId}`)
        .send({ title: '  Módulo uno  ' })
        .expect(200);

      expect(response.body).toMatchObject({
        id: blockId,
        title: 'Módulo uno',
        lessons: [
          { title: 'Lección A' },
          { title: 'Lección B' },
          { title: 'Lección C' },
        ],
      });
    });

    it('no cambia su posición ni las de los demás, ni sus lecciones', async () => {
      await api
        .http()
        .patch(`/blocks/${blockId}`)
        .send({ title: 'Nuevo' })
        .expect(200);

      await expect(api.titles(formationId)).resolves.toEqual([
        'Nuevo',
        'Módulo 2',
      ]);
      await expect(api.blockPositions(formationId)).resolves.toEqual([0, 1]);
      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'Lección A',
        'Lección B',
        'Lección C',
      ]);
    });

    it('acepta el mismo título', async () => {
      await api
        .http()
        .patch(`/blocks/${blockId}`)
        .send({ title: 'Módulo 1' })
        .expect(200);
    });

    it('el cambio se ve tras reiniciar la aplicación', async () => {
      await api
        .http()
        .patch(`/blocks/${blockId}`)
        .send({ title: 'Persistente' })
        .expect(200);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      await expect(api.titles(formationId)).resolves.toEqual([
        'Persistente',
        'Módulo 2',
      ]);
    });

    it.each([
      ['vacío', { title: '' }],
      ['solo espacios', { title: '   ' }],
      ['ausente', {}],
      ['null', { title: null }],
      ['un número', { title: 3 }],
      ['de 201 caracteres', { title: 'a'.repeat(201) }],
      ['con U+0000', { title: 'a\u0000b' }],
      ['con un suplente suelto', { title: 'a\ud800b' }],
    ])(
      'responde 400 con un título %s y el bloque conserva su título',
      async (_case, body) => {
        await api.http().patch(`/blocks/${blockId}`).send(body).expect(400);

        await expect(api.titles(formationId)).resolves.toEqual([
          'Módulo 1',
          'Módulo 2',
        ]);
      },
    );

    it('responde 400 con un campo no previsto, también position o lessons', async () => {
      for (const extra of [{ position: 5 }, { lessons: 'x' }, { id: 'x' }]) {
        await api
          .http()
          .patch(`/blocks/${blockId}`)
          .send({ title: 'Nuevo', ...extra })
          .expect(400);
      }
      await expect(api.titles(formationId)).resolves.toEqual([
        'Módulo 1',
        'Módulo 2',
      ]);
    });

    it('responde 415 con otro tipo de contenido y 400 con JSON mal formado', async () => {
      await api
        .http()
        .patch(`/blocks/${blockId}`)
        .set('Content-Type', 'text/plain')
        .send('title=Nuevo')
        .expect(415);
      await api
        .http()
        .patch(`/blocks/${blockId}`)
        .set('Content-Type', 'application/json')
        .send('{"title":')
        .expect(400);
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si el bloque no existe (%s)',
      async (id) => {
        await api
          .http()
          .patch(`/blocks/${id}`)
          .send({ title: 'Nuevo' })
          .expect(404);
      },
    );
  });

  describe('PATCH /lessons/:lessonId', () => {
    const patch = (body: object, id = lessonId) =>
      api.http().patch(`/lessons/${id}`).send(body);

    it('cambia el título y la descripción y responde 200', async () => {
      const response = await patch({
        title: ' Lección B bis ',
        description: ' Nueva descripción ',
      }).expect(200);

      expect(response.body).toEqual({
        id: lessonId,
        title: 'Lección B bis',
        description: 'Nueva descripción',
        completed: false,
      });
    });

    it('no cambia su posición, su bloque ni las demás lecciones', async () => {
      await patch({ title: 'Otra', description: 'x' }).expect(200);

      await expect(api.lessonTitles(formationId, blockId)).resolves.toEqual([
        'Lección A',
        'Otra',
        'Lección C',
      ]);
      await expect(api.lessonPositions(blockId)).resolves.toEqual([0, 1, 2]);
      await expect(
        api.lessonTitles(formationId, otherBlockId),
      ).resolves.toEqual([]);
    });

    it('una descripción omitida conserva su valor', async () => {
      const response = await patch({ title: 'Solo título' }).expect(200);

      expect(response.body).toMatchObject({
        title: 'Solo título',
        description: 'Descripción B',
      });
    });

    it.each([null, '', '   '])(
      'la descripción %j la borra: queda null',
      async (description) => {
        const response = await patch({
          title: 'Lección B',
          description,
        }).expect(200);

        expect(
          (response.body as { description: unknown }).description,
        ).toBeNull();
        expect(
          (await api.detail(formationId)).blocks[0].lessons[1].description,
        ).toBeNull();
      },
    );

    it('añade una descripción a una lección que no la tenía', async () => {
      const first = (await api.detail(formationId)).blocks[0].lessons[0].id;

      const response = await patch(
        { title: 'Lección A', description: 'Nueva' },
        first,
      ).expect(200);

      expect((response.body as { description: string }).description).toBe(
        'Nueva',
      );
    });

    it('el cambio se ve tras reiniciar la aplicación', async () => {
      await patch({ title: 'Persistente', description: 'Sí' }).expect(200);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      expect(
        (await api.detail(formationId)).blocks[0].lessons[1],
      ).toMatchObject({
        title: 'Persistente',
        description: 'Sí',
      });
    });

    it.each([
      ['vacío', { title: '' }],
      ['solo espacios', { title: '  ' }],
      ['ausente', { description: 'solo descripción' }],
      ['null', { title: null }],
      ['un array', { title: ['a'] }],
      ['de 201 caracteres', { title: 'a'.repeat(201) }],
      ['con U+0000', { title: 'a\u0000b' }],
    ])(
      'responde 400 con un título %s y la lección no cambia',
      async (_case, body) => {
        await patch(body).expect(400);

        expect(
          (await api.detail(formationId)).blocks[0].lessons[1],
        ).toMatchObject({
          title: 'Lección B',
          description: 'Descripción B',
        });
      },
    );

    it('responde 400 con una descripción no válida y la lección no cambia', async () => {
      for (const description of [
        5,
        false,
        ['x'],
        { a: 1 },
        'a\u0000b',
        'a\udc00b',
      ]) {
        await patch({ title: 'Nueva', description }).expect(400);
      }

      expect(
        (await api.detail(formationId)).blocks[0].lessons[1],
      ).toMatchObject({
        title: 'Lección B',
        description: 'Descripción B',
      });
    });

    it('responde 400 con un campo no previsto, también blockId o position', async () => {
      for (const extra of [
        { blockId: otherBlockId },
        { position: 0 },
        { completedAt: 'x' },
      ]) {
        await patch({ title: 'Nueva', ...extra }).expect(400);
      }

      await expect(
        api.lessonTitles(formationId, otherBlockId),
      ).resolves.toEqual([]);
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si la lección no existe (%s)',
      async (id) => {
        await patch({ title: 'Nueva' }, id).expect(404);
      },
    );
  });
});
