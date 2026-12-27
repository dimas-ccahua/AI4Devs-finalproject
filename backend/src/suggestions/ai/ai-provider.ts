// Puerto del proveedor de IA. El resto del módulo no sabe que existe Ollama.
export interface AiRequest {
  system: string;
  user: string;
  schema: Record<string, unknown>;
}

export interface AiProvider {
  // Devuelve el texto (JSON) que genera el modelo.
  generate(request: AiRequest): Promise<string>;
}

export const AI_PROVIDER = Symbol('AI_PROVIDER');

// La IA no está accesible o falta el modelo: no cuenta para el límite.
export class AiUnavailableError extends Error {}

// La generación falló, agotó el tiempo o no devolvió nada utilizable.
export class AiFailureError extends Error {}
