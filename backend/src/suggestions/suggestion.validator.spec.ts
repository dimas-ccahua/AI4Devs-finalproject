import { buildReferenceMap } from './reference-map';
import { validateSuggestions } from './suggestion.validator';

const lessons = ['a', 'b', 'c'].map((id, index) => ({
  id: `id-${id}`,
  title: `Lección ${id}`,
  description: null,
  blockTitle: `Bloque ${index}`,
}));
const references = buildReferenceMap(lessons);

const idea = (overrides: Record<string, unknown> = {}) => ({
  title: 'Una app',
  description: 'Una descripción breve',
  expectedOutcome: 'Una app funcionando',
  lessons: ['L1'],
  ...overrides,
});
const raw = (...ideas: unknown[]) => JSON.stringify({ suggestions: ideas });
const check = (text: string) => validateSuggestions(text, references);

describe('validateSuggestions', () => {
  it.each([1, 2, 3])('acepta %i ideas válidas y traduce las citas', (n) => {
    const result = check(raw(...Array.from({ length: n }, () => idea())));
    expect(result).toEqual({
      ok: true,
      suggestions: Array.from({ length: n }, () => ({
        title: 'Una app',
        description: 'Una descripción breve',
        expectedOutcome: 'Una app funcionando',
        lessons: [{ id: 'id-a', title: 'Lección a', blockTitle: 'Bloque 0' }],
      })),
    });
  });

  it('recorta los textos y no devuelve las referencias temporales', () => {
    const result = check(
      raw(idea({ title: '  Hola  ', lessons: ['L2', 'L3'] })),
    );
    expect(result.ok && result.suggestions[0].title).toBe('Hola');
    expect(JSON.stringify(result)).not.toMatch(/L[0-9]/);
    expect(
      result.ok && result.suggestions[0].lessons.map((lesson) => lesson.id),
    ).toEqual(['id-b', 'id-c']);
  });

  it('una misma lección puede respaldar varias ideas', () => {
    const result = check(
      raw(idea({ lessons: ['L1', 'L2'] }), idea({ lessons: ['L1'] })),
    );
    expect(result.ok).toBe(true);
  });

  it('ignora claves adicionales sin devolverlas', () => {
    const result = check(raw(idea({ extra: 'x' })));
    expect(result.ok).toBe(true);
    expect(JSON.stringify(result)).not.toContain('extra');
  });

  describe('respuestas inválidas (todas se descartan enteras)', () => {
    it.each([
      ['no es JSON', 'esto no es JSON'],
      ['vacía', ''],
      ['null', 'null'],
      ['una lista', '[]'],
      ['sin suggestions', '{}'],
      ['suggestions no es una lista', '{"suggestions":{}}'],
      ['cero ideas', raw()],
      ['cuatro ideas', raw(idea(), idea(), idea(), idea())],
      ['una idea que no es un objeto', raw('texto')],
      ['una idea nula', raw(null)],
    ])('%s', (_name, text) => {
      expect(check(text).ok).toBe(false);
    });

    it.each(['title', 'description', 'expectedOutcome', 'lessons'])(
      'falta %s',
      (field) => {
        const value = idea();
        delete (value as Record<string, unknown>)[field];
        expect(check(raw(value)).ok).toBe(false);
      },
    );

    it.each(['title', 'description', 'expectedOutcome'])(
      '%s vacío, solo espacios o no es texto',
      (field) => {
        for (const bad of ['', '   ', 5, null, []]) {
          expect(check(raw(idea({ [field]: bad }))).ok).toBe(false);
        }
      },
    );

    it('una idea sin citas', () => {
      expect(check(raw(idea({ lessons: [] }))).ok).toBe(false);
      expect(check(raw(idea({ lessons: 'L1' }))).ok).toBe(false);
    });

    it('una cita que no es texto', () => {
      expect(check(raw(idea({ lessons: [1] }))).ok).toBe(false);
      expect(check(raw(idea({ lessons: [null] }))).ok).toBe(false);
    });

    it('una referencia inexistente o de una lección no enviada', () => {
      expect(check(raw(idea({ lessons: ['L9'] }))).ok).toBe(false);
      expect(check(raw(idea({ lessons: ['id-a'] }))).ok).toBe(false);
      expect(check(raw(idea({ lessons: ['l1'] }))).ok).toBe(false);
      expect(check(raw(idea({ lessons: ['__proto__'] }))).ok).toBe(false);
    });

    it('una referencia repetida dentro de la misma idea', () => {
      expect(check(raw(idea({ lessons: ['L1', 'L1'] }))).ok).toBe(false);
      expect(check(raw(idea({ lessons: ['L1', 'L2', 'L1'] }))).ok).toBe(false);
    });

    it('dos ideas válidas y una inválida: no devuelve ni las válidas', () => {
      const result = check(
        raw(idea(), idea({ lessons: ['L9'] }), idea({ lessons: ['L2'] })),
      );
      expect(result.ok).toBe(false);
      expect('suggestions' in result).toBe(false);
    });
  });
});
