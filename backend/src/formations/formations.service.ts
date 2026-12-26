import { Injectable, NotFoundException } from '@nestjs/common';
import type { Formation, Prisma } from '../generated/prisma/client';
import {
  summarizeProgress,
  type ProgressSummary,
} from '../progress/progress.calculator';
import {
  blockSelect,
  toBlockView,
  type BlockView,
} from '../syllabus/syllabus.select';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateFormationDto } from './dto/create-formation.dto';

export type FormationListItem = Formation & ProgressSummary;
export type FormationDetail = FormationListItem & { blocks: BlockView[] };

// Solo lo que hace falta para calcular el avance.
const progressBlockSelect = {
  id: true,
  title: true,
  lessons: {
    select: { id: true, title: true, completedAt: true },
    orderBy: { position: 'asc' },
  },
} satisfies Prisma.BlockSelect;

const orderBy = { position: 'asc' } as const;

@Injectable()
export class FormationsService {
  constructor(private readonly prisma: PrismaService) {}

  // Campo a campo: a Prisma solo llega lo que admite el contrato.
  create(dto: CreateFormationDto): Promise<Formation> {
    return this.prisma.formation.create({
      data: {
        name: dto.name,
        type: dto.type,
        category: dto.category ?? null,
        institution: dto.institution ?? null,
        url: dto.url ?? null,
      },
    });
  }

  // El `id` desempata las formaciones con el mismo `createdAt`. Cada una lleva
  // su avance y su próxima lección, pero no el temario. Lee las lecciones de
  // todas las formaciones (sin paginación en el MVP; ver design.md, riesgos).
  async findAll(): Promise<FormationListItem[]> {
    const formations = await this.prisma.formation.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { blocks: { select: progressBlockSelect, orderBy } },
    });
    return formations.map(({ blocks, ...formation }) => ({
      ...formation,
      ...summarizeProgress(blocks),
    }));
  }

  // La formación con su temario en orden. Un identificador sin formación es
  // un 404; el formato no válido lo rechaza antes el controlador.
  async findOne(id: string): Promise<FormationDetail> {
    const formation = await this.prisma.formation.findUnique({
      where: { id },
      include: { blocks: { select: blockSelect, orderBy } },
    });
    if (!formation) {
      throw new NotFoundException('Formation not found');
    }
    const { blocks, ...fields } = formation;
    return {
      ...fields,
      ...summarizeProgress(blocks),
      blocks: blocks.map(toBlockView),
    };
  }
}
