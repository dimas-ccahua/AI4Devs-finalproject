import type { Prisma } from '../generated/prisma/client';

// Lo que se lee del temario: la fecha de completado se usa para calcular
// `completed` y el avance, pero la API nunca la expone, como tampoco `position`
// ni las fechas de creación. Las listas salen siempre en el orden del temario.
export const lessonSelect = {
  id: true,
  title: true,
  description: true,
  completedAt: true,
} satisfies Prisma.LessonSelect;

export const blockSelect = {
  id: true,
  title: true,
  lessons: {
    select: lessonSelect,
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.BlockSelect;

export type LessonRow = Prisma.LessonGetPayload<{
  select: typeof lessonSelect;
}>;
export type BlockRow = Prisma.BlockGetPayload<{
  select: typeof blockSelect;
}>;

// Lo que expone la API.
export interface LessonView {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
}
export interface BlockView {
  id: string;
  title: string;
  lessons: LessonView[];
}

export const toLessonView = (lesson: LessonRow): LessonView => ({
  id: lesson.id,
  title: lesson.title,
  description: lesson.description,
  completed: lesson.completedAt !== null,
});

export const toBlockView = (block: BlockRow): BlockView => ({
  id: block.id,
  title: block.title,
  lessons: block.lessons.map(toLessonView),
});
