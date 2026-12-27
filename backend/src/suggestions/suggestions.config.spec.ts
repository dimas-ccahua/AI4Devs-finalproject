import {
  DEFAULT_SUGGESTIONS_CONFIG,
  loadSuggestionsConfig,
} from './suggestions.config';

describe('loadSuggestionsConfig', () => {
  it('usa los valores acordados por defecto', () => {
    expect(loadSuggestionsConfig({})).toEqual({
      baseUrl: 'http://127.0.0.1:11435',
      model: 'qwen3:1.7b-q4_K_M',
      timeoutMs: 300_000,
      rateLimitMax: 10,
      rateLimitWindowMs: 3_600_000,
      maxInputChars: 12_000,
      numCtx: 8192,
    });
  });

  it('lee los valores válidos del entorno', () => {
    expect(
      loadSuggestionsConfig({
        AI_BASE_URL: 'http://127.0.0.1:9999/',
        AI_MODEL: ' otro:1b ',
        AI_TIMEOUT_MS: '1500',
        AI_RATE_LIMIT_MAX: '3',
        AI_RATE_LIMIT_WINDOW_MS: '60000',
        AI_MAX_INPUT_CHARS: '500',
        AI_NUM_CTX: '2048',
      }),
    ).toEqual({
      baseUrl: 'http://127.0.0.1:9999',
      model: 'otro:1b',
      timeoutMs: 1500,
      rateLimitMax: 3,
      rateLimitWindowMs: 60000,
      maxInputChars: 500,
      numCtx: 2048,
    });
  });

  it.each(['', ' ', 'abc', '0', '-5', '1.5', '1e3', '99999999999999999999'])(
    'un valor numérico inválido (%j) usa el de por defecto',
    (value) => {
      const config = loadSuggestionsConfig({
        AI_TIMEOUT_MS: value,
        AI_RATE_LIMIT_MAX: value,
        AI_RATE_LIMIT_WINDOW_MS: value,
        AI_MAX_INPUT_CHARS: value,
        AI_NUM_CTX: value,
      });
      expect(config).toEqual(DEFAULT_SUGGESTIONS_CONFIG);
    },
  );

  it('un tiempo de espera mayor que el máximo del temporizador usa el de por defecto', () => {
    expect(
      loadSuggestionsConfig({ AI_TIMEOUT_MS: '2147483648' }).timeoutMs,
    ).toBe(300_000);
  });

  describe('AI_BASE_URL solo admite loopback explícito', () => {
    const DEFAULT = 'http://127.0.0.1:11435';
    const base = (value: string, warn = () => {}) =>
      loadSuggestionsConfig({ AI_BASE_URL: value }, warn).baseUrl;

    it.each([
      ['http://127.0.0.1:11435', 'http://127.0.0.1:11435'],
      ['http://127.0.0.1:9/', 'http://127.0.0.1:9'],
      ['http://127.5.6.7:1234', 'http://127.5.6.7:1234'],
      ['https://127.0.0.1:8443', 'https://127.0.0.1:8443'],
      ['http://[::1]:11435', 'http://[::1]:11435'],
      ['http://127.0.0.1:11435/ollama/', 'http://127.0.0.1:11435/ollama'],
      // El analizador de URL las normaliza a una dirección loopback explícita.
      ['http://127.1:5', 'http://127.0.0.1:5'],
      ['http://2130706433:5', 'http://127.0.0.1:5'],
    ])('acepta %s', (value, expected) => {
      const warn = jest.fn();
      expect(base(value, warn)).toBe(expected);
      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      ['un nombre de dominio', 'http://ejemplo.com:11434'],
      ['un dominio que empieza como una IP', 'http://127.0.0.1.ejemplo.com'],
      ['localhost (es un nombre, no una dirección)', 'http://localhost:11435'],
      ['0.0.0.0', 'http://0.0.0.0:11435'],
      ['una IP privada', 'http://10.0.0.5:11434'],
      ['otra IP privada', 'http://192.168.1.10:11434'],
      ['una IP pública', 'http://8.8.8.8:11434'],
      ['la IP de metadatos de la nube', 'http://169.254.169.254'],
      ['otra dirección IPv6', 'http://[::2]:11435'],
      ['IPv6 con IPv4 mapeada', 'http://[::ffff:127.0.0.1]:11435'],
      ['la dirección real tras una @', 'http://127.0.0.1@ejemplo.com'],
      ['credenciales en la URL', 'http://usuario:clave@127.0.0.1:11435'],
      ['solo usuario', 'http://usuario@127.0.0.1:11435'],
      ['otro protocolo', 'ftp://127.0.0.1:21'],
      ['file', 'file:///etc/passwd'],
      ['sin esquema', '127.0.0.1:11435'],
      ['texto', 'no es una url'],
    ])(
      'rechaza %s y usa la de por defecto, avisando sin escribirla',
      (_n, value) => {
        const warn = jest.fn();
        expect(base(value, warn)).toBe(DEFAULT);
        expect(warn).toHaveBeenCalledTimes(1);
        const [message] = warn.mock.calls[0] as [string];
        expect(message).not.toContain('usuario');
        expect(message).not.toContain('clave');
        expect(message).not.toContain(value);
      },
    );

    it('sin valor usa la de por defecto sin avisar', () => {
      const warn = jest.fn();
      expect(base('', warn)).toBe(DEFAULT);
      expect(base('  ', warn)).toBe(DEFAULT);
      expect(warn).not.toHaveBeenCalled();
    });
  });
});
