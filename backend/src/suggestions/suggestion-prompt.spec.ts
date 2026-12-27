import { buildReferenceMap } from './reference-map';
import { buildPrompt, countChars } from './suggestion-prompt';

const lessons = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    title: 'Variables',
    description: 'Tipos básicos',
    blockTitle: 'Fundamentos',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    title: 'Funciones',
    description: null,
    blockTitle: 'Fundamentos',
  },
];

describe('buildPrompt', () => {
  it('envía exactamente lo acordado', () => {
    const prompt = buildPrompt(
      { name: 'Curso de TS', type: 'COURSE', category: 'Programación' },
      buildReferenceMap(lessons),
    );
    expect(prompt.user).toBe(
      [
        'Formación: Curso de TS',
        'Tipo: COURSE',
        'Categoría: Programación',
        '',
        'Lecciones completadas:',
        '[L1] Bloque: Fundamentos | Lección: Variables | Descripción: Tipos básicos',
        '[L2] Bloque: Fundamentos | Lección: Funciones',
      ].join('\n'),
    );
  });

  it('omite la categoría y la descripción ausentes, sin null ni texto vacío', () => {
    const prompt = buildPrompt(
      { name: 'X', type: 'OTHER', category: null },
      buildReferenceMap([lessons[1]]),
    );
    expect(prompt.user).not.toContain('Categoría');
    expect(prompt.user).not.toContain('Descripción');
    expect(prompt.user).not.toContain('null');
  });

  it('no contiene identificadores reales', () => {
    const prompt = buildPrompt(
      { name: 'X', type: 'OTHER', category: null },
      buildReferenceMap(lessons),
    );
    const everything = JSON.stringify(prompt);
    for (const lesson of lessons) {
      expect(everything).not.toContain(lesson.id);
    }
  });

  it('pide una sola idea breve, con de 1 a 3 citas', () => {
    const prompt = buildPrompt(
      { name: 'X', type: 'OTHER', category: null },
      buildReferenceMap(lessons),
    );
    expect(prompt.system).toMatch(/UNA sola idea/);
    expect(prompt.system).toMatch(/breve/i);
    const suggestions = (
      prompt.schema.properties as Record<string, Record<string, unknown>>
    ).suggestions;
    expect(suggestions.minItems).toBe(1);
    expect(suggestions.maxItems).toBe(1);
    const lessonsSchema = (
      suggestions.items as { properties: Record<string, unknown> }
    ).properties.lessons as Record<string, unknown>;
    expect(lessonsSchema.minItems).toBe(1);
    expect(lessonsSchema.maxItems).toBe(3);
  });

  it('el esquema pide los cuatro campos', () => {
    const { schema } = buildPrompt(
      { name: 'X', type: 'OTHER', category: null },
      buildReferenceMap(lessons),
    );
    const suggestions = (
      schema.properties as Record<string, Record<string, unknown>>
    ).suggestions;
    expect((suggestions.items as { required: string[] }).required).toEqual([
      'title',
      'description',
      'expectedOutcome',
      'lessons',
    ]);
  });

  it('mide solo el texto del usuario', () => {
    const prompt = buildPrompt(
      { name: 'X', type: 'OTHER', category: null },
      buildReferenceMap(lessons),
    );
    expect(prompt.inputChars).toBe(countChars(prompt.user));
    expect(prompt.inputChars).toBeLessThan(
      countChars(prompt.user + prompt.system),
    );
  });
});

describe('countChars', () => {
  it('cuenta puntos de código Unicode', () => {
    expect(countChars('')).toBe(0);
    expect(countChars('abc')).toBe(3);
    expect(countChars('áéíóú ñ')).toBe(7);
    // Un emoji son dos unidades UTF-16 pero un solo carácter.
    expect('😀'.length).toBe(2);
    expect(countChars('😀')).toBe(1);
    expect(countChars('a😀b👩‍💻')).toBe(1 + 1 + 1 + 3);
  });

  it('un suplente suelto cuenta como uno', () => {
    expect(countChars('\ud800')).toBe(1);
    expect(countChars('a\ud800b')).toBe(3);
  });
});
