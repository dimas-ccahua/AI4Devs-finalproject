import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FormationsModule } from './formations/formations.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProgressModule } from './progress/progress.module';
import { SuggestionsModule } from './suggestions/suggestions.module';
import { SyllabusModule } from './syllabus/syllabus.module';

@Module({
  imports: [
    PrismaModule,
    FormationsModule,
    SyllabusModule,
    ProgressModule,
    SuggestionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
