import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 no carga `.env` por sí mismo. Se usa el cargador nativo de Node
// en lugar de `dotenv`. Ejecuta los comandos de Prisma desde `backend/`.
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Sin `env()` para que `prisma generate` funcione sin `.env`.
    url: process.env.DATABASE_URL,
  },
});
