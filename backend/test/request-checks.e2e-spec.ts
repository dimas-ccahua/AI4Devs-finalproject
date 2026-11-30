import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from './../src/configure-app';
import { CreateFormationDto } from './../src/formations/dto/create-formation.dto';
import { CreateFormationRequestGuard } from './../src/formations/guards/create-formation-request.guard';

// Comprueba el *guard*, el `ValidationPipe` global y CORS con las dependencias
// reales, sobre un controlador de prueba sin acceso a datos.
@Controller('formations')
class ProbeController {
  @Post()
  @UseGuards(CreateFormationRequestGuard)
  create(@Body() dto: CreateFormationDto) {
    return dto;
  }

  @Get()
  list() {
    return [];
  }
}

const ORIGIN = 'http://localhost:5173';
const OTHER_ORIGIN = 'http://evil.example';
const VALID_JSON = '{"name":"AI4Devs","type":"COURSE"}';

describe('Comprobaciones de la petición (e2e)', () => {
  const originalOrigin = process.env.FRONTEND_ORIGIN;
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.FRONTEND_ORIGIN = ORIGIN;
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    process.env.FRONTEND_ORIGIN = originalOrigin;
    await app?.close();
  });

  const post = (body: string, contentType = 'application/json') =>
    request(app.getHttpServer())
      .post('/formations')
      .set('Content-Type', contentType)
      .send(body);

  describe('claves adicionales', () => {
    it.each([
      'otro',
      'id',
      'createdAt',
      'updatedAt',
      'constructor',
      '__proto__',
      'prototype',
      'toString',
      'valueOf',
      'hasOwnProperty',
    ])('responde 400 a %s', async (key) => {
      // El JSON se escribe como texto: un literal con `__proto__` no crea la
      // propiedad.
      for (const value of ['"x"', '{}', 'null']) {
        const response = await post(
          `{"name":"AI4Devs","type":"COURSE","${key}":${value}}`,
        ).expect(400);

        expect(response.body).toEqual({
          statusCode: 400,
          message: [`property ${key} should not exist`],
          error: 'Bad Request',
        });
      }
    });
  });

  describe('tipo de contenido', () => {
    it.each([
      ['application/x-www-form-urlencoded', 'name=AI4Devs&type=COURSE'],
      ['text/plain', VALID_JSON],
      ['application/ld+json', VALID_JSON],
      ['application/json; charset=latin1', VALID_JSON],
    ])('responde 415 a %s', async (contentType, body) => {
      const response = await post(body, contentType).expect(415);

      expect(response.body).toMatchObject({ statusCode: 415 });
      expect(typeof (response.body as { message: unknown }).message).toBe(
        'string',
      );
    });

    it('responde 415 sin Content-Type', async () => {
      // Sin `send`, Supertest no añade la cabecera.
      const response = await request(app.getHttpServer())
        .post('/formations')
        .expect(415);

      expect(response.body).toMatchObject({ statusCode: 415 });
    });

    it('responde 415 a un cuerpo sin Content-Type', async () => {
      const pending = request(app.getHttpServer()).post('/formations');
      pending.write(VALID_JSON);

      await pending.expect(415);
      expect(pending.getHeader('content-type')).toBeUndefined();
    });

    it('acepta Application/JSON con charset=utf-8', async () => {
      await post(VALID_JSON, 'Application/JSON; charset=utf-8').expect(201);
    });

    it('no afecta a GET', async () => {
      await request(app.getHttpServer()).get('/formations').expect(200, []);
    });
  });

  describe('CORS', () => {
    const preflight = (origin: string) =>
      request(app.getHttpServer())
        .options('/formations')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');

    it('autoriza el preflight del origen configurado, sin 415', async () => {
      const response = await preflight(ORIGIN).expect(204);

      expect(response.headers['access-control-allow-origin']).toBe(ORIGIN);
      expect(response.headers['access-control-allow-methods']).toContain(
        'POST',
      );
      expect(response.headers['access-control-allow-headers']).toBe(
        'content-type',
      );
    });

    it('no autoriza otro origen', async () => {
      const response = await preflight(OTHER_ORIGIN);

      expect(response.headers['access-control-allow-origin']).not.toBe(
        OTHER_ORIGIN,
      );
      expect(response.headers['access-control-allow-origin']).not.toBe('*');
    });

    it('rechaza con 415 un formulario de otro origen', async () => {
      await post(
        'name=AI4Devs&type=COURSE',
        'application/x-www-form-urlencoded',
      )
        .set('Origin', OTHER_ORIGIN)
        .expect(415);
    });
  });
});

describe('configureApp sin un FRONTEND_ORIGIN válido', () => {
  const originalOrigin = process.env.FRONTEND_ORIGIN;

  afterEach(() => {
    process.env.FRONTEND_ORIGIN = originalOrigin;
  });

  it('impide el arranque', async () => {
    delete process.env.FRONTEND_ORIGIN;
    const moduleRef = await Test.createTestingModule({}).compile();
    const app = moduleRef.createNestApplication();

    expect(() => configureApp(app)).toThrow(/FRONTEND_ORIGIN no está definida/);
    await app.close();
  });

  it.each(['', '   ', '*', ' * '])(
    'impide el arranque con %j',
    async (value) => {
      process.env.FRONTEND_ORIGIN = value;
      const moduleRef = await Test.createTestingModule({}).compile();
      const app = moduleRef.createNestApplication();

      expect(() => configureApp(app)).toThrow(/FRONTEND_ORIGIN debe ser/);
      await app.close();
    },
  );
});
