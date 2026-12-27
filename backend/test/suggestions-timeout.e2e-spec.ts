import { createServer, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { createApp } from './formations-app';
import { syllabusApi } from './syllabus-helpers';
import {
  DEFAULT_SUGGESTIONS_CONFIG,
  SUGGESTIONS_CONFIG,
} from './../src/suggestions/suggestions.config';
import { answer, idea, seed } from './suggestions-helpers';

// Qué pasa cuando se agota la espera de la IA, con el adaptador REAL contra un
// servidor HTTP falso (sin ningún modelo). Comprueba lo que se puede comprobar
// desde el backend: que cierra la conexión, que responde 502, que libera el
// bloqueo y que cuenta para el límite. NO dice nada de si Ollama deja de
// procesar al cerrarse la conexión: eso solo se puede ver con Ollama real.

describe('Sugerencias: la espera de la IA se agota (e2e)', () => {
  let server: Server;
  let port: number;
  // Cada petición que llega: cuándo llegó y si el cliente cerró la conexión.
  let arrivals: { closedByClient: boolean; closedAfterMs?: number }[];
  let respond: (res: ServerResponse) => void;

  beforeAll(async () => {
    server = createServer((req, res) => {
      const arrival = { closedByClient: false } as {
        closedByClient: boolean;
        closedAfterMs?: number;
      };
      const t0 = Date.now();
      arrivals.push(arrival);
      req.on('data', () => {});
      res.on('close', () => {
        if (!res.writableEnded) {
          arrival.closedByClient = true;
          arrival.closedAfterMs = Date.now() - t0;
        }
      });
      req.on('end', () => respond(res));
    });
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    port = (server.address() as AddressInfo).port;
  });
  afterAll(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
  beforeEach(() => {
    arrivals = [];
  });

  const ok = (res: ServerResponse) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: { content: answer([idea(['L1'])]) } }));
  };

  it('cierra la conexión, responde 502, libera el bloqueo y cuenta para el límite', async () => {
    const app = await createApp((builder) =>
      builder.overrideProvider(SUGGESTIONS_CONFIG).useValue({
        ...DEFAULT_SUGGESTIONS_CONFIG,
        baseUrl: `http://127.0.0.1:${port}`,
        timeoutMs: 400,
        rateLimitMax: 2,
      }),
    );
    const api = syllabusApi(app);
    try {
      await api.prisma.formation.deleteMany();
      const s = await seed(api);
      const post = () =>
        request(app.getHttpServer()).post(
          `/formations/${s.formationId}/suggestions`,
        );

      // 1. La IA no responde: se agota la espera.
      respond = () => {
        // No responde nunca.
      };
      const started = Date.now();
      const first = await post().expect(502);
      const elapsed = Date.now() - started;
      expect(first.body).toEqual({
        statusCode: 502,
        error: 'Bad Gateway',
        message: 'Suggestion generation failed',
      });
      expect(elapsed).toBeGreaterThanOrEqual(350);
      expect(elapsed).toBeLessThan(3000);

      // El backend cierra la conexión con la IA (lo que NO prueba que la IA
      // deje de procesar).
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(arrivals).toHaveLength(1);
      expect(arrivals[0].closedByClient).toBe(true);
      expect(arrivals[0].closedAfterMs).toBeLessThan(2000);

      // 2. El bloqueo se liberó (no hay 409) y la siguiente petición llega a
      //    la IA: nada espera a que la IA «termine» lo anterior.
      respond = ok;
      await post().expect(200);
      expect(arrivals).toHaveLength(2);

      // 3. La que agotó la espera cuenta para el límite (2 de 2 consumidas).
      const limited = await post().expect(429);
      expect(limited.body).toMatchObject({ statusCode: 429 });
      expect(arrivals).toHaveLength(2);
    } finally {
      await api.prisma.formation.deleteMany();
      await app.close();
    }
  });
});
