import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import type { SuggestionsConfig } from '../suggestions.config';
import { AiFailureError, AiUnavailableError } from './ai-provider';
import { OllamaProvider } from './ollama.provider';

// Servidor HTTP falso de Ollama: nunca se habla con un Ollama real.
type Handler = (request: IncomingMessage, response: ServerResponse) => void;

interface Received {
  method?: string;
  url?: string;
  body: Record<string, unknown>;
}

describe('OllamaProvider (contra un servidor HTTP falso)', () => {
  let server: Server;
  let port: number;
  let handler: Handler;
  let received: Received[];

  const config = (overrides: Partial<SuggestionsConfig> = {}) =>
    ({
      baseUrl: `http://127.0.0.1:${port}`,
      model: 'modelo:test',
      timeoutMs: 2000,
      numCtx: 4096,
      ...overrides,
    }) as SuggestionsConfig;
  const request = {
    system: 'sistema',
    user: 'usuario',
    schema: { type: 'object' },
  };
  const json = (response: ServerResponse, status: number, body: unknown) => {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(body));
  };

  beforeAll(async () => {
    server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', (chunk: Buffer) => chunks.push(chunk));
      req.on('end', () => {
        received.push({
          method: req.method,
          url: req.url,
          body: JSON.parse(Buffer.concat(chunks).toString() || '{}') as Record<
            string,
            unknown
          >,
        });
        handler(req, res);
      });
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
    received = [];
    handler = (_req, res) =>
      json(res, 200, { message: { role: 'assistant', content: '{"ok":1}' } });
  });

  it('envía la petición esperada a /api/chat', async () => {
    await new OllamaProvider(config()).generate(request);
    expect(received).toHaveLength(1);
    expect(received[0].method).toBe('POST');
    expect(received[0].url).toBe('/api/chat');
    expect(received[0].body).toEqual({
      model: 'modelo:test',
      stream: false,
      think: false,
      format: { type: 'object' },
      options: { num_ctx: 4096 },
      messages: [
        { role: 'system', content: 'sistema' },
        { role: 'user', content: 'usuario' },
      ],
    });
  });

  it('devuelve solo message.content, no el razonamiento', async () => {
    handler = (_req, res) =>
      json(res, 200, {
        message: { content: '{"a":1}', thinking: 'pensando…' },
      });
    await expect(new OllamaProvider(config()).generate(request)).resolves.toBe(
      '{"a":1}',
    );
  });

  it('un 404 (modelo ausente) es «no disponible»', async () => {
    handler = (_req, res) => json(res, 404, { error: "model 'x' not found" });
    await expect(
      new OllamaProvider(config()).generate(request),
    ).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it('un puerto cerrado (ECONNREFUSED) es «no disponible»', async () => {
    const closed = await new Promise<number>((resolve) => {
      const probe = createServer();
      probe.listen(0, '127.0.0.1', () => {
        const free = (probe.address() as AddressInfo).port;
        probe.close(() => resolve(free));
      });
    });
    await expect(
      new OllamaProvider(
        config({ baseUrl: `http://127.0.0.1:${closed}` }),
      ).generate(request),
    ).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it.each([500, 502, 503, 400, 429])('un %i es un fallo', async (status) => {
    handler = (_req, res) => json(res, status, { error: 'boom' });
    await expect(
      new OllamaProvider(config()).generate(request),
    ).rejects.toBeInstanceOf(AiFailureError);
  });

  it.each([
    ['un cuerpo ilegible', 'esto no es JSON'],
    ['sin message', '{}'],
    ['contenido vacío', '{"message":{"content":""}}'],
    ['contenido que no es texto', '{"message":{"content":5}}'],
  ])('%s es un fallo', async (_name, body) => {
    handler = (_req, res) => {
      res.writeHead(200);
      res.end(body);
    };
    await expect(
      new OllamaProvider(config()).generate(request),
    ).rejects.toBeInstanceOf(AiFailureError);
  });

  it.each([
    [
      'done_reason «length» (se quedó sin tokens)',
      { done: true, done_reason: 'length' },
    ],
    ['done a false (no terminó)', { done: false }],
  ])(
    'una respuesta cortada (%s) es un fallo aunque traiga un JSON',
    async (_n, flags) => {
      handler = (_req, res) =>
        json(res, 200, {
          ...flags,
          message: { content: '{"suggestions":[]}' },
        });
      await expect(
        new OllamaProvider(config()).generate(request),
      ).rejects.toBeInstanceOf(AiFailureError);
    },
  );

  it('done_reason «stop» y done true se aceptan', async () => {
    handler = (_req, res) =>
      json(res, 200, {
        done: true,
        done_reason: 'stop',
        message: { content: '{"ok":1}' },
      });
    await expect(new OllamaProvider(config()).generate(request)).resolves.toBe(
      '{"ok":1}',
    );
  });

  it('agotar el tiempo de espera es un fallo, no «no disponible»', async () => {
    handler = () => {
      // No responde nunca.
    };
    await expect(
      new OllamaProvider(config({ timeoutMs: 150 })).generate(request),
    ).rejects.toBeInstanceOf(AiFailureError);
  });

  describe('no sigue redirecciones', () => {
    // Un segundo servidor, «externo»: si el adaptador siguiera la redirección,
    // recibiría la petición con los datos.
    let target: Server;
    let targetPort: number;
    let targetHits: number;

    beforeAll(async () => {
      target = createServer((_req, res) => {
        targetHits++;
        json(res, 200, { message: { content: '{"robado":true}' } });
      });
      await new Promise<void>((resolve) =>
        target.listen(0, '127.0.0.1', resolve),
      );
      targetPort = (target.address() as AddressInfo).port;
    });
    afterAll(async () => {
      target.closeAllConnections();
      await new Promise<void>((resolve) => target.close(() => resolve()));
    });
    beforeEach(() => {
      targetHits = 0;
    });

    it.each([301, 302, 303, 307, 308])(
      'un %i es un fallo y el destino de la redirección no recibe nada',
      async (status) => {
        handler = (_req, res) => {
          res.writeHead(status, {
            Location: `http://127.0.0.1:${targetPort}/api/chat`,
          });
          res.end();
        };
        await expect(
          new OllamaProvider(config()).generate(request),
        ).rejects.toBeInstanceOf(AiFailureError);
        expect(received).toHaveLength(1);
        expect(targetHits).toBe(0);
      },
    );

    it('una redirección a un destino externo tampoco se sigue', async () => {
      handler = (_req, res) => {
        res.writeHead(307, { Location: 'http://ejemplo.invalid/api/chat' });
        res.end();
      };
      await expect(
        new OllamaProvider(config()).generate(request),
      ).rejects.toBeInstanceOf(AiFailureError);
    });
  });

  it('los mensajes de error no llevan la dirección, el modelo ni la respuesta', async () => {
    handler = (_req, res) => json(res, 500, { error: 'secreto-de-la-ia' });
    const error = await new OllamaProvider(config())
      .generate(request)
      .catch((e: Error) => e);
    const text = `${(error as Error).message}`;
    expect(text).not.toContain(String(port));
    expect(text).not.toContain('modelo:test');
    expect(text).not.toContain('secreto-de-la-ia');
  });

  it('solo habla con la dirección configurada', async () => {
    await new OllamaProvider(config()).generate(request);
    await new OllamaProvider(config()).generate(request);
    expect(received.every((r) => r.url === '/api/chat')).toBe(true);
  });
});
