import type { Prisma } from '../generated/prisma/client';

// Lo que la API expone del temario: sin `position`, fechas ni claves
// foráneas. Las listas salen siempre en el orden del temario.
export const lessonSelect = {
  id: true,
  title: true,
  description: true,
} satisfies Prisma.LessonSelect;

export const blockSelect = {
  id: true,
  title: true,
  lessons: {
    select: lessonSelect,
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.BlockSelect;

export type LessonView = Prisma.LessonGetPayload<{
  select: typeof lessonSelect;
}>;
export type BlockView = Prisma.BlockGetPayload<{
  select: typeof blockSelect;
}>;
