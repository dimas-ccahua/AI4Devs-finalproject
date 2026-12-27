import type { ReferenceMap } from './reference-map';

export interface SuggestionLessonView {
  id: string;
  title: string;
  blockTitle: string;
}

export interface SuggestionView {
  title: string;
  description: string;
  expectedOutcome: string;
  lessons: SuggestionLessonView[];
}

export type ValidationResult =
  { ok: true; suggestions: SuggestionView[] } | { ok: false; reason: string };

const MAX_IDEAS = 3;

const invalid = (reason: string): ValidationResult => ({ ok: false, reason });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null;

// Decide si la respuesta de la IA vale. Es todo o nada: al primer fallo la
// respuesta entera es inválida y no se devuelve ninguna idea. Una misma lección
// puede respaldar varias ideas; repetirla dentro de una idea no es válido.
export function validateSuggestions(
  raw: string,
  references: ReferenceMap,
): ValidationResult {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return invalid('not JSON');
  }
  if (!isRecord(data) || !Array.isArray(data.suggestions)) {
    return invalid('unexpected structure');
  }
  const ideas: unknown[] = data.suggestions;
  if (ideas.length < 1 || ideas.length > MAX_IDEAS) {
    return invalid('number of ideas out of range');
  }

  const suggestions: SuggestionView[] = [];
  for (const idea of ideas) {
    if (!isRecord(idea)) {
      return invalid('idea is not an object');
    }
    const title = text(idea.title);
    const description = text(idea.description);
    const expectedOutcome = text(idea.expectedOutcome);
    if (title === null || description === null || expectedOutcome === null) {
      return invalid('missing field');
    }
    if (!Array.isArray(idea.lessons) || idea.lessons.length < 1) {
      return invalid('idea without citations');
    }
    const seen = new Set<string>();
    const lessons: SuggestionLessonView[] = [];
    for (const reference of idea.lessons as unknown[]) {
      if (typeof reference !== 'string') {
        return invalid('citation is not a string');
      }
      const lesson = references.resolve(reference);
      if (lesson === undefined) {
        return invalid('unknown reference');
      }
      if (seen.has(reference)) {
        return invalid('repeated reference within an idea');
      }
      seen.add(reference);
      lessons.push({
        id: lesson.id,
        title: lesson.title,
        blockTitle: lesson.blockTitle,
      });
    }
    suggestions.push({ title, description, expectedOutcome, lessons });
  }
  return { ok: true, suggestions };
}
