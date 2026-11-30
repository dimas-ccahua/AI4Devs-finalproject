import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FormationsModule } from './formations/formations.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [PrismaModule, FormationsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
