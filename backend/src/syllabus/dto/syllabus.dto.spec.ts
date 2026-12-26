import { ArgumentMetadata, BadRequestException, Type } from '@nestjs/common';
import { createValidationPipe } from '../../validation-pipe';
import { CreateBlockDto, UpdateBlockDto } from './block.dto';
import { CreateLessonDto, UpdateLessonDto } from './lesson.dto';
import { MoveDto } from './move.dto';

// Los DTO se prueban a través del mismo `ValidationPipe` que usa la aplicación.
const pipe = createValidationPipe();

const transform = <T>(metatype: Type<T>, body: unknown) =>
  pipe.transform(body, {
    type: 'body',
    metatype,
  } as ArgumentMetadata) as Promise<T>;

async function messagesOf<T>(
  metatype: Type<T>,
  body: unknown,
): Promise<string[]> {
  const error: unknown = await transform(metatype, body).then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(BadRequestException);
  const { message } = (error as BadRequestException).getResponse() as {
    message: string[];
  };
  return message;
}

const char = (code: number) => String.fromCodePoint(code);

// Mismas reglas de título para bloques y lecciones, al crear y al editar.
describe.each([
  ['CreateBlockDto', CreateBlockDto as Type<{ title: string }>, {}],
  ['UpdateBlockDto', UpdateBlockDto as Type<{ title: string }>, {}],
  ['CreateLessonDto', CreateLessonDto as Type<{ title: string }>, {}],
  ['UpdateLessonDto', UpdateLessonDto as Type<{ title: string }>, {}],
])('título de %s', (_name, Dto, extra) => {
  const accept = (title: unknown) => transform(Dto, { ...extra, title });
  const reject = async (title: unknown) => {
    const messages = await messagesOf(Dto, { ...extra, title });
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) {
      expect(message).toContain('title');
    }
  };

  it('se recorta', async () => {
    await expect(accept('  Módulo 1  ')).resolves.toMatchObject({
      title: 'Módulo 1',
    });
  });

  it.each(['', '   ', '\t\n', char(0xa0), char(0xfeff)])(
    'rechaza vacío o solo espacios (%j)',
    (title) => reject(title),
  );

  it('rechaza un título ausente', async () => {
    await expect(messagesOf(Dto, { ...extra })).resolves.toEqual(
      expect.arrayContaining([expect.stringContaining('title')]),
    );
  });

  it.each([null, 1, 0, true, false, ['a'], { a: 1 }])(
    'rechaza %j sin convertirlo a texto',
    (title) => reject(title),
  );

  it('admite 200 caracteres y rechaza 201', async () => {
    await expect(accept('a'.repeat(200))).resolves.toBeDefined();
    await reject('a'.repeat(201));
  });

  it('mide la longitud en caracteres Unicode, no en unidades de almacenamiento', async () => {
    await expect(accept(char(0x1f600).repeat(200))).resolves.toBeDefined();
    await reject(char(0x1f600).repeat(201));
    // Un selector de variación cuenta como un carácter.
    await expect(accept(`a${char(0xfe0f)}`.repeat(100))).resolves.toBeDefined();
    await reject(`a${char(0xfe0f)}`.repeat(101));
  });

  it('se recorta antes de medir la longitud', async () => {
    await expect(accept(`  ${'a'.repeat(200)}  `)).resolves.toBeDefined();
  });

  it('rechaza el carácter nulo', async () => {
    await reject(`Mó${char(0)}dulo`);
  });

  it.each([0xd800, 0xdbff, 0xdc00, 0xdfff])(
    'rechaza el suplente suelto U+%s',
    async (code) => {
      await reject(`a${String.fromCharCode(code)}b`);
    },
  );

  it('admite tildes, emojis y otros alfabetos', async () => {
    await expect(accept('Módulo 1 — 日本語 😀 العربية')).resolves.toMatchObject(
      {
        title: 'Módulo 1 — 日本語 😀 العربية',
      },
    );
  });

  it('rechaza campos no previstos', async () => {
    await expect(
      messagesOf(Dto, { ...extra, title: 'a', position: 3 }),
    ).resolves.toContain('property position should not exist');
  });
});

describe.each([
  ['CreateLessonDto', CreateLessonDto],
  ['UpdateLessonDto', UpdateLessonDto],
])('descripción de %s', (_name, Dto) => {
  const accept = (description: unknown) =>
    transform(Dto, { title: 'Introducción', description });

  it('se recorta', async () => {
    await expect(accept('  Detalle  ')).resolves.toMatchObject({
      description: 'Detalle',
    });
  });

  it.each([null, '', '   ', '\n\t'])('pasa %j a null', async (value) => {
    await expect(accept(value)).resolves.toMatchObject({ description: null });
  });

  it('omitida queda sin definir, para distinguirla de null', async () => {
    const dto = await transform(Dto, { title: 'Introducción' });

    expect(dto.description).toBeUndefined();
  });

  it('conserva los saltos de línea intermedios', async () => {
    await expect(accept('línea 1\n\nlínea 2')).resolves.toMatchObject({
      description: 'línea 1\n\nlínea 2',
    });
  });

  it('no tiene máximo propio', async () => {
    await expect(accept('a'.repeat(50_000))).resolves.toBeDefined();
  });

  it.each([1, 0, true, ['a'], { a: 1 }])('rechaza %j', async (value) => {
    const messages = await messagesOf(Dto, {
      title: 'Introducción',
      description: value,
    });
    expect(messages.length).toBeGreaterThan(0);
    for (const message of messages) {
      expect(message).toContain('description');
    }
  });

  it('rechaza el carácter nulo y los suplentes sueltos', async () => {
    for (const value of [`a${char(0)}b`, `a${char(0xd800)}b`]) {
      const messages = await messagesOf(Dto, {
        title: 'Introducción',
        description: value,
      });
      expect(messages.length).toBeGreaterThan(0);
    }
  });

  it('admite Unicode válido', async () => {
    await expect(accept('Subtítulo 😀 日本語')).resolves.toBeDefined();
  });
});

describe('MoveDto', () => {
  it.each(['UP', 'DOWN'])('admite %s', async (direction) => {
    await expect(transform(MoveDto, { direction })).resolves.toMatchObject({
      direction,
    });
  });

  it.each([undefined, null, '', 'up', 'LEFT', 1, true, ['UP']])(
    'rechaza %j',
    async (direction) => {
      const messages = await messagesOf(MoveDto, { direction });
      expect(messages.length).toBeGreaterThan(0);
    },
  );

  it('rechaza campos no previstos', async () => {
    await expect(
      messagesOf(MoveDto, { direction: 'UP', position: 1 }),
    ).resolves.toContain('property position should not exist');
  });
});
