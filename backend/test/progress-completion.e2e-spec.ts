import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp, FRONTEND_ORIGIN } from './formations-app';
import { MISSING_ID, syllabusApi } from './syllabus-helpers';

// `PUT /lessons/:lessonId/completion` contra la base de prueba (spec
// `progress`). Borra filas: solo contra la base de prueba.

describe('Marcar y desmarcar lecciones (e2e)', () => {
  let app: INestApplication<App>;
  let api: ReturnType<typeof syllabusApi>;
  let formationId: string;
  let blockId: string;
  let otherBlockId: string;
  let lessons: string[];
  let otherLesson: string;

  beforeAll(async () => {
    app = await createApp();
    api = syllabusApi(app);
  });

  // Un bloque con tres lecciones y otro con una.
  beforeEach(async () => {
    await api.prisma.formation.deleteMany();
    formationId = await api.formation();
    blockId = await api.addBlock(formationId, 'Módulo 1');
    otherBlockId = await api.addBlock(formationId, 'Módulo 2');
    lessons = [
      await api.addLesson(blockId, 'L1', 'Descripción 1'),
      await api.addLesson(blockId, 'L2'),
      await api.addLesson(blockId, 'L3'),
    ];
    otherLesson = await api.addLesson(otherBlockId, 'M1');
  });

  afterAll(async () => {
    await api.prisma?.formation.deleteMany();
    await app?.close();
  });

  const put = (id: string, body?: unknown) =>
    api
      .http()
      .put(`/lessons/${id}/completion`)
      .send(body as object);

  const states = async () =>
    (await api.detail(formationId)).blocks.map((block) =>
      block.lessons.map((lesson) => lesson.completed),
    );

  const storedDate = async (id: string) =>
    (
      await api.prisma.lesson.findUniqueOrThrow({
        where: { id },
        select: { completedAt: true },
      })
    ).completedAt;

  describe('marcar', () => {
    it('responde 200 con la lección completada y la consulta la muestra', async () => {
      const response = await put(lessons[1], { completed: true }).expect(200);

      expect(response.body).toEqual({
        id: lessons[1],
        title: 'L2',
        description: null,
        completed: true,
      });
      await expect(states()).resolves.toEqual([[false, true, false], [false]]);
    });

    it('conserva el estado al cerrar y recrear la aplicación', async () => {
      await put(lessons[0], { completed: true }).expect(200);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      await expect(states()).resolves.toEqual([[true, false, false], [false]]);
    });

    it('marcar una lección ya completada responde 200, la deja completada y conserva su fecha', async () => {
      await put(lessons[0], { completed: true }).expect(200);
      const first = await storedDate(lessons[0]);
      await new Promise((resolve) => setTimeout(resolve, 10));

      const response = await put(lessons[0], { completed: true }).expect(200);

      expect(response.body).toMatchObject({ completed: true });
      expect((await storedDate(lessons[0]))?.getTime()).toBe(first?.getTime());
    });

    it('no cambia las demás lecciones, su orden ni su bloque', async () => {
      const before = await api.detail(formationId);

      await put(lessons[1], { completed: true }).expect(200);

      const after = await api.detail(formationId);
      expect(
        after.blocks.map((b) => b.lessons.map((l) => [l.id, l.title])),
      ).toEqual(
        before.blocks.map((b) => b.lessons.map((l) => [l.id, l.title])),
      );
      await expect(api.lessonPositions(blockId)).resolves.toEqual([0, 1, 2]);
      expect(await states()).toEqual([[false, true, false], [false]]);
    });
  });

  describe('desmarcar', () => {
    it('responde 200 con la lección pendiente y la consulta la muestra', async () => {
      await put(lessons[1], { completed: true }).expect(200);

      const response = await put(lessons[1], { completed: false }).expect(200);

      expect(response.body).toMatchObject({ id: lessons[1], completed: false });
      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
      expect(await storedDate(lessons[1])).toBeNull();
    });

    it('el estado pendiente se conserva al recrear la aplicación', async () => {
      await put(lessons[2], { completed: true }).expect(200);
      await put(lessons[2], { completed: false }).expect(200);
      await app.close();

      app = await createApp();
      api = syllabusApi(app);

      expect((await states())[0]).toEqual([false, false, false]);
    });

    it('desmarcar una lección pendiente responde 200 y la deja pendiente', async () => {
      const response = await put(lessons[0], { completed: false }).expect(200);

      expect(response.body).toMatchObject({ completed: false });
      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
    });

    it('volver a marcar tras desmarcar deja la lección completada', async () => {
      await put(lessons[0], { completed: true }).expect(200);
      await put(lessons[0], { completed: false }).expect(200);
      await put(lessons[0], { completed: true }).expect(200);

      expect((await states())[0][0]).toBe(true);
    });
  });

  describe('lección inexistente', () => {
    it.each([true, false])(
      'responde 404 con ErrorResponse al poner completed %s en un UUID sin lección',
      async (completed) => {
        const response = await put(MISSING_ID, { completed }).expect(404);

        expect(response.body).toMatchObject({ statusCode: 404 });
        expect(typeof (response.body as { message: unknown }).message).toBe(
          'string',
        );
      },
    );

    it.each(['no-es-un-uuid', '123', '00000000-0000-4000-8000-00000000000g'])(
      'responde 404, igual que una lección inexistente, con el identificador %s',
      async (id) => {
        const response = await put(id, { completed: true }).expect(404);

        expect(response.body).toMatchObject({ statusCode: 404 });
      },
    );

    it('no cambia nada', async () => {
      await put(MISSING_ID, { completed: true }).expect(404);

      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
      await expect(api.prisma.lesson.count()).resolves.toBe(4);
      expect(otherLesson).toBeDefined();
    });
  });

  describe('validación del cuerpo (400 sin cambios)', () => {
    const bodies: [string, unknown][] = [
      ['completed ausente', {}],
      ['completed nulo', { completed: null }],
      ['completed "true"', { completed: 'true' }],
      ['completed 1', { completed: 1 }],
      ['completed 0', { completed: 0 }],
      ['completed un array', { completed: [true] }],
      ['completed un objeto', { completed: { value: true } }],
      ['un array', [{ completed: true }]],
      ['null', null],
      ['una cadena', 'true'],
      ['un número', 1],
      ['completedAt', { completed: true, completedAt: '2026-12-26' }],
      ['id', { completed: true, id: MISSING_ID }],
      ['position', { completed: true, position: 0 }],
      ['title', { completed: true, title: 'x' }],
    ];

    it.each(bodies)('rechaza %s', async (_name, body) => {
      const response = await api
        .http()
        .put(`/lessons/${lessons[0]}/completion`)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify(body))
        .expect(400);

      expect(response.body).toMatchObject({ statusCode: 400 });
      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
    });

    it('rechaza __proto__ y constructor como claves', async () => {
      for (const raw of [
        '{"completed":true,"__proto__":{"x":1}}',
        '{"completed":true,"constructor":{"x":1}}',
      ]) {
        await api
          .http()
          .put(`/lessons/${lessons[0]}/completion`)
          .set('Content-Type', 'application/json')
          .send(raw)
          .expect(400);
      }
      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
    });

    it('rechaza un JSON mal formado', async () => {
      await api
        .http()
        .put(`/lessons/${lessons[0]}/completion`)
        .set('Content-Type', 'application/json')
        .send('{"completed": tru')
        .expect(400);

      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
    });

    it('rechaza un cuerpo ausente', async () => {
      await api
        .http()
        .put(`/lessons/${lessons[0]}/completion`)
        .set('Content-Type', 'application/json')
        .expect(400);
    });

    it('responde 415 a otro Content-Type y no cambia nada', async () => {
      await api
        .http()
        .put(`/lessons/${lessons[0]}/completion`)
        .set('Content-Type', 'text/plain')
        .send('{"completed":true}')
        .expect(415);
      await api
        .http()
        .put(`/lessons/${lessons[0]}/completion`)
        .type('form')
        .send({ completed: 'true' })
        .expect(415);

      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
    });

    it('responde 413 a un cuerpo de más de 102400 bytes y no cambia nada', async () => {
      const response = await api
        .http()
        .put(`/lessons/${lessons[0]}/completion`)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ completed: true, extra: 'a'.repeat(102_401) }))
        .expect(413);

      expect(response.body).toMatchObject({ statusCode: 413 });
      await expect(states()).resolves.toEqual([[false, false, false], [false]]);
    });
  });

  describe('CORS', () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options(`/lessons/${MISSING_ID}/completion`)
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'PUT')
        .set('Access-Control-Request-Headers', 'content-type');

    it('autoriza el preflight del origen configurado para PUT, sin 415', async () => {
      const response = await preflight(FRONTEND_ORIGIN);

      expect(response.status).toBe(204);
      expect(response.headers['access-control-allow-origin']).toBe(
        FRONTEND_ORIGIN,
      );
      expect(response.headers['access-control-allow-methods']).toContain('PUT');
      expect(
        response.headers['access-control-allow-headers']?.toLowerCase(),
      ).toContain('content-type');
    });

    it('no autoriza otro origen', async () => {
      const response = await preflight('https://otro.example');

      expect(response.headers['access-control-allow-origin']).not.toBe(
        'https://otro.example',
      );
      expect(response.headers['access-control-allow-origin']).not.toBe('*');
    });
  });
});

describe('Fallo inesperado al marcar (e2e)', () => {
  let app: INestApplication<App>;
  const SECRET = 'detalle-interno: password authentication failed';
  const fail = () => Promise.reject(new Error(SECRET));

  beforeAll(async () => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    app = await createApp((builder) =>
      builder.overrideProvider(PrismaService).useValue({
        lesson: { update: fail, updateMany: fail, findUnique: fail },
      }),
    );
  });

  afterAll(async () => {
    await app?.close();
    jest.restoreAllMocks();
  });

  it.each([true, false])(
    'responde 500 sin detalles internos al marcar con completed %s',
    async (completed) => {
      const response = await request(app.getHttpServer())
        .put(`/lessons/${MISSING_ID}/completion`)
        .send({ completed })
        .expect(500);

      expect(response.body).toEqual({
        statusCode: 500,
        message: 'Internal server error',
      });
      expect(JSON.stringify(response.body)).not.toContain(SECRET);
    },
  );
});
