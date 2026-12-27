import type { ReferenceMap } from './reference-map';

export interface PromptFormation {
  name: string;
  type: string;
  category: string | null;
}

export interface SuggestionPrompt {
  system: string;
  user: string;
  schema: Record<string, unknown>;
  // Caracteres (puntos de código Unicode) de `user`: lo que se compara con el
  // máximo configurable. No incluye `system` ni `schema`.
  inputChars: number;
}

// Se pide UNA sola idea y breve: en CPU el tiempo lo dominan los tokens que se
// generan (README §2.6). El contrato sigue siendo de 1 a 3 ideas y el
// validador sigue aceptándolas; esto solo limita lo que se le pide al modelo.
const SYSTEM =
  'Eres un mentor de aprendizaje. A partir de las lecciones completadas de ' +
  'una formación, propones UNA sola idea de proyecto de práctica concreto. ' +
  'Sé muy breve. Responde solo con un objeto JSON que cumpla el esquema ' +
  'indicado y escribe en español. La idea tiene: title (como máximo 8 ' +
  'palabras), description (una o dos frases), expectedOutcome (una frase: qué ' +
  'existiría al terminar el proyecto) y lessons (de 1 a 3 referencias, por ' +
  'ejemplo "L1", de las lecciones completadas que la respaldan, sin repetir ' +
  'ninguna y usando solo referencias del listado).';

export const SUGGESTIONS_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      minItems: 1,
      maxItems: 1,
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          expectedOutcome: { type: 'string' },
          lessons: {
            type: 'array',
            minItems: 1,
            maxItems: 3,
            uniqueItems: true,
            items: { type: 'string' },
          },
        },
        required: ['title', 'description', 'expectedOutcome', 'lessons'],
      },
    },
  },
  required: ['suggestions'],
};

// Cuenta puntos de código Unicode, no unidades UTF-16.
export function countChars(text: string): number {
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    // Un par suplente (emoji, etc.) es un solo punto de código.
    if ((text.codePointAt(i) ?? 0) > 0xffff) {
      i++;
    }
    count++;
  }
  return count;
}

// Solo lo acordado (decisión 1A): nombre, tipo y categoría de la formación y,
// de cada lección completada, su título, su descripción (si la tiene) y el
// título de su bloque. Nunca institución, URL, lecciones pendientes, fechas ni
// identificadores reales.
export function buildPrompt(
  formation: PromptFormation,
  references: ReferenceMap,
): SuggestionPrompt {
  const header = [`Formación: ${formation.name}`, `Tipo: ${formation.type}`];
  if (formation.category) {
    header.push(`Categoría: ${formation.category}`);
  }
  const lessons = references.entries().map(([reference, lesson]) => {
    const parts = [`Bloque: ${lesson.blockTitle}`, `Lección: ${lesson.title}`];
    if (lesson.description) {
      parts.push(`Descripción: ${lesson.description}`);
    }
    return `[${reference}] ${parts.join(' | ')}`;
  });
  const user = [...header, '', 'Lecciones completadas:', ...lessons].join('\n');
  return {
    system: SYSTEM,
    user,
    schema: SUGGESTIONS_SCHEMA,
    inputChars: countChars(user),
  };
}
