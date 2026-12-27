import request from 'supertest';
import {
  createSuggestionsApp,
  seed,
  type Seeded,
  type TestApp,
} from './suggestions-helpers';

// `GET /suggestions/limit`: el límite configurado, sin contador de restantes
// (spec `suggestions`). Borra filas: solo contra la base de prueba.

describe('Sugerencias: consulta del límite configurado (e2e)', () => {
  let t: TestApp | undefined;
  let s: Seeded;
  const get = () => request(t!.app.getHttpServer()).get('/suggestions/limit');
  const post = () =>
    request(t!.app.getHttpServer()).post(
      `/formations/${s.formationId}/suggestions`,
    );

  afterEach(async () => {
    await t?.api.prisma.formation.deleteMany();
    await t?.app.close();
    t = undefined;
  });

  it('devuelve el límite acordado por defecto: 10 por hora', async () => {
    t = await createSuggestionsApp();
    const response = await get().expect(200);
    expect(response.body).toEqual({ maxRequests: 10, windowSeconds: 3600 });
  });

  it('refleja la configuración', async () => {
    t = await createSuggestionsApp({
      rateLimitMax: 3,
      rateLimitWindowMs: 90_000,
    });
    expect((await get().expect(200)).body).toEqual({
      maxRequests: 3,
      windowSeconds: 90,
    });
  });

  it('redondea hacia arriba una ventana que no son segundos exactos', async () => {
    t = await createSuggestionsApp({ rateLimitWindowMs: 1500 });
    expect((await get().expect(200)).body).toMatchObject({ windowSeconds: 2 });
  });

  it('no incluye ningún contador de peticiones restantes ni usadas', async () => {
    t = await createSuggestionsApp({ rateLimitMax: 3 });
    await t.api.prisma.formation.deleteMany();
    s = await seed(t.api);
    const before = (await get().expect(200)).body as object;
    await post().expect(200);
    await post().expect(200);
    const after = (await get().expect(200)).body as object;
    expect(after).toEqual(before);
    expect(Object.keys(after).sort()).toEqual(['maxRequests', 'windowSeconds']);
  });

  it('es de solo lectura: no llama a la IA y no consume límite', async () => {
    t = await createSuggestionsApp({ rateLimitMax: 3 });
    await t.api.prisma.formation.deleteMany();
    s = await seed(t.api);
    for (let i = 0; i < 10; i++) {
      await get().expect(200);
    }
    expect(t.fake.calls).toHaveLength(0);
    for (let i = 0; i < 3; i++) {
      await post().expect(200);
    }
    await post().expect(429);
  });

  it('no depende de la formación ni de la base de datos', async () => {
    t = await createSuggestionsApp();
    await t.api.prisma.formation.deleteMany();
    await get().expect(200);
  });

  it('solo admite GET', async () => {
    t = await createSuggestionsApp();
    await request(t.app.getHttpServer()).post('/suggestions/limit').expect(404);
    await request(t.app.getHttpServer()).put('/suggestions/limit').expect(404);
    await request(t.app.getHttpServer())
      .delete('/suggestions/limit')
      .expect(404);
  });
});
