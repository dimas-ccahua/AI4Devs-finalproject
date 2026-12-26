import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from './../src/prisma/prisma.module';
import { PrismaService } from './../src/prisma/prisma.service';

// Comprueba las tablas `blocks` y `lessons` con SQL directo, sin pasar por la
// API: restricciones, posiciones, borrado en cascada y la mecánica del
// intercambio de posiciones. Borra filas: solo se ejecuta contra la base de
// prueba (`setup-env.ts`).

// Todos los caracteres que `String.prototype.trim` elimina. Todos están en el
// plano básico, así que basta con recorrerlo.
const TRIMMED_CHARACTERS = Array.from({ length: 0x10000 }, (_, code) =>
  String.fromCharCode(code),
).filter((character) => character.trim() === '');

const codePoint = (character: string) =>
  `U+${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`;

const ZERO_UUID = '00000000-0000-4000-8000-000000000000';

describe('Integridad de las tablas blocks y lessons (e2e)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  const createFormation = async (name = 'AI4Devs'): Promise<string> =>
    (await prisma.formation.create({ data: { name, type: 'COURSE' } })).id;

  const insertBlock = async (
    formationId: string,
    title: string,
    position: number,
  ): Promise<string> => {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO blocks (formation_id, title, position)
      VALUES (${formationId}::uuid, ${title}, ${position})
      RETURNING id`;
    return rows[0].id;
  };

  const insertLesson = async (
    blockId: string,
    title: string,
    position: number,
    description: string | null = null,
  ): Promise<string> => {
    const rows = await prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO lessons (block_id, title, description, position)
      VALUES (${blockId}::uuid, ${title}, ${description}, ${position})
      RETURNING id`;
    return rows[0].id;
  };

  const blockPositions = async (formationId: string) =>
    prisma.$queryRaw<{ title: string; position: number }[]>`
      SELECT title, position FROM blocks
      WHERE formation_id = ${formationId}::uuid ORDER BY position`;

  const count = async (table: 'blocks' | 'lessons'): Promise<number> => {
    const rows =
      table === 'blocks'
        ? await prisma.$queryRaw<
            { n: bigint }[]
          >`SELECT count(*) AS n FROM blocks`
        : await prisma.$queryRaw<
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

  describe('registros y claves foráneas', () => {
    it('acepta un bloque y una lección mínimos, con descripción NULL', async () => {
      const formationId = await createFormation();
      const blockId = await insertBlock(formationId, 'Módulo 1', 0);
      await insertLesson(blockId, 'Introducción', 0);

      const blocks = await prisma.$queryRaw<Record<string, unknown>[]>`
        SELECT * FROM blocks`;
      const lessons = await prisma.$queryRaw<Record<string, unknown>[]>`
        SELECT * FROM lessons`;

      expect(blocks).toEqual([
        {
          id: blockId,
          formation_id: formationId,
          title: 'Módulo 1',
          position: 0,
          created_at: expect.any(Date) as Date,
          updated_at: expect.any(Date) as Date,
        },
      ]);
      expect(lessons).toEqual([
        {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
          block_id: blockId,
          title: 'Introducción',
          description: null,
          position: 0,
          // HU-03: una lección nueva nace pendiente.
          completed_at: null,
          created_at: expect.any(Date) as Date,
          updated_at: expect.any(Date) as Date,
        },
      ]);
    });

    it('rechaza un bloque cuya formación no existe', async () => {
      await expect(insertBlock(ZERO_UUID, 'Módulo 1', 0)).rejects.toThrow(
        /blocks_formation_id_fkey/,
      );
    });

    it('rechaza una lección cuyo bloque no existe', async () => {
      await expect(insertLesson(ZERO_UUID, 'Introducción', 0)).rejects.toThrow(
        /lessons_block_id_fkey/,
      );
    });

    it('rechaza un bloque sin título, sin posición o sin formación', async () => {
      const formationId = await createFormation();

      await expect(
        prisma.$executeRaw`
          INSERT INTO blocks (formation_id, position)
          VALUES (${formationId}::uuid, 0)`,
      ).rejects.toThrow(/null value in column "title"/);
      await expect(
        prisma.$executeRaw`
          INSERT INTO blocks (formation_id, title)
          VALUES (${formationId}::uuid, 'Módulo 1')`,
      ).rejects.toThrow(/null value in column "position"/);
      await expect(
        prisma.$executeRaw`INSERT INTO blocks (title, position) VALUES ('Módulo 1', 0)`,
      ).rejects.toThrow(/null value in column "formation_id"/);
    });

    it('rechaza una lección sin título, sin posición o sin bloque', async () => {
      const blockId = await insertBlock(await createFormation(), 'Módulo 1', 0);

      await expect(
        prisma.$executeRaw`
          INSERT INTO lessons (block_id, position)
          VALUES (${blockId}::uuid, 0)`,
      ).rejects.toThrow(/null value in column "title"/);
      await expect(
        prisma.$executeRaw`
          INSERT INTO lessons (block_id, title)
          VALUES (${blockId}::uuid, 'Introducción')`,
      ).rejects.toThrow(/null value in column "position"/);
      await expect(
        prisma.$executeRaw`INSERT INTO lessons (title, position) VALUES ('Introducción', 0)`,
      ).rejects.toThrow(/null value in column "block_id"/);
    });

    it('guarda una descripción larga y con saltos de línea', async () => {
      const blockId = await insertBlock(await createFormation(), 'Módulo 1', 0);
      const description = `${'línea\n'.repeat(5000)}fin`;
      await insertLesson(blockId, 'Introducción', 0, description);

      const rows = await prisma.$queryRaw<{ description: string }[]>`
        SELECT description FROM lessons`;

      expect(rows[0].description).toBe(description);
    });
  });

  describe('longitud del título', () => {
    it('acepta 200 caracteres y rechaza 201 en bloques y lecciones', async () => {
      const formationId = await createFormation();
      const blockId = await insertBlock(formationId, 'a'.repeat(200), 0);
      await insertLesson(blockId, 'a'.repeat(200), 0);

      await expect(
        insertBlock(formationId, 'a'.repeat(201), 1),
      ).rejects.toThrow(/value too long/);
      await expect(insertLesson(blockId, 'a'.repeat(201), 1)).rejects.toThrow(
        /value too long/,
      );
    });
  });

  describe.each([
    {
      table: 'blocks',
      violation: /blocks_title_not_blank_check/,
      insert: async (title: string) =>
        insertBlock(await createFormation(), title, 0),
    },
    {
      table: 'lessons',
      violation: /lessons_title_not_blank_check/,
      insert: async (title: string) =>
        insertLesson(
          await insertBlock(await createFormation(), 'Módulo 1', 0),
          title,
          0,
        ),
    },
  ])('CHECK del título de $table', ({ violation, insert }) => {
    it('rechaza un título vacío', async () => {
      await expect(insert('')).rejects.toThrow(violation);
    });

    it('cubre los 25 caracteres que trim elimina', () => {
      expect(TRIMMED_CHARACTERS).toHaveLength(25);
    });

    it.each(TRIMMED_CHARACTERS.map((c) => [codePoint(c), c]))(
      'rechaza un título formado solo por %s',
      async (_label, character) => {
        await expect(insert(character.repeat(2))).rejects.toThrow(violation);
      },
    );

    it('rechaza la combinación de todos ellos', async () => {
      await expect(insert(TRIMMED_CHARACTERS.join(''))).rejects.toThrow(
        violation,
      );
    });

    it.each(
      [0x0085, 0x180e, 0x200b]
        .map((code) => String.fromCharCode(code))
        .map((c) => [codePoint(c), c]),
    )(
      'acepta un título formado por %s, que trim conserva',
      async (_label, character) => {
        expect(character.trim()).toBe(character);
        await expect(insert(character)).resolves.toEqual(expect.any(String));
      },
    );

    it('acepta texto rodeado de espacios', async () => {
      await expect(insert('  Módulo 1  ')).resolves.toEqual(expect.any(String));
    });
  });

  describe('posiciones', () => {
    it('acepta 0 y rechaza una posición negativa', async () => {
      const formationId = await createFormation();
      const blockId = await insertBlock(formationId, 'Módulo 1', 0);
      await insertLesson(blockId, 'Introducción', 0);

      await expect(insertBlock(formationId, 'Módulo 2', -1)).rejects.toThrow(
        /blocks_position_check/,
      );
      await expect(insertLesson(blockId, 'Lección 2', -1)).rejects.toThrow(
        /lessons_position_check/,
      );
    });

    it('rechaza dos bloques de la misma formación con la misma posición', async () => {
      const formationId = await createFormation();
      await insertBlock(formationId, 'Módulo 1', 0);

      await expect(insertBlock(formationId, 'Módulo 2', 0)).rejects.toThrow(
        /blocks_formation_id_position_key|unique|duplicate/i,
      );
    });

    it('rechaza dos lecciones del mismo bloque con la misma posición', async () => {
      const blockId = await insertBlock(await createFormation(), 'Módulo 1', 0);
      await insertLesson(blockId, 'Lección 1', 0);

      await expect(insertLesson(blockId, 'Lección 2', 0)).rejects.toThrow(
        /lessons_block_id_position_key|unique|duplicate/i,
      );
    });

    it('admite la misma posición en formaciones y bloques distintos', async () => {
      const first = await insertBlock(await createFormation('A'), 'M1', 0);
      const second = await insertBlock(await createFormation('B'), 'M1', 0);
      await insertLesson(first, 'L1', 0);
      await insertLesson(second, 'L1', 0);

      await expect(count('blocks')).resolves.toBe(2);
      await expect(count('lessons')).resolves.toBe(2);
    });

    it('admite saltos en la numeración y conserva el orden por posición', async () => {
      const formationId = await createFormation();
      await insertBlock(formationId, 'Tercero', 30);
      await insertBlock(formationId, 'Primero', 10);
      await insertBlock(formationId, 'Segundo', 20);

      const rows = await blockPositions(formationId);

      expect(rows.map((row) => row.title)).toEqual([
        'Primero',
        'Segundo',
        'Tercero',
      ]);
    });
  });

  // El intercambio de posiciones de la reordenación (design.md, D4): la
  // unicidad no es diferible, así que dos escrituras seguidas chocan.
  describe('intercambio de posiciones', () => {
    const setPosition = (id: string, position: number) =>
      prisma.$executeRaw`UPDATE blocks SET position = ${position} WHERE id = ${id}::uuid`;

    it('falla si un bloque ocupa la posición del vecino sin pasar por un valor libre', async () => {
      const formationId = await createFormation();
      const first = await insertBlock(formationId, 'A', 0);
      await insertBlock(formationId, 'B', 1);

      await expect(setPosition(first, 1)).rejects.toThrow(
        /blocks_formation_id_position_key|unique|duplicate/i,
      );
      expect((await blockPositions(formationId)).map((r) => r.title)).toEqual([
        'A',
        'B',
      ]);
    });

    it('intercambia dos bloques en una transacción pasando por max + 1', async () => {
      const formationId = await createFormation();
      const a = await insertBlock(formationId, 'A', 0);
      const b = await insertBlock(formationId, 'B', 1);
      await insertBlock(formationId, 'C', 2);

      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`UPDATE blocks SET position = 3 WHERE id = ${a}::uuid`;
        await tx.$executeRaw`UPDATE blocks SET position = 0 WHERE id = ${b}::uuid`;
        await tx.$executeRaw`UPDATE blocks SET position = 1 WHERE id = ${a}::uuid`;
      });

      expect(await blockPositions(formationId)).toEqual([
        { title: 'B', position: 0 },
        { title: 'A', position: 1 },
        { title: 'C', position: 2 },
      ]);
    });

    it('intercambia dos lecciones y no toca las de otros bloques', async () => {
      const formationId = await createFormation();
      const block = await insertBlock(formationId, 'M1', 0);
      const other = await insertBlock(formationId, 'M2', 1);
      const one = await insertLesson(block, 'L1', 0);
      const two = await insertLesson(block, 'L2', 1);
      await insertLesson(other, 'X', 0);

      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`UPDATE lessons SET position = 2 WHERE id = ${one}::uuid`;
        await tx.$executeRaw`UPDATE lessons SET position = 0 WHERE id = ${two}::uuid`;
        await tx.$executeRaw`UPDATE lessons SET position = 1 WHERE id = ${one}::uuid`;
      });

      const rows = await prisma.$queryRaw<
        { title: string; position: number }[]
      >`
        SELECT title, position FROM lessons ORDER BY block_id, position`;
      expect(rows).toEqual(
        expect.arrayContaining([
          { title: 'L2', position: 0 },
          { title: 'L1', position: 1 },
          { title: 'X', position: 0 },
        ]),
      );
      expect(rows).toHaveLength(3);
    });

    it('no deja un estado intermedio si la transacción falla', async () => {
      const formationId = await createFormation();
      const a = await insertBlock(formationId, 'A', 0);
      const b = await insertBlock(formationId, 'B', 1);

      await expect(
        prisma.$transaction(async (tx) => {
          await tx.$executeRaw`UPDATE blocks SET position = 2 WHERE id = ${a}::uuid`;
          await tx.$executeRaw`UPDATE blocks SET position = 0 WHERE id = ${b}::uuid`;
          // Choca con la posición de `b`: toda la transacción se revierte.
          await tx.$executeRaw`UPDATE blocks SET position = 0 WHERE id = ${a}::uuid`;
        }),
      ).rejects.toThrow();

      expect(await blockPositions(formationId)).toEqual([
        { title: 'A', position: 0 },
        { title: 'B', position: 1 },
      ]);
    });
  });

  describe('borrado en cascada', () => {
    it('borrar una formación borra sus bloques y lecciones, y solo los suyos', async () => {
      const gone = await createFormation('Se borra');
      const kept = await createFormation('Se queda');
      const goneBlock = await insertBlock(gone, 'M1', 0);
      const keptBlock = await insertBlock(kept, 'M1', 0);
      await insertLesson(goneBlock, 'L1', 0);
      await insertLesson(goneBlock, 'L2', 1);
      await insertLesson(keptBlock, 'L1', 0);

      await prisma.formation.delete({ where: { id: gone } });

      await expect(count('blocks')).resolves.toBe(1);
      await expect(count('lessons')).resolves.toBe(1);
      const rows = await prisma.$queryRaw<{ block_id: string }[]>`
        SELECT block_id FROM lessons`;
      expect(rows[0].block_id).toBe(keptBlock);
    });

    it('borrar un bloque borra sus lecciones y deja los demás bloques', async () => {
      const formationId = await createFormation();
      const first = await insertBlock(formationId, 'M1', 0);
      const second = await insertBlock(formationId, 'M2', 1);
      await insertLesson(first, 'L1', 0);
      await insertLesson(first, 'L2', 1);
      await insertLesson(second, 'L1', 0);

      await prisma.$executeRaw`DELETE FROM blocks WHERE id = ${first}::uuid`;

      expect(await blockPositions(formationId)).toEqual([
        { title: 'M2', position: 1 },
      ]);
      await expect(count('lessons')).resolves.toBe(1);
    });

    it('borrar una lección no borra su bloque ni las demás lecciones', async () => {
      const blockId = await insertBlock(await createFormation(), 'M1', 0);
      const one = await insertLesson(blockId, 'L1', 0);
      await insertLesson(blockId, 'L2', 1);

      await prisma.$executeRaw`DELETE FROM lessons WHERE id = ${one}::uuid`;

      await expect(count('blocks')).resolves.toBe(1);
      await expect(count('lessons')).resolves.toBe(1);
    });

    it('la cascada de una formación con muchos bloques y lecciones deja las tablas vacías', async () => {
      const formationId = await createFormation();
      for (let block = 0; block < 5; block += 1) {
        const blockId = await insertBlock(formationId, `M${block}`, block);
        for (let lesson = 0; lesson < 4; lesson += 1) {
          await insertLesson(blockId, `L${lesson}`, lesson);
        }
      }
      await expect(count('lessons')).resolves.toBe(20);

      await prisma.formation.deleteMany();

      await expect(count('blocks')).resolves.toBe(0);
      await expect(count('lessons')).resolves.toBe(0);
    });
  });
});
