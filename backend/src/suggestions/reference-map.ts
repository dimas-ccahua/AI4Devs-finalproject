// Una lección completada tal como se envía a la IA y se traduce al volver.
export interface CompletedLesson {
  id: string;
  title: string;
  description: string | null;
  blockTitle: string;
}

// Referencias opacas y temporales (`L1`, `L2`…) de las lecciones de UNA
// petición. Viven solo en la memoria de esa petición: no se guardan, no se
// reutilizan y no guardan relación con los identificadores reales.
export class ReferenceMap {
  private readonly lessons = new Map<string, CompletedLesson>();

  constructor(lessons: readonly CompletedLesson[]) {
    lessons.forEach((lesson, index) => {
      this.lessons.set(`L${index + 1}`, lesson);
    });
  }

  // En el orden del temario.
  entries(): [string, CompletedLesson][] {
    return [...this.lessons.entries()];
  }

  resolve(reference: string): CompletedLesson | undefined {
    return this.lessons.get(reference);
  }
}

export const buildReferenceMap = (
  lessons: readonly CompletedLesson[],
): ReferenceMap => new ReferenceMap(lessons);
