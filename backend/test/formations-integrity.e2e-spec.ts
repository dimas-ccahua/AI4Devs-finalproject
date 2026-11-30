import { Test, TestingModule } from '@nestjs/testing';
import { PrismaModule } from './../src/prisma/prisma.module';
import { PrismaService } from './../src/prisma/prisma.service';

// Comprueba las restricciones de la tabla `formations` con SQL directo, sin
// pasar por la API. Borra filas: solo se ejecuta contra la base de prueba
// (`setup-env.ts`).

// Todos los caracteres que `String.prototype.trim` elimina. Todos están en el
// plano básico, así que basta con recorrerlo.
const TRIMMED_CHARACTERS = Array.from({ length: 0x10000 }, (_, code) =>
  String.fromCharCode(code),
).filter((character) => character.trim() === '');

const codePoint = (character: string) =>
  `U+${character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`;

describe('Integridad de la tabla formations (e2e)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  const insertName = (name: string) =>
    prisma.$executeRaw`INSERT INTO formations (name, type) VALUES (${name}, 'COURSE')`;

  const insertTexts = (
    name: string,
    category: string,
    institution: string,
    url: string,
  ) =>
    prisma.$executeRaw`
      INSERT INTO formations (name, type, category, institution, url)
      VALUES (${name}, 'COURSE', ${category}, ${institution}, ${url})`;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.formation.deleteMany();
  });

  afterAll(async () => {
    await prisma?.formation.deleteMany();
    await moduleRef?.close();
  });

  it('acepta un registro mínimo y deja los opcionales en NULL', async () => {
    await insertName('AI4Devs');

    const rows = await prisma.$queryRaw<Record<string, unknown>[]>`
      SELECT * FROM formations`;

    expect(rows).toEqual([
      {
        id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
        name: 'AI4Devs',
        type: 'COURSE',
        category: null,
        institution: null,
        url: null,
        created_at: expect.any(Date) as Date,
        updated_at: expect.any(Date) as Date,
      },
    ]);
  });

  it('rechaza un registro sin name', async () => {
    await expect(
      prisma.$executeRaw`INSERT INTO formations (type) VALUES ('COURSE')`,
    ).rejects.toThrow(/null value in column "name"/);
  });

  it('rechaza un registro sin type', async () => {
    await expect(
      prisma.$executeRaw`INSERT INTO formations (name) VALUES ('AI4Devs')`,
    ).rejects.toThrow(/null value in column "type"/);
  });

  it('rechaza un type fuera del enum', async () => {
    await expect(
      prisma.$executeRaw`
        INSERT INTO formations (name, type)
        VALUES ('AI4Devs', ${'BOOTCAMP'}::formation_type)`,
    ).rejects.toThrow(/invalid input value for enum formation_type/);
  });

  it('acepta cada texto en su longitud máxima', async () => {
    await expect(
      insertTexts(
        'a'.repeat(200),
        'a'.repeat(100),
        'a'.repeat(150),
        'a'.repeat(2048),
      ),
    ).resolves.toBe(1);
  });

  it.each([
    ['name', 201, 100, 150, 2048],
    ['category', 200, 101, 150, 2048],
    ['institution', 200, 100, 151, 2048],
    ['url', 200, 100, 150, 2049],
  ])(
    'rechaza %s por encima de su longitud máxima',
    async (_field, name, category, institution, url) => {
      await expect(
        insertTexts(
          'a'.repeat(name),
          'a'.repeat(category),
          'a'.repeat(institution),
          'a'.repeat(url),
        ),
      ).rejects.toThrow(/value too long/);
    },
  );

  // `VARCHAR(n)` no rechaza un exceso formado solo por espacios (U+0020): lo
  // trunca sin error. La API recorta antes de escribir (ver `design.md`).
  it('trunca sin error los espacios sobrantes', async () => {
    await expect(
      insertTexts(
        `${'a'.repeat(200)}   `,
        `${'b'.repeat(100)}   `,
        `${'c'.repeat(150)}   `,
        `${'d'.repeat(2048)}   `,
      ),
    ).resolves.toBe(1);

    await expect(prisma.formation.findMany()).resolves.toMatchObject([
      {
        name: 'a'.repeat(200),
        category: 'b'.repeat(100),
        institution: 'c'.repeat(150),
        url: 'd'.repeat(2048),
      },
    ]);
  });

  it.each([
    ['un tabulador sobrante', `${'a'.repeat(200)}${String.fromCharCode(9)}`],
    ['espacios antes del texto', `   ${'a'.repeat(200)}`],
  ])('rechaza %s', async (_case, name) => {
    await expect(insertName(name)).rejects.toThrow(/value too long/);
  });

  describe('CHECK de name', () => {
    const violation = /formations_name_not_blank_check/;

    it('rechaza un name vacío', async () => {
      await expect(insertName('')).rejects.toThrow(violation);
    });

    it('cubre los 25 caracteres que trim elimina', () => {
      expect(TRIMMED_CHARACTERS).toHaveLength(25);
    });

    it.each(TRIMMED_CHARACTERS.map((c) => [codePoint(c), c]))(
      'rechaza un name formado solo por %s',
      async (_label, character) => {
        await expect(insertName(character.repeat(2))).rejects.toThrow(
          violation,
        );
      },
    );

    it('rechaza la combinación de todos ellos', async () => {
      await expect(insertName(TRIMMED_CHARACTERS.join(''))).rejects.toThrow(
        violation,
      );
    });

    it.each(
      [0x0085, 0x180e, 0x200b]
        .map((code) => String.fromCharCode(code))
        .map((c) => [codePoint(c), c]),
    )(
      'acepta un name formado por %s, que trim conserva',
      async (_label, character) => {
        expect(character.trim()).toBe(character);
        await expect(insertName(character)).resolves.toBe(1);
      },
    );

    it('acepta texto rodeado de espacios', async () => {
      await expect(insertName('  AI4Devs  ')).resolves.toBe(1);
    });
  });
});
