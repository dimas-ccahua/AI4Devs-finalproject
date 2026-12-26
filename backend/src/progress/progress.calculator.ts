// Cálculo del avance y de la próxima lección (spec `progress`, design D3).
// Función pura: no depende de Nest ni de Prisma. El detalle y el listado la
// usan, así que muestran siempre los mismos valores.

export interface ProgressLessonRow {
  id: string;
  title: string;
  completedAt: Date | null;
}

// Bloques y lecciones ya en el orden del temario.
export interface ProgressBlockRow {
  id: string;
  title: string;
  lessons: ProgressLessonRow[];
}

export interface ProgressView {
  totalLessons: number;
  completedLessons: number;
  // Entero de 0 a 100 redondeado hacia abajo; `null` si no hay lecciones.
  percentage: number | null;
}

export interface NextLessonView {
  id: string;
  title: string;
  blockId: string;
  blockTitle: string;
}

export interface ProgressSummary {
  progress: ProgressView;
  nextLesson: NextLessonView | null;
}

export function summarizeProgress(
  blocks: readonly ProgressBlockRow[],
): ProgressSummary {
  let totalLessons = 0;
  let completedLessons = 0;
  let nextLesson: NextLessonView | null = null;

  for (const block of blocks) {
    for (const lesson of block.lessons) {
      totalLessons += 1;
      if (lesson.completedAt !== null) {
        completedLessons += 1;
      } else if (nextLesson === null) {
        nextLesson = {
          id: lesson.id,
          title: lesson.title,
          blockId: block.id,
          blockTitle: block.title,
        };
      }
    }
  }

  return {
    progress: {
      totalLessons,
      completedLessons,
      // Aritmética entera: el cociente exacto de dos enteros no se desvía.
      percentage:
        totalLessons === 0
          ? null
          : Math.floor((completedLessons * 100) / totalLessons),
    },
    nextLesson,
  };
}
