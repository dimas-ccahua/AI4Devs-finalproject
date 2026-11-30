import { ArgumentMetadata, BadRequestException } from '@nestjs/common';
import { createValidationPipe } from '../../validation-pipe';
import { FormationType } from '../../generated/prisma/enums';
import { CreateFormationDto } from './create-formation.dto';

// El DTO se prueba a través del mismo `ValidationPipe` que usa la aplicación.
const pipe = createValidationPipe();
const metadata: ArgumentMetadata = {
  type: 'body',
  metatype: CreateFormationDto,
};

const valid = { name: 'AI4Devs', type: 'SPECIALIZED_PROGRAM' };
const optionalFields = ['category', 'institution', 'url'] as const;
const textFields = ['name', ...optionalFields] as const;

const char = (code: number) => String.fromCodePoint(code);
const BACKSLASH = char(0x5c);

const transform = (body: unknown) =>
  pipe.transform(body, metadata) as Promise<CreateFormationDto>;

async function accept(overrides: Record<string, unknown>) {
  return transform({ ...valid, ...overrides });
}

async function reject(body: unknown): Promise<string[]> {
  const error: unknown = await transform(body).then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(BadRequestException);
  const response = (error as BadRequestException).getResponse();
  return (response as { message: string[] }).message;
}

async function rejectField(field: string, value: unknown) {
  const messages = await reject({ ...valid, [field]: value });
  expect(messages.length).toBeGreaterThan(0);
  for (const message of messages) {
    expect(message).toContain(field);
  }
}

const urlOfLength = (length: number) => {
  const base = 'https://example.com/';
  return base + 'a'.repeat(length - base.length);
};

describe('CreateFormationDto', () => {
  describe('name', () => {
    it('se recorta', async () => {
      await expect(accept({ name: '  AI4Devs  ' })).resolves.toMatchObject({
        name: 'AI4Devs',
      });
    });

    it.each(['', '   ', null, undefined])('rechaza %j', async (name) => {
      await rejectField('name', name);
    });
  });

  describe('type', () => {
    it.each(Object.values(FormationType))('acepta %s', async (type) => {
      await expect(accept({ type })).resolves.toMatchObject({ type });
    });

    it.each([
      undefined,
      null,
      '',
      'course',
      ' COURSE ',
      'BOOTCAMP',
      1,
      true,
      ['COURSE'],
      {},
    ])('rechaza %j', async (type) => {
      await rejectField('type', type);
    });
  });

  describe('opcionales', () => {
    it('admite su omisión', async () => {
      const dto = await accept({});
      for (const field of optionalFields) {
        expect(dto[field] ?? null).toBeNull();
      }
    });

    describe.each(optionalFields)('%s', (field) => {
      it.each([null, '', '   '])('normaliza %j a null', async (value) => {
        const dto = await accept({ [field]: value });
        expect(dto[field]).toBeNull();
      });
    });

    it('recorta los valores', async () => {
      await expect(
        accept({ category: '  IA  ', institution: ' LIDR ' }),
      ).resolves.toMatchObject({ category: 'IA', institution: 'LIDR' });
    });
  });

  describe('longitudes en puntos de código, tras recortar', () => {
    it.each([
      ['name', 200],
      ['category', 100],
      ['institution', 150],
    ])('%s admite %i y rechaza uno más', async (field, max) => {
      await accept({ [field]: `  ${'a'.repeat(max)}  ` });
      await rejectField(field, 'a'.repeat(max + 1));
    });

    it('url admite 2048 y rechaza 2049', async () => {
      await accept({ url: ` ${urlOfLength(2048)} ` });
      await rejectField('url', urlOfLength(2049));
    });

    it('cuenta un emoji como un solo carácter', async () => {
      await accept({ name: char(0x1f600).repeat(200) });
      await rejectField('name', char(0x1f600).repeat(201));
    });

    it('cuenta los selectores de variación', async () => {
      // 101 corazones con selector son 202 puntos de código.
      await rejectField('name', (char(0x2764) + char(0xfe0f)).repeat(101));
    });
  });

  describe('tipos de entrada', () => {
    describe.each(textFields)('%s', (field) => {
      it.each([123, 0, true, false, {}, ['a'], []])(
        'rechaza %j sin convertirlo',
        async (value) => {
          await rejectField(field, value);
        },
      );
    });
  });

  describe('U+0000', () => {
    it.each(textFields)('se rechaza en %s', async (field) => {
      const prefix = field === 'url' ? 'https://example.com/' : 'a';
      await rejectField(field, `${prefix}${char(0)}b`);
    });
  });

  describe('suplentes sueltos', () => {
    const high = String.fromCharCode(0xd800);
    const low = String.fromCharCode(0xdc00);

    describe.each(textFields)('%s', (field) => {
      const prefix = field === 'url' ? 'https://example.com/' : 'a';

      it.each([
        ['alto', high],
        ['bajo', low],
        ['pareja invertida', low + high],
      ])('rechaza un suplente %s', async (_case, value) => {
        await rejectField(field, `${prefix}${value}b`);
      });

      it('conserva el Unicode válido', async () => {
        // Pareja de suplentes, tildes, CJK, selector de variación y U+FFFD.
        const text = [0x1f600, 0xe9, 0x4f8b, 0x2764, 0xfe0f, 0xfffd]
          .map((code) => char(code))
          .join('');
        const value = `${prefix}${text}`;

        await expect(accept({ [field]: value })).resolves.toMatchObject({
          [field]: value,
        });
      });
    });
  });

  describe('url', () => {
    it.each([
      'https://example.com/a?b=1#c',
      'http://localhost:8080/curso',
      'HTTPS://example.com',
      'HtTp://example.com',
      'http://mi_host.com',
      // Una `@` fuera de la autoridad, o sin usuario ni contraseña.
      'https://example.com/@usuario',
      'https://example.com/?mail=a@b.com',
      'https://@example.com',
    ])('acepta %s sin modificarla', async (url) => {
      await expect(accept({ url })).resolves.toMatchObject({ url });
    });

    it('la recorta', async () => {
      await expect(
        accept({ url: '  https://example.com  ' }),
      ).resolves.toMatchObject({ url: 'https://example.com' });
    });

    it.each([
      'example.com',
      '/ruta',
      '//example.com',
      'ftp://example.com',
      'javascript:alert(1)',
      'http:example.com',
      'https://',
      'https:///ruta',
      'https:////ruta',
      `https://${BACKSLASH}ruta`,
      'https://?a=1',
      'https://#a',
      'https://exa mple.com',
      `https://example.com/${char(9)}a`,
      `https://example.com/${char(10)}a`,
      `https://example.com/${char(0x7f)}`,
      `https://example.com/${char(0x85)}`,
      `https://example.com/${char(0xa0)}a`,
      'https://example.com:99999',
      'https://user:pass@example.com',
      'https://user@example.com',
      'https://:pass@example.com',
      'HTTPS://user:@example.com',
      'https://a@b@example.com',
    ])('rechaza %j', async (url) => {
      await rejectField('url', url);
    });
  });

  it('rechaza campos no declarados', async () => {
    await expect(reject({ ...valid, otro: 1 })).resolves.toContain(
      'property otro should not exist',
    );
  });
});
