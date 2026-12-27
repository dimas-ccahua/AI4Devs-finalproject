import request from 'supertest';
import {
  answer,
  complete,
  createSuggestionsApp,
  idea,
  seed,
  type Seeded,
  type TestApp,
} from './suggestions-helpers';

// Antes de devolver las ideas se comprueba que las lecciones citadas siguen
// existiendo, completadas y con el contenido que se envió (spec `suggestions`).
// Se simula un cambio DURANTE la generación. Borra filas: solo en la base de
// prueba.

describe('Sugerencias: las lecciones citadas no cambiaron durante la generación (e2e)', () => {
  let t: TestApp;
  let s: Seeded;
  const post = () =>
    request(t.app.getHttpServer()).post(
      `/formations/${s.formationId}/suggestions`,
    );

  // La IA simulada ejecuta `change` mientras «genera» y responde con una idea
  // que cita L1 (Variables, `s.a`) y L2 (Funciones, `s.c`).
  const generatingWhile = (change: () => Promise<unknown>) => {
    t.fake.behavior = async () => {
      await change();
      return answer([idea(['L1', 'L2'])]);
    };
  };

  beforeEach(async () => {
    t = await createSuggestionsApp({ rateLimitMax: 3 });
    await t.api.prisma.formation.deleteMany();
    s = await seed(t.api);
  });
  afterEach(async () => {
    await t.api.prisma.formation.deleteMany();
    await t.app.close();
  });

  const discarded = async () => {
    const response = await post().expect(409);
    expect(response.body).toMatchObject({
      statusCode: 409,
      reason: 'CONTENT_CHANGED',
    });
    expect(JSON.stringify(response.body)).not.toContain('Una idea');
    expect(
      (response.body as { suggestions?: unknown }).suggestions,
    ).toBeUndefined();
    return response;
  };

  it('sin cambios devuelve las ideas', async () => {
    generatingWhile(async () => {});
    await post().expect(200);
  });

  it('una lección citada que se desmarca durante la generación: se descarta', async () => {
    generatingWhile(() => complete(t.api, s.a, false));
    await discarded();
  });

  it('una lección citada que se elimina: se descarta', async () => {
    generatingWhile(() => t.api.http().delete(`/lessons/${s.c}`).expect(204));
    await discarded();
  });

  it('el bloque de una lección citada se elimina con ella: se descarta', async () => {
    generatingWhile(() =>
      t.api.http().delete(`/blocks/${s.blockId}`).expect(204),
    );
    await discarded();
  });

  it('se edita el título de una lección citada: se descarta', async () => {
    generatingWhile(() =>
      t.api
        .http()
        .patch(`/lessons/${s.a}`)
        .send({ title: 'Variables y tipos' })
        .expect(200),
    );
    await discarded();
  });

  it('se edita la descripción de una lección citada: se descarta', async () => {
    generatingWhile(() =>
      t.api
        .http()
        .patch(`/lessons/${s.a}`)
        .send({ title: 'Variables', description: 'Otra descripción' })
        .expect(200),
    );
    await discarded();
  });

  it('se quita la descripción de una lección citada: se descarta', async () => {
    generatingWhile(() =>
      t.api
        .http()
        .patch(`/lessons/${s.a}`)
        .send({ title: 'Variables', description: null })
        .expect(200),
    );
    await discarded();
  });

  it('se renombra el bloque de una lección citada: se descarta', async () => {
    generatingWhile(() =>
      t.api
        .http()
        .patch(`/blocks/${s.blockId}`)
        .send({ title: 'Otro bloque' })
        .expect(200),
    );
    await discarded();
  });

  it('un cambio en una lección NO citada no descarta nada', async () => {
    t.fake.behavior = async () => {
      await t.api
        .http()
        .patch(`/lessons/${s.b}`)
        .send({ title: 'Pendiente renombrada' })
        .expect(200);
      await complete(t.api, s.b);
      return answer([idea(['L1'])]);
    };
    await post().expect(200);
  });

  it('desmarcar y volver a marcar con el mismo contenido no cambia lo que se envió', async () => {
    generatingWhile(async () => {
      await complete(t.api, s.a, false);
      await complete(t.api, s.a, true);
    });
    await post().expect(200);
  });

  it('una respuesta descartada cuenta para el límite y libera el bloqueo', async () => {
    generatingWhile(() => complete(t.api, s.a, false));
    await discarded();
    await complete(t.api, s.a, true);
    t.fake.reset();
    // 1 consumida por la descartada: caben dos más y la siguiente es un 429.
    await post().expect(200);
    await post().expect(200);
    await post().expect(429);
  });

  it('no se escribe nada en los datos', async () => {
    generatingWhile(() =>
      t.api
        .http()
        .patch(`/lessons/${s.a}`)
        .send({ title: 'Cambiada' })
        .expect(200),
    );
    const before = JSON.stringify(await t.api.detail(s.formationId));
    await discarded();
    // Solo cambió lo que cambió la propia simulación (el título); descartar la
    // respuesta no escribió nada más.
    expect(JSON.stringify(await t.api.detail(s.formationId))).toBe(
      before.replace('"title":"Variables"', '"title":"Cambiada"'),
    );
  });
});
