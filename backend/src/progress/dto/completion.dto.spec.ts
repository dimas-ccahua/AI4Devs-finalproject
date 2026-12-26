import { ArgumentMetadata, BadRequestException, Type } from '@nestjs/common';
import { createValidationPipe } from '../../validation-pipe';
import { SetCompletionDto } from './completion.dto';

// El DTO se prueba a través del mismo `ValidationPipe` que usa la aplicación.
const pipe = createValidationPipe();

const transform = (body: unknown) =>
  pipe.transform(body, {
    type: 'body',
    metatype: SetCompletionDto as Type<SetCompletionDto>,
  } as ArgumentMetadata) as Promise<SetCompletionDto>;

async function messagesOf(body: unknown): Promise<string[]> {
  const error: unknown = await transform(body).then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(BadRequestException);
  const { message } = (error as BadRequestException).getResponse() as {
    message: string[];
  };
  return message;
}

describe('SetCompletionDto', () => {
  it.each([true, false])('admite completed %s', async (completed) => {
    await expect(transform({ completed })).resolves.toMatchObject({
      completed,
    });
  });

  it.each([
    ['ausente', {}],
    ['nulo', { completed: null }],
    ['la cadena "true"', { completed: 'true' }],
    ['la cadena "false"', { completed: 'false' }],
    ['el número 1', { completed: 1 }],
    ['el número 0', { completed: 0 }],
    ['una cadena vacía', { completed: '' }],
    ['un array', { completed: [true] }],
    ['un objeto', { completed: { value: true } }],
  ])('rechaza completed %s sin convertirlo', async (_name, body) => {
    const messages = await messagesOf(body);

    expect(messages.length).toBeGreaterThan(0);
    expect(messages.every((message) => message.includes('completed'))).toBe(
      true,
    );
  });

  it.each(['completedAt', 'id', 'position', 'title'])(
    'rechaza la clave no prevista %s',
    async (key) => {
      const messages = await messagesOf({ completed: true, [key]: 'x' });

      expect(messages).toEqual([`property ${key} should not exist`]);
    },
  );
});
