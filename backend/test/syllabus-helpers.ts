import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from './../src/prisma/prisma.service';

// Ayudantes de las pruebas e2e del temario. Las operaciones se hacen siempre
// por HTTP; solo se siembra la formación y se consultan posiciones con Prisma.

export interface LessonBody {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
}
export interface BlockBody {
  id: string;
  title: string;
  lessons: LessonBody[];
}
export interface DetailBody {
  id: string;
  name: string;
  blocks: BlockBody[];
}

export const MISSING_ID = '00000000-0000-4000-8000-000000000000';

export function syllabusApi(app: INestApplication<App>) {
  const http = () => request(app.getHttpServer());
  const prisma = app.get(PrismaService);
  const detail = async (formationId: string): Promise<DetailBody> =>
    (await http().get(`/formations/${formationId}`).expect(200))
      .body as DetailBody;

  return {
    http,
    prisma,
    formation: async (name = 'AI4Devs'): Promise<string> =>
      (await prisma.formation.create({ data: { name, type: 'COURSE' } })).id,
    detail,
    titles: async (formationId: string): Promise<string[]> =>
      (await detail(formationId)).blocks.map((block) => block.title),
    lessonTitles: async (
      formationId: string,
      blockId: string,
    ): Promise<string[]> =>
      (await detail(formationId)).blocks
        .find((block) => block.id === blockId)!
        .lessons.map((lesson) => lesson.title),
    addBlock: async (formationId: string, title: string): Promise<string> => {
      const response = await http()
        .post(`/formations/${formationId}/blocks`)
        .send({ title })
        .expect(201);
      return (response.body as BlockBody).id;
    },
    addLesson: async (
      blockId: string,
      title: string,
      description?: string,
    ): Promise<string> => {
      const response = await http()
        .post(`/blocks/${blockId}/lessons`)
        .send(description === undefined ? { title } : { title, description })
        .expect(201);
      return (response.body as LessonBody).id;
    },
    // Posiciones reales de la base: no se exponen en la API.
    blockPositions: async (formationId: string): Promise<number[]> =>
      (
        await prisma.block.findMany({
          where: { formationId },
          orderBy: { position: 'asc' },
          select: { position: true },
        })
      ).map((block) => block.position),
    lessonPositions: async (blockId: string): Promise<number[]> =>
      (
        await prisma.lesson.findMany({
          where: { blockId },
          orderBy: { position: 'asc' },
          select: { position: true },
        })
      ).map((lesson) => lesson.position),
  };
}
