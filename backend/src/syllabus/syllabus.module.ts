import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { BlocksController } from './blocks.controller';
import { LessonsController } from './lessons.controller';
import { SyllabusService } from './syllabus.service';

@Module({
  imports: [PrismaModule],
  controllers: [BlocksController, LessonsController],
  providers: [SyllabusService],
})
export class SyllabusModule {}
