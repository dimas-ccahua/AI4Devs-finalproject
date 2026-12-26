import type { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types';
import { createApp } from './formations-app';
import { MISSING_ID, syllabusApi } from './syllabus-helpers';

// Alta de bloques y de lecciones contra la base de prueba. Borra filas.

describe('Alta de bloques y lecciones (e2e)', () => {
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
    await api.prisma?.formation.deleteMany();
    await app?.close();
  });

  describe('POST /formations/:formationId/blocks', () => {
    it('crea el primer bloque, sin lecciones, con 201', async () => {
      const formationId = await api.formation();

      const response = await api
        .http()
        .post(`/formations/${formationId}/blocks`)
        .send({ title: 'Módulo 1' })
        .expect(201);

      expect(response.body).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
        title: 'Módulo 1',
        lessons: [],
      });
      expect((await api.detail(formationId)).blocks).toEqual([response.body]);
    });

    it('añade cada bloque al final del orden', async () => {
      const formationId = await api.formation();
      await api.addBlock(formationId, 'Primero');
      await api.addBlock(formationId, 'Segundo');
      await api.addBlock(formationId, 'Tercero');

      await expect(api.titles(formationId)).resolves.toEqual([
        'Primero',
        'Segundo',
        'Tercero',
      ]);
      await expect(api.blockPositions(formationId)).resolves.toEqual([0, 1, 2]);
    });

    it('sigue al final aunque haya saltos en la numeración', async () => {
      const formationId = await api.formation();
      await api.prisma.block.create({
        data: { formationId, title: 'Con salto', position: 40 },
      });

      await api.addBlock(formationId, 'Nuevo');

      await expect(api.titles(formationId)).resolves.toEqual([
        'Con salto',
        'Nuevo',
      ]);
      await expect(api.blockPositions(formationId)).resolves.toEqual([40, 41]);
    });

    it('no mezcla el orden de formaciones distintas', async () => {
      const first = await api.formation('A');
      const second = await api.formation('B');
      await api.addBlock(first, 'A1');
      await api.addBlock(first, 'A2');
      await api.addBlock(second, 'B1');

      await expect(api.blockPositions(second)).resolves.toEqual([0]);
      await expect(api.titles(first)).resolves.toEqual(['A1', 'A2']);
    });

    it('recorta el título', async () => {
      const formationId = await api.formation();

      const response = await api
        .http()
        .post(`/formations/${formationId}/blocks`)
        .send({ title: '  Módulo 1  ' })
        .expect(201);

      expect((response.body as { title: string }).title).toBe('Módulo 1');
    });

    it('conserva el bloque tras reiniciar la aplicación', async () => {
      const formationId = await api.formation();
      await api.addBlock(formationId, 'Módulo 1');
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      await expect(api.titles(formationId)).resolves.toEqual(['Módulo 1']);
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si la formación no existe (%s) y no crea nada',
      async (formationId) => {
        await api
          .http()
          .post(`/formations/${formationId}/blocks`)
          .send({ title: 'Módulo 1' })
          .expect(404);

        await expect(api.prisma.block.count()).resolves.toBe(0);
      },
    );
  });

  describe('POST /blocks/:blockId/lessons', () => {
    it('crea una lección solo con título: description null', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo 1');

      const response = await api
        .http()
        .post(`/blocks/${blockId}/lessons`)
        .send({ title: 'Introducción' })
        .expect(201);

      expect(response.body).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
        title: 'Introducción',
        description: null,
        completed: false,
      });
    });

    it('crea una lección con descripción', async () => {
      const blockId = await api.addBlock(await api.formation(), 'Módulo 1');

      const response = await api
        .http()
        .post(`/blocks/${blockId}/lessons`)
        .send({ title: 'Prompts', description: 'Subtítulo 1\nSubtítulo 2' })
        .expect(201);

      expect(response.body).toMatchObject({
        title: 'Prompts',
        description: 'Subtítulo 1\nSubtítulo 2',
      });
    });

    it.each([null, '', '   '])(
      'guarda la descripción %j como null',
      async (description) => {
        const blockId = await api.addBlock(await api.formation(), 'Módulo 1');

        const response = await api
          .http()
          .post(`/blocks/${blockId}/lessons`)
          .send({ title: 'L1', description })
          .expect(201);

        expect(
          (response.body as { description: unknown }).description,
        ).toBeNull();
      },
    );

    it('añade la lección al final de su bloque sin tocar otros', async () => {
      const formationId = await api.formation();
      const first = await api.addBlock(formationId, 'M1');
      const second = await api.addBlock(formationId, 'M2');
      await api.addLesson(first, 'A');
      await api.addLesson(first, 'B');
      await api.addLesson(second, 'X');

      await api.addLesson(first, 'C');

      await expect(api.lessonTitles(formationId, first)).resolves.toEqual([
        'A',
        'B',
        'C',
      ]);
      await expect(api.lessonTitles(formationId, second)).resolves.toEqual([
        'X',
      ]);
      await expect(api.lessonPositions(first)).resolves.toEqual([0, 1, 2]);
    });

    it('conserva la lección tras reiniciar la aplicación', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'M1');
      await api.addLesson(blockId, 'L1', 'Detalle');
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      expect((await api.detail(formationId)).blocks[0].lessons).toEqual([
        {
          id: expect.any(String) as string,
          title: 'L1',
          description: 'Detalle',
          completed: false,
        },
      ]);
    });

    it.each([MISSING_ID, 'no-es-un-uuid'])(
      'responde 404 si el bloque no existe (%s) y no crea nada',
      async (blockId) => {
        await api
          .http()
          .post(`/blocks/${blockId}/lessons`)
          .send({ title: 'L1' })
          .expect(404);

        await expect(api.prisma.lesson.count()).resolves.toBe(0);
      },
    );
  });

  describe.each([
    {
      name: 'bloque',
      path: (ids: { formationId: string; blockId: string }) =>
        `/formations/${ids.formationId}/blocks`,
      count: () => api.prisma.block.count(),
    },
    {
      name: 'lección',
      path: (ids: { formationId: string; blockId: string }) =>
        `/blocks/${ids.blockId}/lessons`,
      count: () => api.prisma.lesson.count(),
    },
  ])('validación del título de un $name', ({ path, count }) => {
    let url: string;

    beforeEach(async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'Módulo existente');
      url = path({ formationId, blockId });
    });

    const send = (body: unknown) =>
      api
        .http()
        .post(url)
        .send(body as object);

    it.each([
      ['vacío', { title: '' }],
      ['solo espacios', { title: '   ' }],
      ['ausente', {}],
      ['null', { title: null }],
      ['un número', { title: 5 }],
      ['un booleano', { title: true }],
      ['un array', { title: ['a'] }],
      ['un objeto', { title: { a: 1 } }],
      ['de 201 caracteres', { title: 'a'.repeat(201) }],
      ['con U+0000', { title: 'Mó\u0000dulo' }],
      ['con un suplente suelto', { title: 'a\ud800b' }],
    ])('responde 400 con un título %s y no crea nada', async (_case, body) => {
      const before = await count();

      const response = await send(body).expect(400);

      expect(response.body).toMatchObject({ statusCode: 400 });
      await expect(count()).resolves.toBe(before);
    });

    it('acepta 200 caracteres y 200 emojis', async () => {
      await send({ title: 'a'.repeat(200) }).expect(201);
      await send({ title: '😀'.repeat(200) }).expect(201);
    });

    it('acepta Unicode válido', async () => {
      const response = await send({ title: 'Módulo 1 — 日本語 😀' }).expect(
        201,
      );

      expect((response.body as { title: string }).title).toBe(
        'Módulo 1 — 日本語 😀',
      );
    });
  });

  describe('descripción de una lección', () => {
    let url: string;

    beforeEach(async () => {
      const blockId = await api.addBlock(await api.formation(), 'M1');
      url = `/blocks/${blockId}/lessons`;
    });

    it.each([
      ['un número', 5],
      ['un booleano', false],
      ['un array', ['a']],
      ['un objeto', { a: 1 }],
      ['con U+0000', 'a\u0000b'],
      ['con un suplente suelto', 'a\udc00b'],
    ])('responde 400 con una descripción %s', async (_case, description) => {
      await api.http().post(url).send({ title: 'L1', description }).expect(400);

      await expect(api.prisma.lesson.count()).resolves.toBe(0);
    });

    it('admite una descripción larga', async () => {
      const description = 'línea\n'.repeat(5000);

      const response = await api
        .http()
        .post(url)
        .send({ title: 'L1', description: description.trim() })
        .expect(201);

      expect((response.body as { description: string }).description).toBe(
        description.trim(),
      );
    });
  });

  describe('comprobaciones de la petición', () => {
    let formationId: string;
    let blockId: string;

    beforeEach(async () => {
      formationId = await api.formation();
      blockId = await api.addBlock(formationId, 'Existente');
    });

    const targets = () => [
      {
        name: 'bloque',
        url: `/formations/${formationId}/blocks`,
        count: () => api.prisma.block.count(),
        already: 1,
      },
      {
        name: 'lección',
        url: `/blocks/${blockId}/lessons`,
        count: () => api.prisma.lesson.count(),
        already: 0,
      },
    ];

    it('responde 415 si el tipo de contenido no es application/json', async () => {
      for (const target of targets()) {
        await api
          .http()
          .post(target.url)
          .set('Content-Type', 'text/plain')
          .send('title=Módulo 1')
          .expect(415);
        await api
          .http()
          .post(target.url)
          .type('form')
          .send({ title: 'Módulo 1' })
          .expect(415);
        await expect(target.count()).resolves.toBe(target.already);
      }
    });

    it('responde 415 sin Content-Type', async () => {
      for (const target of targets()) {
        await api.http().post(target.url).expect(415);
      }
    });

    it.each([
      ['id', 'x'],
      ['position', 3],
      ['completedAt', '2026-01-01T00:00:00.000Z'],
      ['constructor', 'x'],
      ['toString', 'x'],
      ['hasOwnProperty', 'x'],
    ])('responde 400 con el campo no previsto %s', async (key, value) => {
      for (const target of targets()) {
        await api
          .http()
          .post(target.url)
          .send({ title: 'Módulo 1', [key]: value })
          .expect(400);
        await expect(target.count()).resolves.toBe(target.already);
      }
    });

    it('responde 400 con la clave __proto__ de un JSON', async () => {
      for (const target of targets()) {
        await api
          .http()
          .post(target.url)
          .set('Content-Type', 'application/json')
          .send('{"title":"Módulo 1","__proto__":{"x":1}}')
          .expect(400);
        await expect(target.count()).resolves.toBe(target.already);
      }
    });

    it.each([
      ['mal formado', '{"title":'],
      ['un array', '[{"title":"a"}]'],
      ['una cadena', '"a"'],
      ['un número', '5'],
      ['null', 'null'],
      ['vacío', ''],
    ])('responde 400 con un cuerpo %s', async (_case, raw) => {
      for (const target of targets()) {
        await api
          .http()
          .post(target.url)
          .set('Content-Type', 'application/json')
          .send(raw)
          .expect(400);
        await expect(target.count()).resolves.toBe(target.already);
      }
    });

    it('responde 413 con un cuerpo de más de 102400 bytes y 400 con uno en el límite sin título', async () => {
      const big = JSON.stringify({ title: 'a'.repeat(102_401) });
      const bigger = Buffer.byteLength(big);
      expect(bigger).toBeGreaterThan(102_400);

      for (const target of targets()) {
        const response = await api
          .http()
          .post(target.url)
          .set('Content-Type', 'application/json')
          .send(big)
          .expect(413);
        expect(response.body).toMatchObject({ statusCode: 413 });
        await expect(target.count()).resolves.toBe(target.already);
      }
    });

    it('con cuerpo de justo 102400 bytes llega a la validación', async () => {
      const exact = JSON.stringify({ title: 'a'.repeat(102_400 - 12) });
      expect(Buffer.byteLength(exact)).toBe(102_400);

      // El título tiene más de 200 caracteres: lo rechaza la validación (400),
      // no el límite de tamaño (413).
      for (const target of targets()) {
        await api
          .http()
          .post(target.url)
          .set('Content-Type', 'application/json')
          .send(exact)
          .expect(400);
      }
    });

    it('rechaza campos anidados sin agotar la pila', async () => {
      // Se envía como texto: serializar un objeto tan profundo agotaría la pila
      // del propio cliente de pruebas.
      const depth = 20_000;
      const nested = `${'['.repeat(depth)}"x"${']'.repeat(depth)}`;

      for (const target of targets()) {
        await api
          .http()
          .post(target.url)
          .set('Content-Type', 'application/json')
          .send(`{"title":${nested}}`)
          .expect(400);
        await expect(target.count()).resolves.toBe(target.already);
      }
    });
  });

  describe('altas simultáneas', () => {
    it('diez bloques a la vez reciben posiciones distintas y consecutivas', async () => {
      const formationId = await api.formation();

      const responses = await Promise.all(
        Array.from({ length: 10 }, (_, i) =>
          api
            .http()
            .post(`/formations/${formationId}/blocks`)
            .send({ title: `B${i}` }),
        ),
      );

      expect(responses.map((r) => r.status)).toEqual(Array(10).fill(201));
      await expect(api.blockPositions(formationId)).resolves.toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);
    });

    it('diez lecciones a la vez reciben posiciones distintas y consecutivas', async () => {
      const blockId = await api.addBlock(await api.formation(), 'M1');

      const responses = await Promise.all(
        Array.from({ length: 10 }, (_, i) =>
          api
            .http()
            .post(`/blocks/${blockId}/lessons`)
            .send({ title: `L${i}` }),
        ),
      );

      expect(responses.map((r) => r.status)).toEqual(Array(10).fill(201));
      await expect(api.lessonPositions(blockId)).resolves.toEqual([
        0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
      ]);
    });
  });
});
