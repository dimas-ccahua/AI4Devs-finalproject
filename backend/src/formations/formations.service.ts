import { Injectable, NotFoundException } from '@nestjs/common';
import type { Formation } from '../generated/prisma/client';
import { blockSelect, type BlockView } from '../syllabus/syllabus.select';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateFormationDto } from './dto/create-formation.dto';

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

  // El `id` desempata las formaciones con el mismo `createdAt`.
  findAll(): Promise<Formation[]> {
    return this.prisma.formation.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
  }

  // La formación con su temario en orden. Un identificador sin formación es
  // un 404; el formato no válido lo rechaza antes el controlador.
  async findOne(id: string): Promise<Formation & { blocks: BlockView[] }> {
    const formation = await this.prisma.formation.findUnique({
      where: { id },
      include: {
        blocks: { select: blockSelect, orderBy: { position: 'asc' } },
      },
    });
    if (!formation) {
      throw new NotFoundException('Formation not found');
    }
    return formation;
  }
}
