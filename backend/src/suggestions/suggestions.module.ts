import { Logger, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AI_PROVIDER } from './ai/ai-provider';
import { OllamaProvider } from './ai/ollama.provider';
import {
  loadSuggestionsConfig,
  SUGGESTIONS_CONFIG,
} from './suggestions.config';
import { SuggestionsController } from './suggestions.controller';
import { SuggestionsService } from './suggestions.service';

@Module({
  imports: [PrismaModule],
  controllers: [SuggestionsController],
  providers: [
    // Se lee al crear la aplicación, no al importar: nada comprueba la IA.
    {
      provide: SUGGESTIONS_CONFIG,
      useFactory: () => {
        const logger = new Logger('SuggestionsConfig');
        return loadSuggestionsConfig(process.env, (message) =>
          logger.warn(message),
        );
      },
    },
    { provide: AI_PROVIDER, useClass: OllamaProvider },
    SuggestionsService,
  ],
})
export class SuggestionsModule {}
