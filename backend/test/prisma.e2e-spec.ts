import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from './../src/prisma/prisma.module';
import { PrismaService } from './../src/prisma/prisma.service';

// Comprueba la conexión real a PostgreSQL a través de PrismaService.
// `setup-env.ts` fija DATABASE_URL = DATABASE_URL_TEST: nunca usa la base de
// desarrollo. Si `db-test` no está disponible, la consulta falla y la prueba
// también. No crea tablas ni modelos: solo ejecuta una consulta constante.

async function createPrismaModule(): Promise<TestingModule> {
  const moduleRef = await Test.createTestingModule({
    imports: [PrismaModule],
  }).compile();
  await moduleRef.init();
  return moduleRef;
}

describe('PrismaService (e2e, base de datos de prueba)', () => {
  it('ejecuta SELECT 1 contra DATABASE_URL_TEST', async () => {
    const moduleRef = await createPrismaModule();
    try {
      const prisma = moduleRef.get(PrismaService);
      const rows = await prisma.$queryRaw<
        { result: number }[]
      >`SELECT 1 AS result`;
      expect(rows).toEqual([{ result: 1 }]);
    } finally {
      // close() ejecuta onModuleDestroy → $disconnect y cierra el pool.
      await moduleRef.close();
    }
  });

  describe('con credenciales incorrectas', () => {
    const originalUrl = process.env.DATABASE_URL;

    beforeEach(() => {
      const url = new URL(process.env.DATABASE_URL_TEST as string);
      url.password = 'contrasena-incorrecta';
      process.env.DATABASE_URL = url.toString();
    });

    afterEach(() => {
      process.env.DATABASE_URL = originalUrl;
    });

    it('rechaza la consulta', async () => {
      const moduleRef = await createPrismaModule();
      try {
        const prisma = moduleRef.get(PrismaService);
        await expect(prisma.$queryRaw`SELECT 1`).rejects.toThrow(
          /authentication failed/i,
        );
      } finally {
        await moduleRef.close();
      }
    });
  });
});
