import request from 'supertest';
import {
  AiFailureError,
  AiUnavailableError,
} from './../src/suggestions/ai/ai-provider';
import {
  DEFAULT_SUGGESTIONS_CONFIG,
  SUGGESTIONS_CONFIG,
} from './../src/suggestions/suggestions.config';
import { createApp } from './formations-app';
import { syllabusApi } from './syllabus-helpers';
import {
  answer,
  closedPort,
  createSuggestionsApp,
  idea,
  seed,
  type Seeded,
  type TestApp,
} from './suggestions-helpers';

// Las sugerencias no guardan ni cambian nada (spec `suggestions`) y la IA no
// condiciona el arranque. Borra filas: solo contra la base de prueba.

describe('Sugerencias: sin efectos en los datos (e2e)', () => {
  let t: TestApp;
  let s: Seeded;

  beforeAll(async () => {
    t = await createSuggestionsApp({ rateLimitMax: 1000 });
  });
  beforeEach(async () => {
    await t.api.prisma.formation.deleteMany();
    t.fake.reset();
    s = await seed(t.api);
  });
  afterAll(async () => {
    await t.api.prisma?.formation.deleteMany();
    await t.app?.close();
  });

  const snapshot = async () => ({
    detail: await t.api.detail(s.formationId),
    rows: await t.api.prisma.$queryRaw`
      SELECT id, title, position, completed_at, updated_at FROM lessons
      ORDER BY id`,
    blocks: await t.api.prisma.$queryRaw`
      SELECT id, title, position, updated_at FROM blocks ORDER BY id`,
    formations: await t.api.prisma.$queryRaw`
      SELECT id, name, updated_at FROM formations ORDER BY id`,
  });

  const post = () =>
    request(t.app.getHttpServer()).post(
      `/formations/${s.formationId}/suggestions`,
    );

  const cases: [string, () => Promise<string> | string, number][] = [
    ['con éxito', () => answer([idea(['L1', 'L2']), idea(['L1'])]), 200],
    ['con una respuesta inválida', () => 'nada', 502],
    ['con un fallo', () => Promise.reject(new AiFailureError('x')), 502],
    [
      'con la IA no disponible',
      () => Promise.reject(new AiUnavailableError('x')),
      503,
    ],
  ];

  it.each(cases)(
    'pedir %s no cambia formaciones, temario ni progreso',
    async (_name, behavior, status) => {
      const before = await snapshot();
      t.fake.behavior = behavior;
      await post().expect(status);
      expect(await snapshot()).toEqual(before);
    },
  );

  it('no existe ninguna tabla ni columna de sugerencias', async () => {
    const tables = await t.api.prisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' ORDER BY table_name`;
    expect(tables.map((row) => row.table_name)).toEqual([
      '_prisma_migrations',
      'blocks',
      'formations',
      'lessons',
    ]);
    const columns = await t.api.prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (column_name ILIKE '%suggest%' OR column_name ILIKE '%idea%')`;
    expect(columns).toEqual([]);
  });

  it('la API no guarda las ideas: dos peticiones con respuestas distintas no se mezclan', async () => {
    t.fake.behavior = () => answer([idea(['L1'], 'Primera')]);
    await post().expect(200);
    t.fake.behavior = () => answer([idea(['L2'], 'Segunda')]);
    const second = await post().expect(200);
    expect(JSON.stringify(second.body)).not.toContain('Primera');
    const detail = JSON.stringify(await t.api.detail(s.formationId));
    expect(detail).not.toContain('Primera');
    expect(detail).not.toContain('Segunda');
  });
});

describe('Sugerencias: la IA no condiciona el arranque (e2e)', () => {
  it('el backend arranca y atiende con Ollama apagado, y las sugerencias responden 503', async () => {
    const port = await closedPort();
    // Adaptador real, apuntado a un puerto en el que no escucha nadie.
    const app = await createApp((builder) =>
      builder.overrideProvider(SUGGESTIONS_CONFIG).useValue({
        ...DEFAULT_SUGGESTIONS_CONFIG,
        baseUrl: `http://127.0.0.1:${port}`,
        timeoutMs: 2000,
      }),
    );
    const api = syllabusApi(app);
    try {
      await api.prisma.formation.deleteMany();
      const s = await seed(api);
      await request(app.getHttpServer()).get('/formations').expect(200);
      const response = await request(app.getHttpServer())
        .post(`/formations/${s.formationId}/suggestions`)
        .expect(503);
      expect(JSON.stringify(response.body)).not.toContain(String(port));
      // El resto sigue funcionando.
      await api.addBlock(s.formationId, 'Otro bloque');
      await request(app.getHttpServer())
        .put(`/lessons/${s.b}/completion`)
        .send({ completed: true })
        .expect(200);
    } finally {
      await api.prisma.formation.deleteMany();
      await app.close();
    }
  });
});
