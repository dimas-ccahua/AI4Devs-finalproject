import {
  summarizeProgress,
  type ProgressBlockRow,
} from './progress.calculator';

const DONE = new Date('2026-12-26T10:00:00Z');

// Un bloque con las lecciones indicadas: `true` = completada.
const block = (
  id: string,
  states: boolean[],
  title = `Bloque ${id}`,
): ProgressBlockRow => ({
  id,
  title,
  lessons: states.map((done, index) => ({
    id: `${id}-${index + 1}`,
    title: `Lección ${id}.${index + 1}`,
    completedAt: done ? DONE : null,
  })),
});

const many = (completed: number, total: number): ProgressBlockRow[] => [
  block(
    'A',
    Array.from({ length: total }, (_, index) => index < completed),
  ),
];

describe('summarizeProgress', () => {
  describe('sin lecciones', () => {
    it.each([
      ['sin bloques', []],
      ['solo bloques vacíos', [block('A', []), block('B', [])]],
    ])('%s: porcentaje nulo y ninguna próxima lección', (_, blocks) => {
      expect(summarizeProgress(blocks)).toEqual({
        progress: { totalLessons: 0, completedLessons: 0, percentage: null },
        nextLesson: null,
      });
    });
  });

  describe('porcentaje', () => {
    it.each([
      [0, 3, 0],
      [1, 3, 33],
      [2, 3, 66],
      [3, 3, 100],
      [4, 10, 40],
      [10, 10, 100],
      [199, 200, 99],
      [1, 200, 0],
      [57, 100, 57],
      [1, 1, 100],
    ])('%i de %i lecciones: %i %%', (completed, total, expected) => {
      expect(summarizeProgress(many(completed, total)).progress).toEqual({
        totalLessons: total,
        completedLessons: completed,
        percentage: expected,
      });
    });

    it('es 0 y no nulo si hay lecciones y ninguna está completada', () => {
      expect(summarizeProgress(many(0, 5)).progress.percentage).toBe(0);
    });

    it('cuenta las lecciones de todos los bloques', () => {
      const result = summarizeProgress([
        block('A', [true, true, false]),
        block('B', []),
        block('C', [true, false, false, false, true, false, false]),
      ]);

      expect(result.progress).toEqual({
        totalLessons: 10,
        completedLessons: 4,
        percentage: 40,
      });
    });

    it('no llega a 100 mientras quede una lección pendiente', () => {
      for (let total = 2; total <= 250; total += 1) {
        const { percentage } = summarizeProgress(
          many(total - 1, total),
        ).progress;
        expect(percentage).toBeLessThan(100);
      }
    });
  });

  describe('próxima lección', () => {
    it('es la primera pendiente aunque haya completadas después', () => {
      const result = summarizeProgress([
        block('A', [true, false, true]),
        block('B', [false]),
      ]);

      expect(result.nextLesson).toEqual({
        id: 'A-2',
        title: 'Lección A.2',
        blockId: 'A',
        blockTitle: 'Bloque A',
      });
    });

    it('incluye el título de su bloque', () => {
      const result = summarizeProgress([
        block('A', [true, true]),
        block('B', [true, false], 'Fundamentos'),
      ]);

      expect(result.nextLesson).toEqual({
        id: 'B-2',
        title: 'Lección B.2',
        blockId: 'B',
        blockTitle: 'Fundamentos',
      });
    });

    it('pasa al bloque siguiente si el primero está completo', () => {
      const result = summarizeProgress([
        block('A', [true, true]),
        block('B', [false, false]),
      ]);

      expect(result.nextLesson?.id).toBe('B-1');
    });

    it('salta un bloque vacío situado antes de una lección pendiente', () => {
      const result = summarizeProgress([block('A', []), block('B', [false])]);

      expect(result.nextLesson?.id).toBe('B-1');
      expect(result.nextLesson?.blockId).toBe('B');
    });

    it('sigue el orden recibido, no el de los identificadores', () => {
      const result = summarizeProgress([
        block('Z', [true]),
        block('Y', [false]),
        block('A', [false]),
      ]);

      expect(result.nextLesson?.id).toBe('Y-1');
    });

    it('es la primera lección si ninguna está completada', () => {
      expect(summarizeProgress(many(0, 3)).nextLesson?.id).toBe('A-1');
    });

    it('es nula si todas están completadas', () => {
      const result = summarizeProgress([
        block('A', [true, true]),
        block('B', [true]),
      ]);

      expect(result.progress.percentage).toBe(100);
      expect(result.nextLesson).toBeNull();
    });
  });

  it('no modifica los datos de entrada', () => {
    const blocks = [block('A', [true, false])];
    const copy = structuredClone(blocks);

    summarizeProgress(blocks);

    expect(blocks).toEqual(copy);
  });
});
