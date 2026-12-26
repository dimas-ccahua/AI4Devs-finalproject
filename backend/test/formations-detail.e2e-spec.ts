import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';
import { createApp } from './formations-app';

// `GET /formations/:formationId` contra la base de prueba. Borra filas.

const FORMATION_FIELDS = [
  'blocks',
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

describe('GET /formations/:formationId (e2e)', () => {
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

  const get = (id: string) =>
    request(app.getHttpServer()).get(`/formations/${id}`);

  const createFormation = () =>
    prisma.formation.create({
      data: {
        name: 'AI4Devs',
        type: 'SPECIALIZED_PROGRAM',
        url: 'https://example.com',
      },
    });

  it('responde 200 con los ocho campos, el avance y blocks vacío si no hay temario', async () => {
    const { id } = await createFormation();

    const response = await get(id).expect(200);

    expect(Object.keys(response.body as object).sort()).toEqual(
      FORMATION_FIELDS,
    );
    expect(response.body).toMatchObject({
      id,
      name: 'AI4Devs',
      type: 'SPECIALIZED_PROGRAM',
      category: null,
      institution: null,
      url: 'https://example.com',
      progress: { totalLessons: 0, completedLessons: 0, percentage: null },
      nextLesson: null,
      blocks: [],
    });
  });

  it('lista bloques y lecciones en el orden vigente, no en el de creación', async () => {
    const { id } = await createFormation();
    // Se crean en un orden y con posiciones que dicen otro, con saltos.
    await prisma.block.create({
      data: {
        formationId: id,
        title: 'Tercero',
        position: 30,
        lessons: { create: [{ title: 'T1', position: 0 }] },
      },
    });
    await prisma.block.create({
      data: {
        formationId: id,
        title: 'Primero',
        position: 5,
        lessons: {
          create: [
            {
              title: 'Segunda',
              position: 20,
              description: 'Detalle\ncon líneas',
            },
            { title: 'Primera', position: 10 },
          ],
        },
      },
    });
    await prisma.block.create({
      data: { formationId: id, title: 'Segundo', position: 6 },
    });

    const response = await get(id).expect(200);

    expect(response.body).toMatchObject({
      blocks: [
        {
          title: 'Primero',
          lessons: [
            { title: 'Primera', description: null },
            { title: 'Segunda', description: 'Detalle\ncon líneas' },
          ],
        },
        { title: 'Segundo', lessons: [] },
        { title: 'Tercero', lessons: [{ title: 'T1', description: null }] },
      ],
    });
  });

  it('expone solo id, title y lessons en cada bloque, e id, title, description y completed en cada lección', async () => {
    const { id } = await createFormation();
    await prisma.block.create({
      data: {
        formationId: id,
        title: 'Módulo 1',
        position: 0,
        lessons: { create: [{ title: 'L1', position: 0 }] },
      },
    });

    const body = (await get(id).expect(200)).body as {
      blocks: { lessons: object[] }[];
    };

    expect(Object.keys(body.blocks[0]).sort()).toEqual([
      'id',
      'lessons',
      'title',
    ]);
    expect(Object.keys(body.blocks[0].lessons[0]).sort()).toEqual([
      'completed',
      'description',
      'id',
      'title',
    ]);
  });

  it('no mezcla el temario de otras formaciones', async () => {
    const mine = await createFormation();
    const other = await prisma.formation.create({
      data: { name: 'Otra', type: 'COURSE' },
    });
    await prisma.block.create({
      data: { formationId: other.id, title: 'Ajeno', position: 0 },
    });

    const response = await get(mine.id).expect(200);

    expect((response.body as { blocks: unknown[] }).blocks).toEqual([]);
  });

  it('responde 404 con ErrorResponse si la formación no existe', async () => {
    const response = await get('00000000-0000-4000-8000-000000000000').expect(
      404,
    );

    expect(response.body).toMatchObject({ statusCode: 404 });
    expect(typeof (response.body as { message: unknown }).message).toBe(
      'string',
    );
  });

  it.each([
    'abc',
    '123',
    'no-es-un-uuid',
    '00000000-0000-4000-8000-00000000000g',
    '%20',
  ])(
    'responde 404, igual que una formación inexistente, a un identificador mal formado (%s)',
    async (id) => {
      const response = await get(id).expect(404);

      expect(response.body).toMatchObject({ statusCode: 404 });
    },
  );

  it('el listado no incluye el temario', async () => {
    const { id } = await createFormation();
    await prisma.block.create({
      data: { formationId: id, title: 'Módulo 1', position: 0 },
    });

    const response = await request(app.getHttpServer())
      .get('/formations')
      .expect(200);

    expect((response.body as object[]).length).toBe(1);
    expect(Object.keys((response.body as object[])[0])).not.toContain('blocks');
  });

  it('no exige Content-Type', async () => {
    const { id } = await createFormation();

    await get(id).expect(200);
  });
});
