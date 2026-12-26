import {
  BadRequestException,
  ExecutionContext,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { createJsonRequestGuard } from './json-request.guard';

// Prueba el *guard* con otras claves distintas de las de HU-01.
const Guard = createJsonRequestGuard(['title', 'description']);

function context(body: unknown, contentType?: string): ExecutionContext {
  const headers: Record<string, string> = {};
  if (contentType !== undefined) {
    headers['content-type'] = contentType;
  }
  return {
    switchToHttp: () => ({ getRequest: () => ({ headers, body }) }),
  } as unknown as ExecutionContext;
}

// Sin segundo argumento, la petición es JSON; `withContentType` fija la cabecera
// (o su ausencia con `undefined`).
const withContentType = (body: unknown, contentType: string | undefined) =>
  new Guard().canActivate(context(body, contentType));
const run = (body: unknown) => withContentType(body, 'application/json');

function messagesOf(action: () => unknown): string[] {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const { message } = (error as BadRequestException).getResponse() as {
      message: string | string[];
    };
    return Array.isArray(message) ? message : [message];
  }
  throw new Error('no se rechazó');
}

describe('createJsonRequestGuard', () => {
  it('admite un cuerpo con solo las claves permitidas', () => {
    expect(run({ title: 'Módulo 1' })).toBe(true);
    expect(run({ title: 'Módulo 1', description: null })).toBe(true);
    expect(run({})).toBe(true);
  });

  it.each([
    'application/json',
    'Application/JSON',
    'application/json; charset=utf-8',
    ' application/json ;charset=utf-8',
  ])('admite el tipo de contenido %s', (contentType) => {
    expect(withContentType({ title: 'a' }, contentType)).toBe(true);
  });

  it.each([
    undefined,
    '',
    'text/plain',
    'application/x-www-form-urlencoded',
    'application/jsonx',
  ])('responde 415 con el tipo de contenido %j', (contentType) => {
    expect(() => withContentType({ title: 'a' }, contentType)).toThrow(
      UnsupportedMediaTypeException,
    );
  });

  it.each([
    'id',
    'position',
    'completedAt',
    'constructor',
    'prototype',
    'toString',
    'valueOf',
    'hasOwnProperty',
  ])('rechaza la clave no prevista %s', (key) => {
    expect(messagesOf(() => run({ title: 'a', [key]: 'x' }))).toEqual([
      `property ${key} should not exist`,
    ]);
  });

  it('rechaza la clave __proto__ de un JSON.parse', () => {
    const body: unknown = JSON.parse('{"title":"a","__proto__":{"x":1}}');

    expect(messagesOf(() => run(body))).toEqual([
      'property __proto__ should not exist',
    ]);
  });

  it('rechaza una clave de HU-01 que este guard no admite', () => {
    expect(messagesOf(() => run({ title: 'a', name: 'x' }))).toEqual([
      'property name should not exist',
    ]);
  });

  it('rechaza un cuerpo array', () => {
    expect(messagesOf(() => run([{ title: 'a' }]))).toEqual([
      'request body must be a JSON object',
    ]);
  });

  it('rechaza campos con objetos o arrays, y no con null', () => {
    expect(
      messagesOf(() => run({ title: ['a'], description: { x: 1 } })),
    ).toEqual([
      'title must not be an object or array',
      'description must not be an object or array',
    ]);
    expect(run({ title: 'a', description: null })).toBe(true);
  });

  it('no recorre valores anidados a gran profundidad', () => {
    let deep: unknown = 'x';
    for (let i = 0; i < 50_000; i += 1) {
      deep = [deep];
    }

    expect(messagesOf(() => run({ title: deep }))).toEqual([
      'title must not be an object or array',
    ]);
  });

  it('no valida un cuerpo ausente: lo resuelve el framework', () => {
    expect(run(undefined)).toBe(true);
  });
});
