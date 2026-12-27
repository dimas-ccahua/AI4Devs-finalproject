// Configuración de las sugerencias con IA (HU-04). Todo valor ausente o
// inválido usa el valor por defecto, y el backend arranca igual: la IA nunca
// impide el arranque (spec `suggestions`, «No exponer la configuración»).
export interface SuggestionsConfig {
  // Dirección de Ollama, sin barra final.
  baseUrl: string;
  model: string;
  // Espera máxima de la IA, en milisegundos.
  timeoutMs: number;
  // Peticiones de generación por ventana, globales y en memoria.
  rateLimitMax: number;
  rateLimitWindowMs: number;
  // Máximo de caracteres (puntos de código) de lo que se envía a la IA.
  maxInputChars: number;
  // Contexto que se pide a Ollama por petición (`options.num_ctx`).
  numCtx: number;
}

export const SUGGESTIONS_CONFIG = Symbol('SUGGESTIONS_CONFIG');

export const DEFAULT_SUGGESTIONS_CONFIG: SuggestionsConfig = {
  baseUrl: 'http://127.0.0.1:11435',
  model: 'qwen3:1.7b-q4_K_M',
  // 5 min: en CPU se midieron 243 s con una entrada de 11 898 caracteres (README
  // §2.6). Valor inicial acordado el 2026-12-26.
  timeoutMs: 300_000,
  rateLimitMax: 10,
  rateLimitWindowMs: 3_600_000,
  maxInputChars: 12_000,
  // Estimación sin medir (el valor por defecto de Ollama es de 4k tokens).
  numCtx: 8192,
};

// Máximo que admite `setTimeout`.
const MAX_TIMER_MS = 2_147_483_647;

function positiveInt(
  raw: string | undefined,
  fallback: number,
  max = Number.MAX_SAFE_INTEGER,
): number {
  const value = raw?.trim();
  if (value && /^\d+$/.test(value)) {
    const number = Number(value);
    if (number >= 1 && number <= max) {
      return number;
    }
  }
  return fallback;
}

// Direcciones loopback EXPLÍCITAS: 127.0.0.0/8 y `::1`, escritas como literales.
// No se admite `localhost` ni ningún otro nombre (un nombre depende de la
// resolución de DNS o de `hosts`). El analizador de URL ya normaliza las formas
// abreviadas o numéricas (`127.1`, `2130706433`) a `127.x.y.z`.
const LOOPBACK_V4 = /^127(\.\d{1,3}){3}$/;
const isLoopbackHost = (hostname: string): boolean =>
  LOOPBACK_V4.test(hostname) || hostname === '[::1]';

// Los datos de las lecciones solo pueden ir a un Ollama de este mismo equipo:
// cualquier otro destino, sin credenciales en la URL, se rechaza y se usa el de
// por defecto, avisando sin escribir la dirección (podría llevar secretos).
function baseUrl(
  raw: string | undefined,
  fallback: string,
  warn: (message: string) => void,
): string {
  const value = raw?.trim();
  if (!value) {
    return fallback;
  }
  try {
    const url = new URL(value);
    if (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.username === '' &&
      url.password === '' &&
      isLoopbackHost(url.hostname)
    ) {
      return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
    }
  } catch {
    // Dirección inválida: se trata como cualquier otra no admitida.
  }
  warn(
    'AI_BASE_URL ignorada: solo se admiten direcciones loopback explícitas ' +
      '(127.x.x.x o [::1]) sin credenciales; se usa la de por defecto',
  );
  return fallback;
}

export function loadSuggestionsConfig(
  env: NodeJS.ProcessEnv = process.env,
  warn: (message: string) => void = () => {},
): SuggestionsConfig {
  const defaults = DEFAULT_SUGGESTIONS_CONFIG;
  return {
    baseUrl: baseUrl(env.AI_BASE_URL, defaults.baseUrl, warn),
    model: env.AI_MODEL?.trim() || defaults.model,
    timeoutMs: positiveInt(env.AI_TIMEOUT_MS, defaults.timeoutMs, MAX_TIMER_MS),
    rateLimitMax: positiveInt(env.AI_RATE_LIMIT_MAX, defaults.rateLimitMax),
    rateLimitWindowMs: positiveInt(
      env.AI_RATE_LIMIT_WINDOW_MS,
      defaults.rateLimitWindowMs,
      MAX_TIMER_MS,
    ),
    maxInputChars: positiveInt(env.AI_MAX_INPUT_CHARS, defaults.maxInputChars),
    numCtx: positiveInt(env.AI_NUM_CTX, defaults.numCtx),
  };
}
