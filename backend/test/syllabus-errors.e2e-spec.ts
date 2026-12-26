import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp, FRONTEND_ORIGIN } from './formations-app';
import { MISSING_ID, syllabusApi } from './syllabus-helpers';

// Formato de los errores del temario, fallos inesperados y CORS de las
// operaciones nuevas.

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
}

// `ErrorResponse`: `statusCode` entero, `message` texto o lista de textos y
// `error` opcional, sin ningún otro campo.
function expectErrorResponse(body: unknown, statusCode: number) {
  const error = body as ErrorBody;
  expect(
    Object.keys(error).every((key) =>
      ['statusCode', 'message', 'error'].includes(key),
    ),
  ).toBe(true);
  expect(error.statusCode).toBe(statusCode);
  const { message } = error;
  expect(
    typeof message === 'string' ||
      (Array.isArray(message) && message.every((m) => typeof m === 'string')),
  ).toBe(true);
  if (error.error !== undefined) {
    expect(typeof error.error).toBe('string');
  }
}

describe('Errores del temario (e2e)', () => {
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

  describe('formato ErrorResponse', () => {
    it('400: con statusCode, message con los motivos y error "Bad Request"', async () => {
      const formationId = await api.formation();

      const response = await api
        .http()
        .post(`/formations/${formationId}/blocks`)
        .send({ title: '' })
        .expect(400);

      expectErrorResponse(response.body, 400);
      const body = response.body as ErrorBody;
      expect(
        Array.isArray(body.message) ? body.message.join() : body.message,
      ).toContain('title');
      expect(body.error).toBe('Bad Request');
    });

    it('400: varios motivos a la vez en una lista', async () => {
      const blockId = await api.addBlock(await api.formation(), 'M1');

      const response = await api
        .http()
        .post(`/blocks/${blockId}/lessons`)
        .send({ title: '', description: 5 })
        .expect(400);

      expectErrorResponse(response.body, 400);
      expect(
        (response.body as { message: string[] }).message.length,
      ).toBeGreaterThan(1);
    });

    it('404: elemento inexistente', async () => {
      const responses = await Promise.all([
        api.http().get(`/formations/${MISSING_ID}`),
        api
          .http()
          .post(`/formations/${MISSING_ID}/blocks`)
          .send({ title: 'a' }),
        api.http().patch(`/blocks/${MISSING_ID}`).send({ title: 'a' }),
        api.http().delete(`/blocks/${MISSING_ID}`),
        api.http().post(`/blocks/${MISSING_ID}/move`).send({ direction: 'UP' }),
        api.http().post(`/blocks/${MISSING_ID}/lessons`).send({ title: 'a' }),
        api.http().patch(`/lessons/${MISSING_ID}`).send({ title: 'a' }),
        api.http().delete(`/lessons/${MISSING_ID}`),
        api
          .http()
          .post(`/lessons/${MISSING_ID}/move`)
          .send({ direction: 'UP' }),
      ]);

      for (const response of responses) {
        expect(response.status).toBe(404);
        expectErrorResponse(response.body, 404);
      }
    });

    it('404: identificador con formato no válido, igual que uno inexistente', async () => {
      const response = await api.http().delete('/lessons/abc').expect(404);

      expectErrorResponse(response.body, 404);
    });

    it('409: mover más allá de un extremo', async () => {
      const formationId = await api.formation();
      const blockId = await api.addBlock(formationId, 'M1');
      const lessonId = await api.addLesson(blockId, 'L1');

      const block = await api
        .http()
        .post(`/blocks/${blockId}/move`)
        .send({ direction: 'UP' })
        .expect(409);
      const lesson = await api
        .http()
        .post(`/lessons/${lessonId}/move`)
        .send({ direction: 'DOWN' })
        .expect(409);

      expectErrorResponse(block.body, 409);
      expectErrorResponse(lesson.body, 409);
      expect((block.body as ErrorBody).error).toBe('Conflict');
    });

    it('415: tipo de contenido no admitido', async () => {
      const blockId = await api.addBlock(await api.formation(), 'M1');

      const response = await api
        .http()
        .post(`/blocks/${blockId}/lessons`)
        .set('Content-Type', 'text/plain')
        .send('x')
        .expect(415);

      expectErrorResponse(response.body, 415);
    });

    it('413: cuerpo demasiado grande', async () => {
      const blockId = await api.addBlock(await api.formation(), 'M1');

      const response = await api
        .http()
        .patch(`/blocks/${blockId}`)
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ title: 'a'.repeat(102_401) }))
        .expect(413);

      expect((response.body as ErrorBody).statusCode).toBe(413);
    });
  });

  describe('CORS de las operaciones del temario', () => {
    const operations = [
      { method: 'POST', path: `/formations/${MISSING_ID}/blocks` },
      { method: 'PATCH', path: `/blocks/${MISSING_ID}` },
      { method: 'DELETE', path: `/blocks/${MISSING_ID}` },
      { method: 'POST', path: `/blocks/${MISSING_ID}/move` },
      { method: 'POST', path: `/blocks/${MISSING_ID}/lessons` },
      { method: 'PATCH', path: `/lessons/${MISSING_ID}` },
      { method: 'DELETE', path: `/lessons/${MISSING_ID}` },
      { method: 'POST', path: `/lessons/${MISSING_ID}/move` },
    ];

    it.each(operations)(
      'autoriza el preflight del origen configurado para $method $path, sin 415',
      async ({ method, path }) => {
        const response = await request(app.getHttpServer())
          .options(path)
          .set('Origin', FRONTEND_ORIGIN)
          .set('Access-Control-Request-Method', method)
          .set('Access-Control-Request-Headers', 'content-type');

        expect(response.status).toBe(204);
        expect(response.headers['access-control-allow-origin']).toBe(
          FRONTEND_ORIGIN,
        );
        expect(response.headers['access-control-allow-methods']).toContain(
          method,
        );
        expect(
          response.headers['access-control-allow-headers']?.toLowerCase(),
        ).toContain('content-type');
      },
    );

    it.each(operations)(
      'no autoriza otro origen para $method $path',
      async ({ method, path }) => {
        const response = await request(app.getHttpServer())
          .options(path)
          .set('Origin', 'https://otro.example')
          .set('Access-Control-Request-Method', method)
          .set('Access-Control-Request-Headers', 'content-type');

        // Con un origen fijo, la cabecera nombra siempre el configurado: el
        // navegador no lo hace coincidir con el de otra página.
        expect(response.headers['access-control-allow-origin']).not.toBe(
          'https://otro.example',
        );
        expect(response.headers['access-control-allow-origin']).not.toBe('*');
      },
    );

    it('las respuestas reales incluyen el origen autorizado y no otro', async () => {
      const formationId = await api.formation();

      const allowed = await api
        .http()
        .post(`/formations/${formationId}/blocks`)
        .set('Origin', FRONTEND_ORIGIN)
        .send({ title: 'M1' })
        .expect(201);
      const other = await api
        .http()
        .post(`/formations/${formationId}/blocks`)
        .set('Origin', 'https://otro.example')
        .send({ title: 'M2' });

      expect(allowed.headers['access-control-allow-origin']).toBe(
        FRONTEND_ORIGIN,
      );
      expect(other.headers['access-control-allow-origin']).not.toBe(
        'https://otro.example',
      );
      expect(other.headers['access-control-allow-origin']).not.toBe('*');
    });

    it('un formulario de otro origen no puede escribir: 415 aun sin preflight', async () => {
      const formationId = await api.formation();

      await api
        .http()
        .post(`/formations/${formationId}/blocks`)
        .set('Origin', 'https://otro.example')
        .type('form')
        .send({ title: 'M1' })
        .expect(415);

      await expect(api.prisma.block.count()).resolves.toBe(0);
    });
  });
});

