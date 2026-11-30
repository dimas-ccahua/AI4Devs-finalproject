import { gzipSync } from 'node:zlib';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { FormationType } from './../src/generated/prisma/enums';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp, FRONTEND_ORIGIN } from './formations-app';

// `POST /formations` contra la base de prueba. Borra filas.

const char = (code: number) => String.fromCodePoint(code);
const valid = { name: 'AI4Devs', type: 'SPECIALIZED_PROGRAM' };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const urlOfLength = (length: number) => {
  const base = 'https://example.com/';
  return base + 'a'.repeat(length - base.length);
};

describe('POST /formations (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.formation.deleteMany();
  });

  afterAll(async () => {
    await prisma?.formation.deleteMany();
    await app?.close();
  });

  const post = (body: object) =>
    request(app.getHttpServer()).post('/formations').send(body);

  const postRaw = (body: string, contentType = 'application/json') =>
    request(app.getHttpServer())
      .post('/formations')
      .set('Content-Type', contentType)
      .send(body);

  async function created(body: object) {
    const response = await post(body).expect(201);
    return response.body as Record<string, unknown>;
  }

  // Formato `ErrorResponse` de README §4 y ningún registro creado.
  async function expectError(pending: request.Test, status: 400 | 415) {
    const response = await pending.expect(status);
    const body = response.body as Record<string, unknown>;

    expect(body.statusCode).toBe(status);
    const messages = ([] as unknown[]).concat(body.message);
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) {
      expect(typeof message).toBe('string');
    }
    for (const key of Object.keys(body)) {
      expect(['statusCode', 'message', 'error']).toContain(key);
    }
    await expect(prisma.formation.count()).resolves.toBe(0);
    return body;
  }

  describe('201', () => {
    it('solo con los campos obligatorios', async () => {
      const body = await created(valid);

      expect(body).toEqual({
        ...valid,
        id: expect.stringMatching(UUID) as string,
        category: null,
        institution: null,
        url: null,
        createdAt: expect.stringMatching(ISO_DATE) as string,
        updatedAt: expect.stringMatching(ISO_DATE) as string,
      });
      await expect(prisma.formation.findMany()).resolves.toMatchObject([
        { id: body.id, category: null, institution: null, url: null },
      ]);
    });

    it('con todos los campos', async () => {
      const all = {
        ...valid,
        category: 'IA',
        institution: 'LIDR',
        url: 'https://example.com/ai4devs',
      };

      await expect(created(all)).resolves.toMatchObject(all);
      await expect(prisma.formation.findMany()).resolves.toMatchObject([all]);
    });

    it.each(Object.values(FormationType))('con type %s', async (type) => {
      await expect(created({ ...valid, type })).resolves.toMatchObject({
        type,
      });
    });

    it('recorta y normaliza', async () => {
      await expect(
        created({
          ...valid,
          name: '  AI4Devs  ',
          category: '  IA  ',
          institution: '   ',
          url: '',
        }),
      ).resolves.toMatchObject({
        name: 'AI4Devs',
        category: 'IA',
        institution: null,
        url: null,
      });
    });

    it('admite null en los opcionales', async () => {
      const nulls = { category: null, institution: null, url: null };

      await expect(created({ ...valid, ...nulls })).resolves.toMatchObject(
        nulls,
      );
    });

    it('en cada longitud máxima tras recortar', async () => {
      const limits = {
        name: 'a'.repeat(200),
        category: 'b'.repeat(100),
        institution: 'c'.repeat(150),
        url: urlOfLength(2048),
      };
      const padded = Object.fromEntries(
        Object.entries(limits).map(([key, value]) => [key, ` ${value} `]),
      );

      await expect(created({ ...valid, ...padded })).resolves.toMatchObject(
        limits,
      );
    });

    it('con 200 emojis en name', async () => {
      const name = char(0x1f600).repeat(200);

      await expect(created({ ...valid, name })).resolves.toMatchObject({
        name,
      });
    });

    it.each([
      'https://example.com/a?b=1#c',
      'http://localhost:8080/curso',
      'HTTPS://Example.com',
      'HtTp://example.com',
    ])('guarda la URL %s sin modificarla', async (url) => {
      await expect(created({ ...valid, url })).resolves.toMatchObject({ url });
      await expect(prisma.formation.findMany()).resolves.toMatchObject([
        { url },
      ]);
    });

    it('conserva una pareja de suplentes escrita con secuencias de escape', async () => {
      const escape = (code: string) => `${String.fromCharCode(0x5c)}u${code}`;
      const body = `{"name":"${escape('d83d')}${escape('de00')}","type":"COURSE"}`;
      const response = await postRaw(body).expect(201);
      const name = String.fromCodePoint(0x1f600);

      expect(response.body).toMatchObject({ name });
      await expect(prisma.formation.findMany()).resolves.toMatchObject([
        { name },
      ]);
    });

    it('con charset=utf-8', async () => {
      await postRaw(
        JSON.stringify(valid),
        'application/json; charset=utf-8',
      ).expect(201);
    });
  });

  describe('400', () => {
    it.each([
      ['name ausente', { name: undefined }],
      ['name null', { name: null }],
      ['name vacío', { name: '' }],
      ['name solo espacios', { name: '   ' }],
      ['name de 201', { name: 'a'.repeat(201) }],
      [
        'name con selectores',
        { name: (char(0x2764) + char(0xfe0f)).repeat(101) },
      ],
      ['type ausente', { type: undefined }],
      ['type null', { type: null }],
      ['type vacío', { type: '' }],
      ['type en minúsculas', { type: 'course' }],
      ['type con espacios', { type: ' COURSE ' }],
      ['type desconocido', { type: 'BOOTCAMP' }],
      ['type no string', { type: 1 }],
      ['category de 101', { category: 'a'.repeat(101) }],
      ['institution de 151', { institution: 'a'.repeat(151) }],
      ['url de 2049', { url: urlOfLength(2049) }],
    ])('%s', async (_case, override) => {
      await expectError(post({ ...valid, ...override }), 400);
    });

    describe.each(['name', 'category', 'institution', 'url'])('%s', (field) => {
      it.each([123, true, {}, ['a']])('con %j', async (value) => {
        await expectError(post({ ...valid, [field]: value }), 400);
      });

      it('con U+0000', async () => {
        const value = `https://example.com/${char(0)}`;

        await expectError(post({ ...valid, [field]: value }), 400);
      });
    });

    it.each([
      'example.com',
      '/ruta',
      '//example.com',
      'ftp://example.com',
      'javascript:alert(1)',
      'http:example.com',
      'https://',
      'https:///ruta',
      'https:////ruta',
      `https://${char(0x5c)}ruta`,
      'https://exa mple.com',
      'https://user:pass@example.com',
      'https://user@example.com',
      'https://:pass@example.com',
    ])('con url %j', async (url) => {
      await expectError(post({ ...valid, url }), 400);
    });

    // En el JSON el suplente viaja como secuencia de escape.
    describe.each(['name', 'category', 'institution', 'url'])('%s', (field) => {
      it.each([0xd800, 0xdc00])('con el suplente suelto %i', async (code) => {
        const value = `https://example.com/${String.fromCharCode(code)}`;

        await expectError(post({ ...valid, [field]: value }), 400);
      });
    });

    it.each([
      'id',
      'createdAt',
      'updatedAt',
      'otro',
      'constructor',
      '__proto__',
      'prototype',
      'toString',
      'valueOf',
      'hasOwnProperty',
    ])('con la clave adicional %s', async (key) => {
      const body = `{"name":"AI4Devs","type":"COURSE","${key}":"x"}`;

      await expectError(postRaw(body), 400);
    });

    it.each([
      ['mal formado', '{"name":'],
      ['un array', '[{"name":"AI4Devs","type":"COURSE"}]'],
      ['un array vacío', '[]'],
      ['null', 'null'],
      ['una cadena', '"AI4Devs"'],
      ['un número', '42'],
      ['vacío', ''],
    ])('con un cuerpo %s', async (_case, body) => {
      const error = await expectError(postRaw(body), 400);

      expect(error.error).toBe('Bad Request');
    });

    it('indica todos los motivos', async () => {
      const error = await expectError(post({}), 400);

      expect(error.error).toBe('Bad Request');
      expect(error.message).toEqual(
        expect.arrayContaining([
          expect.stringContaining('name') as string,
          expect.stringContaining('type') as string,
        ]),
      );
    });
  });

  describe('415', () => {
    it.each([
      ['application/x-www-form-urlencoded', 'name=AI4Devs&type=COURSE'],
      ['text/plain', JSON.stringify(valid)],
      ['application/ld+json', JSON.stringify(valid)],
      ['application/json; charset=latin1', JSON.stringify(valid)],
    ])('con %s', async (contentType, body) => {
      await expectError(postRaw(body, contentType), 415);
    });

    it('sin Content-Type', async () => {
      const pending = request(app.getHttpServer()).post('/formations');
      pending.write(JSON.stringify(valid));

      await expectError(pending, 415);
    });

    it('con un formulario de otro origen', async () => {
      await expectError(
        postRaw(
          'name=AI4Devs&type=COURSE',
          'application/x-www-form-urlencoded',
        ).set('Origin', 'http://evil.example'),
        415,
      );
    });
  });

  // Regresión: transformar un valor muy anidado agotaba la pila (500).
  describe('valores muy anidados', () => {
    // Casi la mayor profundidad que cabe en el límite del cuerpo.
    const arrays = (depth: number) => '['.repeat(depth) + ']'.repeat(depth);
    const objects = (depth: number) =>
      '{"a":'.repeat(depth) + 'null' + '}'.repeat(depth);
    const nested = [
      ['arrays', arrays(50_000)],
      ['objetos', objects(16_000)],
    ];

    describe.each(['name', 'type', 'category', 'institution', 'url'])(
      '%s',
      (field) => {
        it.each(nested)('responde 400 con %s', async (_kind, value) => {
          const others = Object.entries(valid)
            .filter(([key]) => key !== field)
            .map(([key, text]) => `"${key}":"${text}",`)
            .join('');

          await expectError(postRaw(`{${others}"${field}":${value}}`), 400);
        });
      },
    );

    it.each([
      ['un array', arrays(50_000)],
      ['un array de objetos', `[${objects(16_000)}]`],
    ])('responde 400 con un cuerpo que es %s', async (_kind, body) => {
      await expectError(postRaw(body), 400);
    });

    it.each(nested)(
      'responde 400 con %s en una clave adicional',
      async (_kind, value) => {
        const body = `{"name":"AI4Devs","type":"COURSE","otro":${value}}`;

        await expectError(postRaw(body), 400);
      },
    );
  });

  describe('límite del cuerpo', () => {
    const LIMIT = 100 * 1024;
    // JSON de `bytes` bytes exactos, con una categoría demasiado larga.
    const jsonOfSize = (bytes: number) => {
      const body = (category: string) => JSON.stringify({ ...valid, category });
      return body('a'.repeat(bytes - body('').length));
    };

    async function expectTooLarge(pending: request.Test) {
      await pending.expect(413, {
        statusCode: 413,
        message: 'request entity too large',
      });
      await expect(prisma.formation.count()).resolves.toBe(0);
    }

    it('valida un cuerpo de 102400 bytes', async () => {
      const body = jsonOfSize(LIMIT);
      expect(Buffer.byteLength(body)).toBe(LIMIT);

      await expectError(postRaw(body), 400);
    });

    it('responde 413 con un byte más', async () => {
      await expectTooLarge(postRaw(jsonOfSize(LIMIT + 1)));
    });

    it('cuenta bytes, no caracteres', async () => {
      const category = String.fromCharCode(0xe9).repeat(LIMIT / 2);

      await expectTooLarge(post({ ...valid, category }));
    });

    it('responde 413 a un JSON mal formado demasiado grande', async () => {
      await expectTooLarge(postRaw('{' + 'a'.repeat(LIMIT)));
    });

    it('cuenta el tamaño descomprimido', async () => {
      const pending = request(app.getHttpServer())
        .post('/formations')
        .set('Content-Type', 'application/json')
        .set('Content-Encoding', 'gzip');
      pending.write(gzipSync(jsonOfSize(LIMIT + 1)));

      await expectTooLarge(pending);
    });

    it('precede al 415 en un formulario demasiado grande', async () => {
      await expectTooLarge(
        postRaw(
          'name=' + 'a'.repeat(LIMIT),
          'application/x-www-form-urlencoded',
        ),
      );
    });

    it('responde 413 a un formulario con más de 1000 parámetros', async () => {
      await postRaw(
        'a=1&'.repeat(1000) + 'a=1',
        'application/x-www-form-urlencoded',
      ).expect(413);
      await expect(prisma.formation.count()).resolves.toBe(0);
    });

    it('responde 400 a un formulario con más de 32 niveles', async () => {
      await expectError(
        postRaw(
          'a' + '[b]'.repeat(40) + '=1',
          'application/x-www-form-urlencoded',
        ),
        400,
      );
    });

    it('responde 415 a un texto demasiado grande', async () => {
      await expectError(postRaw('a'.repeat(LIMIT + 1), 'text/plain'), 415);
    });
  });

  it('autoriza el preflight del origen configurado', async () => {
    const response = await request(app.getHttpServer())
      .options('/formations')
      .set('Origin', FRONTEND_ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type')
      .expect(204);

    expect(response.headers['access-control-allow-origin']).toBe(
      FRONTEND_ORIGIN,
    );
  });
});
