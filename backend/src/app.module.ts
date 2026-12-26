import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FormationsModule } from './formations/formations.module';
import { PrismaModule } from './prisma/prisma.module';
import { SyllabusModule } from './syllabus/syllabus.module';

@Module({
  imports: [PrismaModule, FormationsModule, SyllabusModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