describe('Fallos inesperados del temario (e2e)', () => {
  let app: INestApplication<App>;
  // Detalle que no debe llegar al cliente.
  const SECRET = 'detalle-interno: password authentication failed';
  const fail = () => Promise.reject(new Error(SECRET));

  beforeAll(async () => {
    // El filtro de Nest registra el error; se silencia en esta prueba.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    app = await createApp((builder) =>
      builder.overrideProvider(PrismaService).useValue({
        $transaction: fail,
        formation: { findUnique: fail, findMany: fail, create: fail },
        block: { update: fail, delete: fail },
        lesson: { update: fail, delete: fail },
      }),
    );
  });

  afterAll(async () => {
    await app?.close();
    jest.restoreAllMocks();
  });

  const id = MISSING_ID;
  const expected = { statusCode: 500, message: 'Internal server error' };

  it.each([
    [
      'GET /formations/:id',
      () => request(app.getHttpServer()).get(`/formations/${id}`),
    ],
    [
      'POST bloque',
      () =>
        request(app.getHttpServer())
          .post(`/formations/${id}/blocks`)
          .send({ title: 'a' }),
    ],
    [
      'PATCH bloque',
      () =>
        request(app.getHttpServer())
          .patch(`/blocks/${id}`)
          .send({ title: 'a' }),
    ],
    [
      'DELETE bloque',
      () => request(app.getHttpServer()).delete(`/blocks/${id}`),
    ],
    [
      'MOVE bloque',
      () =>
        request(app.getHttpServer())
          .post(`/blocks/${id}/move`)
          .send({ direction: 'UP' }),
    ],
    [
      'POST lección',
      () =>
        request(app.getHttpServer())
          .post(`/blocks/${id}/lessons`)
          .send({ title: 'a' }),
    ],
    [
      'PATCH lección',
      () =>
        request(app.getHttpServer())
          .patch(`/lessons/${id}`)
          .send({ title: 'a' }),
    ],
    [
      'DELETE lección',
      () => request(app.getHttpServer()).delete(`/lessons/${id}`),
    ],
    [
      'MOVE lección',
      () =>
        request(app.getHttpServer())
          .post(`/lessons/${id}/move`)
          .send({ direction: 'UP' }),
    ],
  ])('%s responde 500 sin detalles internos', async (_name, send) => {
    const response = await send();

    expect(response.status).toBe(500);
    expect(response.body).toEqual(expected);
    expect(JSON.stringify(response.body)).not.toContain(SECRET);
  });
});
