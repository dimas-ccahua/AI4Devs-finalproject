import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from './../src/prisma/prisma.module';
import { PrismaService } from './../src/prisma/prisma.service';

// Comprueba la columna `lessons.completed_at` con SQL directo, sin pasar por
// la API (spec `progress`, «Conservar el estado de completado de forma
// íntegra»). Borra filas: solo se ejecuta contra la base de prueba
// (`setup-env.ts`).

describe('Integridad de lessons.completed_at (e2e)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  const seed = async (): Promise<{ blockId: string; lessonId: string }> => {
    const formation = await prisma.formation.create({
      data: { name: 'AI4Devs', type: 'COURSE' },
    });
    const blocks = await prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO blocks (formation_id, title, position)
      VALUES (${formation.id}::uuid, 'Módulo 1', 0) RETURNING id`;
    const lessons = await prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO lessons (block_id, title, position)
      VALUES (${blocks[0].id}::uuid, 'Introducción', 0) RETURNING id`;
    return { blockId: blocks[0].id, lessonId: lessons[0].id };
  };

  const completedAt = async (lessonId: string): Promise<Date | null> => {
    const rows = await prisma.$queryRaw<{ completed_at: Date | null }[]>`
      SELECT completed_at FROM lessons WHERE id = ${lessonId}::uuid`;
    return rows[0].completed_at;
  };

  const count = async (): Promise<number> => {
    const rows = await prisma.$queryRaw<
      { n: bigint }[]
    >`SELECT count(*) AS n FROM lessons`;
    return Number(rows[0].n);
  };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  // Borrar las formaciones borra también sus bloques y lecciones (cascada).
  beforeEach(async () => {
    await prisma.formation.deleteMany();
  });

  afterAll(async () => {
    await prisma?.formation.deleteMany();
    await moduleRef?.close();
  });

  it('es una columna de fecha y hora con zona que admite NULL', async () => {
    const columns = await prisma.$queryRaw<
      {
        data_type: string;
        is_nullable: string;
        column_default: string | null;
      }[]
    >`
      SELECT data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_name = 'lessons' AND column_name = 'completed_at'`;

    expect(columns).toEqual([
      {
        data_type: 'timestamp with time zone',
        is_nullable: 'YES',
        column_default: null,
      },
    ]);
  });

  it('deja pendiente (NULL) una lección insertada sin indicar el estado', async () => {
    const { lessonId } = await seed();

    expect(await completedAt(lessonId)).toBeNull();
  });

  it('guarda la fecha al marcar y vuelve a NULL al desmarcar', async () => {
    const { lessonId } = await seed();

    await prisma.$executeRaw`
      UPDATE lessons SET completed_at = now() WHERE id = ${lessonId}::uuid`;
    expect(await completedAt(lessonId)).toBeInstanceOf(Date);

    await prisma.$executeRaw`
      UPDATE lessons SET completed_at = NULL WHERE id = ${lessonId}::uuid`;
    expect(await completedAt(lessonId)).toBeNull();
  });

  it('no guarda el porcentaje de avance en ninguna columna', async () => {
    const columns = await prisma.$queryRaw<
      { table_name: string; column_name: string }[]
    >`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name IN ('formations', 'blocks', 'lessons')
        AND (column_name ~* '(percent|progress|avance)'
          OR column_name ~* '^(total|completed)_lessons$')`;

    expect(columns).toEqual([]);
  });

  it('elimina el estado con la lección y con su bloque', async () => {
    const { lessonId } = await seed();
    await prisma.$executeRaw`
      UPDATE lessons SET completed_at = now() WHERE id = ${lessonId}::uuid`;

    await prisma.$executeRaw`DELETE FROM lessons WHERE id = ${lessonId}::uuid`;
    expect(await count()).toBe(0);

    const second = await seed();
    await prisma.$executeRaw`
      UPDATE lessons SET completed_at = now() WHERE id = ${second.lessonId}::uuid`;
    await prisma.$executeRaw`DELETE FROM blocks WHERE id = ${second.blockId}::uuid`;
    expect(await count()).toBe(0);
  });
});
