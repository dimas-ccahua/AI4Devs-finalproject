import { Injectable } from '@nestjs/common';
import type { Formation } from '../generated/prisma/client';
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
}
