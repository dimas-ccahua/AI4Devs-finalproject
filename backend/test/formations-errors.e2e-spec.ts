import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp } from './formations-app';

// Simula un fallo del acceso a datos: la respuesta no debe exponer detalles.
const SECRET = 'detalle-interno: password authentication failed';

describe('Errores inesperados (e2e)', () => {
  let app: INestApplication<App>;
  const fail = () => Promise.reject(new Error(SECRET));

  beforeAll(async () => {
    // El filtro de Nest registra el error; se silencia en esta prueba.
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    app = await createApp((builder) =>
      builder
        .overrideProvider(PrismaService)
        .useValue({ formation: { create: fail, findMany: fail } }),
    );
  });

  afterAll(async () => {
    await app?.close();
    jest.restoreAllMocks();
  });

  const expected = { statusCode: 500, message: 'Internal server error' };

  it('POST responde 500 sin detalles internos', async () => {
    await request(app.getHttpServer())
      .post('/formations')
      .send({ name: 'AI4Devs', type: 'COURSE' })
      .expect(500, expected);
  });

  it('GET responde 500 sin detalles internos', async () => {
    await request(app.getHttpServer()).get('/formations').expect(500, expected);
  });
});
