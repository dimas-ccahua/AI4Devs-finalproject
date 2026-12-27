import request from 'supertest';
import {
  AiFailureError,
  AiUnavailableError,
} from './../src/suggestions/ai/ai-provider';
import { MISSING_ID } from './syllabus-helpers';
import {
  answer,
  complete,
  createSuggestionsApp,
  idea,
  seed,
  type Seeded,
  type TestApp,
} from './suggestions-helpers';

// Errores, tope, límite y generación única de las sugerencias, con la IA
// simulada (spec `suggestions`). Borra filas: solo contra la base de prueba.

const LIMIT = 3;

describe('Sugerencias: errores, tope y límite (e2e)', () => {
  let t: TestApp;
  let s: Seeded;
  const post = (id = s.formationId) =>
    request(t.app.getHttpServer()).post(`/formations/${id}/suggestions`);

  // Cada prueba empieza con un límite nuevo: se crea la aplicación de cada una.
  beforeEach(async () => {
    t = await createSuggestionsApp({ rateLimitMax: LIMIT });
    await t.api.prisma.formation.deleteMany();
    s = await seed(t.api);
  });
  afterEach(async () => {
    await t.api.prisma.formation.deleteMany();
    await t.app.close();
  });

  // Gasta todo el límite con peticiones correctas y comprueba que la siguiente
  // sí se rechaza; sirve para probar que algo NO había consumido ninguna.
  const exhaustAndExpectExactly = async (successes: number) => {
    for (let i = 0; i < successes; i++) {
      await post().expect(200);
    }
    await post().expect(429);
  };

  describe('sin lecciones completadas (422)', () => {
    it('una formación sin temario', async () => {
      const empty = await t.api.formation('Vacía');
      const response = await post(empty).expect(422);
      expect(response.body).toMatchObject({
        statusCode: 422,
        reason: 'NO_COMPLETED_LESSONS',
      });
      expect(t.fake.calls).toHaveLength(0);
    });

    it('lecciones pero ninguna completada', async () => {
      await complete(t.api, s.a, false);
      await complete(t.api, s.c, false);
      const response = await post().expect(422);
      expect(response.body).toMatchObject({ reason: 'NO_COMPLETED_LESSONS' });
      expect(t.fake.calls).toHaveLength(0);
    });

    it('no consume límite', async () => {
      const empty = await t.api.formation('Vacía');
      for (let i = 0; i < LIMIT + 2; i++) {
        await post(empty).expect(422);
      }
      await exhaustAndExpectExactly(LIMIT);
    });
  });

  describe('contenido demasiado grande (422)', () => {
    const sentChars = async () => {
      await post().expect(200);
      const [{ user }] = t.fake.calls.splice(0);
      return [...user].length;
    };

    it('en el máximo exacto se atiende y con un carácter más se rechaza, sin llamar', async () => {
      const exact = await sentChars();
      t.config.maxInputChars = exact;
      await post().expect(200);
      expect(t.fake.calls).toHaveLength(1);

      t.fake.calls = [];
      t.config.maxInputChars = exact - 1;
      const response = await post().expect(422);
      expect(response.body).toMatchObject({
        statusCode: 422,
        reason: 'CONTENT_TOO_LARGE',
      });
      expect(String((response.body as { message: string }).message)).toMatch(
        /maximum content/,
      );
      expect(t.fake.calls).toHaveLength(0);
    });

    it('cuenta caracteres Unicode, no unidades UTF-16', async () => {
      await t.api.prisma.lesson.update({
        where: { id: s.a },
        data: { description: '😀'.repeat(50) },
      });
      const chars = await sentChars();
      t.config.maxInputChars = chars;
      await post().expect(200);
      t.config.maxInputChars = chars - 1;
      await post().expect(422);
    });

    it('no recorta: al subir el máximo la IA recibe todas las lecciones, íntegras', async () => {
      const description = 'palabra '.repeat(200).trim();
      await t.api.prisma.lesson.update({
        where: { id: s.a },
        data: { description },
      });
      t.config.maxInputChars = 100;
      await post().expect(422);
      expect(t.fake.calls).toHaveLength(0);
      t.config.maxInputChars = 12_000;
      await post().expect(200);
      expect(t.fake.calls[0].user).toContain(description);
      expect(t.fake.calls[0].user).toContain('Funciones');
    });

    it('no consume límite', async () => {
      t.config.maxInputChars = 10;
      for (let i = 0; i < LIMIT + 2; i++) {
        await post().expect(422);
      }
      t.config.maxInputChars = 12_000;
      await exhaustAndExpectExactly(LIMIT);
    });
  });

  describe('respuestas inválidas (502, se descartan enteras)', () => {
    const cases: [string, string][] = [
      ['no es JSON', 'texto libre'],
      ['sin suggestions', '{}'],
      ['cero ideas', answer([])],
      [
        'cuatro ideas',
        answer([idea(['L1']), idea(['L1']), idea(['L1']), idea(['L1'])]),
      ],
      ['una idea sin citas', answer([idea([])])],
      ['una idea sin campo', answer([{ title: 'x', lessons: ['L1'] }])],
      ['una referencia inexistente', answer([idea(['L9'])])],
      [
        'una referencia repetida en la misma idea',
        answer([idea(['L1', 'L1'])]),
      ],
      [
        'dos ideas válidas y una con referencia inexistente',
        answer([idea(['L1']), idea(['L7']), idea(['L2'])]),
      ],
    ];

    it.each(cases)('%s', async (_name, raw) => {
      t.fake.behavior = () => raw;
      const response = await post().expect(502);
      expect(response.body).toEqual({
        statusCode: 502,
        error: 'Bad Gateway',
        message: 'Suggestion generation failed',
      });
      expect(t.fake.calls).toHaveLength(1);
    });

    it('una respuesta inválida cuenta para el límite', async () => {
      t.fake.behavior = () => 'nada';
      for (let i = 0; i < LIMIT; i++) {
        await post().expect(502);
      }
      await post().expect(429);
      expect(t.fake.calls).toHaveLength(LIMIT);
    });
  });

  describe('fallos de la IA (502)', () => {
    it.each([
      ['un fallo del proveedor', () => new AiFailureError('x')],
      ['un error cualquiera', () => new Error('boom')],
    ])('%s', async (_name, make) => {
      t.fake.behavior = () => Promise.reject(make());
      const response = await post().expect(502);
      expect((response.body as { statusCode: number }).statusCode).toBe(502);
      expect(t.fake.calls).toHaveLength(1);
    });

    it('no reintenta por su cuenta y cuenta para el límite', async () => {
      t.fake.behavior = () => Promise.reject(new AiFailureError('timeout'));
      for (let i = 0; i < LIMIT; i++) {
        await post().expect(502);
      }
      expect(t.fake.calls).toHaveLength(LIMIT);
      await post().expect(429);
    });

    it('los errores no llevan detalles internos', async () => {
      const secret =
        'http://127.0.0.1:11435 qwen3:1.7b-q4_K_M secreto-de-la-ia traza';
      for (const error of [
        new AiFailureError(secret),
        new AiUnavailableError(secret),
        new Error(secret),
      ]) {
        t.fake.behavior = () => Promise.reject(error);
        const response = await request(t.app.getHttpServer())
          .post(`/formations/${s.formationId}/suggestions`)
          .expect((res) => expect([502, 503]).toContain(res.status));
        const text =
          JSON.stringify(response.body) + JSON.stringify(response.headers);
        for (const hidden of [
          '11435',
          'qwen3',
          'secreto-de-la-ia',
          'traza',
          'at ',
        ]) {
          expect(text).not.toContain(hidden);
        }
      }
    });
  });

  describe('IA no disponible (503)', () => {
    it('responde 503 controlado', async () => {
      t.fake.behavior = () => Promise.reject(new AiUnavailableError('down'));
      const response = await post().expect(503);
      expect(response.body).toEqual({
        statusCode: 503,
        error: 'Service Unavailable',
        message: 'Suggestions are not available',
      });
    });

    it('no cuenta para el límite', async () => {
      t.fake.behavior = () => Promise.reject(new AiUnavailableError('down'));
      for (let i = 0; i < LIMIT + 2; i++) {
        await post().expect(503);
      }
      t.fake.reset();
      await exhaustAndExpectExactly(LIMIT);
    });

    it('el resto de la API sigue funcionando', async () => {
      t.fake.behavior = () => Promise.reject(new AiUnavailableError('down'));
      await post().expect(503);
      await t.api.http().get('/formations').expect(200);
      await t.api.http().get(`/formations/${s.formationId}`).expect(200);
      await complete(t.api, s.b);
    });
  });

  describe('límite de peticiones (429)', () => {
    it('al superarlo responde 429 con el tiempo restante y sin llamar a la IA', async () => {
      for (let i = 0; i < LIMIT; i++) {
        await post().expect(200);
      }
      const response = await post().expect(429);
      const body = response.body as {
        statusCode: number;
        message: string;
        retryAfterSeconds: number;
      };
      expect(body.statusCode).toBe(429);
      expect(body.retryAfterSeconds).toBeGreaterThan(0);
      expect(body.retryAfterSeconds).toBeLessThanOrEqual(3600);
      expect(body.message).toMatch(/request limit/i);
      expect(body.message).not.toMatch(/idea|suggestion/i);
      expect(response.headers['retry-after']).toBe(
        String(body.retryAfterSeconds),
      );
      expect(t.fake.calls).toHaveLength(LIMIT);
    });

    it('es global: cuenta las peticiones de todas las formaciones', async () => {
      const other = await t.api.prisma.formation.create({
        data: { name: 'Otra', type: 'COURSE' },
      });
      const block = await t.api.addBlock(other.id, 'B');
      const lesson = await t.api.addLesson(block, 'L');
      await complete(t.api, lesson);
      await post().expect(200);
      await post(other.id).expect(200);
      await post().expect(200);
      await post(other.id).expect(429);
    });

    it('no cuentan los rechazos previos a la llamada', async () => {
      const empty = await t.api.formation('Vacía');
      await post(MISSING_ID).expect(404);
      await post('no-uuid').expect(404);
      await post(empty).expect(422);
      await post().send({ x: 1 }).expect(400);
      await post().set('Content-Type', 'text/plain').send('x').expect(415);
      await post()
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ a: 'x'.repeat(102401) }))
        .expect(413);
      t.config.maxInputChars = 10;
      await post().expect(422);
      t.config.maxInputChars = 12_000;
      expect(t.fake.calls).toHaveLength(0);
      await exhaustAndExpectExactly(LIMIT);
    });

    it('un 429 no consume límite ni llama a la IA', async () => {
      for (let i = 0; i < LIMIT; i++) {
        await post().expect(200);
      }
      for (let i = 0; i < 5; i++) {
        await post().expect(429);
      }
      expect(t.fake.calls).toHaveLength(LIMIT);
    });
  });

  describe('una generación a la vez (409)', () => {
    it('una segunda petición simultánea responde 409, sin llamar a la IA y sin contar', async () => {
      let release!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      t.fake.behavior = async () => {
        await gate;
        return answer([idea(['L1'])]);
      };

      const first = post().then((res) => res);
      try {
        await waitFor(() => t.fake.calls.length === 1);

        const second = await post().expect(409);
        expect(second.body).toMatchObject({
          statusCode: 409,
          reason: 'GENERATION_IN_PROGRESS',
        });
        // También de otra formación (con una lección completada).
        const other = await t.api.prisma.formation.create({
          data: { name: 'Otra', type: 'COURSE' },
        });
        const block = await t.api.addBlock(other.id, 'B');
        await complete(t.api, await t.api.addLesson(block, 'L'));
        await post(other.id).expect(409);
        expect(t.fake.calls).toHaveLength(1);
      } finally {
        release();
      }
      expect((await first).status).toBe(200);

      // Se libera y los 409 no han consumido nada: caben LIMIT - 1 más.
      t.fake.reset();
      await exhaustAndExpectExactly(LIMIT - 1);
    });

    it('se libera también cuando la generación falla', async () => {
      t.fake.behavior = () => Promise.reject(new AiFailureError('x'));
      await post().expect(502);
      t.fake.reset();
      await post().expect(200);
    });

    it('se libera cuando la IA no está disponible', async () => {
      t.fake.behavior = () => Promise.reject(new AiUnavailableError('x'));
      await post().expect(503);
      t.fake.reset();
      await post().expect(200);
    });
  });
});

async function waitFor(condition: () => boolean, ms = 3000): Promise<void> {
  const start = Date.now();
  while (!condition()) {
    if (Date.now() - start > ms) {
      throw new Error('timeout esperando la condición');
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
