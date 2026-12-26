import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp } from './formations-app';

// `GET /formations` contra la base de prueba. Borra filas.

const FIELDS = [
  'category',
  'createdAt',
  'id',
  'institution',
  'name',
  'nextLesson',
  'progress',
  'type',
  'updatedAt',
  'url',
];

describe('GET /formations (e2e)', () => {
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

  const list = () =>
    request(app.getHttpServer()).get('/formations').expect(200);

  const insert = (id: number, createdAt: string) =>
    prisma.formation.create({
      data: {
        id: `00000000-0000-4000-8000-00000000000${id}`,
        name: `Formación ${id}`,
        type: 'COURSE',
        createdAt: new Date(createdAt),
      },
    });

  it('responde un array vacío, sin exigir Content-Type', async () => {
    const response = await list();

    expect(response.body).toEqual([]);
  });

  it('ordena por createdAt descendente e id como desempate', async () => {
    await insert(2, '2026-01-02T00:00:00.000Z');
    await insert(4, '2026-01-01T00:00:00.000Z');
    await insert(1, '2026-01-03T00:00:00.000Z');
    await insert(3, '2026-01-02T00:00:00.000Z');

    const body = (await list()).body as Record<string, unknown>[];

    expect(body.map((formation) => formation.name)).toEqual([
      'Formación 1',
      'Formación 3',
      'Formación 2',
      'Formación 4',
    ]);
    for (const formation of body) {
      expect(Object.keys(formation).sort()).toEqual(FIELDS);
    }
  });

  it('muestra primero la creada más recientemente por la API', async () => {
    for (const name of ['primera', 'segunda']) {
      await request(app.getHttpServer())
        .post('/formations')
        .send({ name, type: 'COURSE' })
        .expect(201);
      // Garantiza marcas de tiempo distintas.
      await new Promise((resolve) => setTimeout(resolve, 5));
    }

    expect((await list()).body).toMatchObject([
      { name: 'segunda' },
      { name: 'primera' },
    ]);
  });

  it('conserva los datos al cerrar y recrear la aplicación', async () => {
    const created = await request(app.getHttpServer())
      .post('/formations')
      .send({
        name: 'AI4Devs',
        type: 'SPECIALIZED_PROGRAM',
        category: 'IA',
        institution: 'LIDR',
        url: 'https://example.com/ai4devs',
      })
      .expect(201);

    await app.close();
    app = await createApp();
    prisma = app.get(PrismaService);

    // El listado añade el avance y la próxima lección a los ocho campos.
    expect((await list()).body).toEqual([
      {
        ...(created.body as object),
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        nextLesson: null,
      },
    ]);
  });
});
