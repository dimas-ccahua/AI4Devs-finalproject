import request from 'supertest';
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

// `POST /formations/:formationId/suggestions` con la IA simulada (spec
// `suggestions`). Borra filas: solo contra la base de prueba.

describe('Sugerencias: contrato (e2e)', () => {
  let t: TestApp;
  let s: Seeded;
  const post = (id = s.formationId) =>
    request(t.app.getHttpServer()).post(`/formations/${id}/suggestions`);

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

  it('responde 200 con las ideas, con la forma del contrato', async () => {
    t.fake.behavior = () =>
      answer([idea(['L1', 'L2'], 'Calculadora'), idea(['L2'], 'Utilidades')]);
    const response = await post().expect(200);
    expect(response.body).toEqual({
      suggestions: [
        {
          title: 'Calculadora',
          description: 'Una descripción breve',
          expectedOutcome: 'Algo funcionando',
          lessons: [
            { id: s.a, title: 'Variables', blockTitle: 'Fundamentos' },
            { id: s.c, title: 'Funciones', blockTitle: 'Fundamentos' },
          ],
        },
        {
          title: 'Utilidades',
          description: 'Una descripción breve',
          expectedOutcome: 'Algo funcionando',
          lessons: [{ id: s.c, title: 'Funciones', blockTitle: 'Fundamentos' }],
        },
      ],
    });
  });

  it.each([1, 2, 3])('admite %i ideas', async (n) => {
    t.fake.behavior = () =>
      answer(Array.from({ length: n }, (_, i) => idea(['L1'], `Idea ${i}`)));
    const response = await post().expect(200);
    expect(
      (response.body as { suggestions: unknown[] }).suggestions,
    ).toHaveLength(n);
  });

  it('una misma lección puede respaldar varias ideas', async () => {
    t.fake.behavior = () => answer([idea(['L1']), idea(['L1']), idea(['L1'])]);
    const response = await post().expect(200);
    const ids = (
      response.body as { suggestions: { lessons: { id: string }[] }[] }
    ).suggestions.map((suggestion) => suggestion.lessons[0].id);
    expect(ids).toEqual([s.a, s.a, s.a]);
  });

  it('las citas son lecciones reales y completadas de esa formación', async () => {
    t.fake.behavior = () => answer([idea(['L1', 'L2'])]);
    const body = (await post().expect(200)).body as {
      suggestions: { lessons: { id: string }[] }[];
    };
    const detail = await t.api.detail(s.formationId);
    const completed = new Set(
      detail.blocks.flatMap((block) =>
        block.lessons.filter((l) => l.completed).map((l) => l.id),
      ),
    );
    for (const { id } of body.suggestions.flatMap((x) => x.lessons)) {
      expect(completed.has(id)).toBe(true);
    }
    expect(JSON.stringify(body)).not.toContain(s.b);
  });

  it('no devuelve las referencias temporales', async () => {
    t.fake.behavior = () => answer([idea(['L1', 'L2'])]);
    const text = JSON.stringify((await post().expect(200)).body);
    expect(text).not.toMatch(/"L\d+"/);
  });

  describe('datos enviados a la IA', () => {
    it('son exactamente los acordados', async () => {
      await post().expect(200);
      expect(t.fake.calls).toHaveLength(1);
      expect(t.fake.calls[0].user).toBe(
        [
          'Formación: Curso de TypeScript',
          'Tipo: COURSE',
          'Categoría: Programación',
          '',
          'Lecciones completadas:',
          '[L1] Bloque: Fundamentos | Lección: Variables | Descripción: Tipos básicos',
          '[L2] Bloque: Fundamentos | Lección: Funciones',
        ].join('\n'),
      );
    });

    it('nunca incluyen lecciones pendientes, institución, URL, fechas ni ids reales', async () => {
      await post().expect(200);
      const sent = JSON.stringify(t.fake.calls[0]);
      for (const forbidden of [
        'Pendiente secreta',
        'Institución Secreta',
        'ejemplo.test',
        'curso-secreto',
        s.formationId,
        s.blockId,
        s.a,
        s.b,
        s.c,
      ]) {
        expect(sent).not.toContain(forbidden);
      }
      expect(sent).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    });

    it('una lección sin descripción y una formación sin categoría no producen null ni vacío', async () => {
      await t.api.prisma.formation.update({
        where: { id: s.formationId },
        data: { category: null },
      });
      await post().expect(200);
      const { user } = t.fake.calls[0];
      expect(user).not.toContain('Categoría');
      expect(user).not.toContain('null');
      expect(user.split('\n').find((l) => l.includes('Funciones'))).toBe(
        '[L2] Bloque: Fundamentos | Lección: Funciones',
      );
    });

    it('al desmarcar una lección deja de enviarse', async () => {
      await complete(t.api, s.a, false);
      await post().expect(200);
      expect(t.fake.calls[0].user).not.toContain('Variables');
      expect(t.fake.calls[0].user).toContain(
        '[L1] Bloque: Fundamentos | Lección: Funciones',
      );
    });

    it('las referencias se reparten de nuevo en cada petición', async () => {
      await post().expect(200);
      await post().expect(200);
      expect(t.fake.calls[1].user).toBe(t.fake.calls[0].user);
    });
  });

  describe('la petición', () => {
    it('se admite sin cuerpo y con {}', async () => {
      await post().expect(200);
      await post().set('Content-Type', 'application/json').send({}).expect(200);
      expect(t.fake.calls).toHaveLength(2);
    });

    it.each([
      ['una clave prevista por nadie', { prompt: 'x' }],
      ['formationId', { formationId: s?.formationId ?? 'x' }],
    ])('rechaza %s con 400, sin llamar a la IA', async (_name, body) => {
      await post().send(body).expect(400);
      expect(t.fake.calls).toHaveLength(0);
    });

    it.each(['__proto__', 'constructor'])(
      'rechaza la clave %s con 400',
      async (key) => {
        await post()
          .set('Content-Type', 'application/json')
          .send(`{"${key}":{}}`)
          .expect(400);
        expect(t.fake.calls).toHaveLength(0);
      },
    );

    it('rechaza un array y un JSON mal formado con 400', async () => {
      await post().send([]).expect(400);
      await post()
        .set('Content-Type', 'application/json')
        .send('{"a":')
        .expect(400);
      expect(t.fake.calls).toHaveLength(0);
    });

    it('rechaza otro Content-Type con cuerpo con 415', async () => {
      await post().set('Content-Type', 'text/plain').send('hola').expect(415);
      expect(t.fake.calls).toHaveLength(0);
    });

    it('rechaza más de 102400 bytes con 413', async () => {
      await post()
        .set('Content-Type', 'application/json')
        .send(JSON.stringify({ a: 'x'.repeat(102401) }))
        .expect(413);
      expect(t.fake.calls).toHaveLength(0);
    });
  });

  describe('la formación', () => {
    it('inexistente: 404 sin llamar a la IA', async () => {
      await post(MISSING_ID).expect(404);
      expect(t.fake.calls).toHaveLength(0);
    });

    it.each(['no-es-un-uuid', '123', 'x'.repeat(40)])(
      'identificador no UUID (%s): 404',
      async (id) => {
        await post(id).expect(404);
        expect(t.fake.calls).toHaveLength(0);
      },
    );
  });
});
