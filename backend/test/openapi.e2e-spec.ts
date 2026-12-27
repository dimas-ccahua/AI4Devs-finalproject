import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { load } from 'js-yaml';
import request from 'supertest';
import { App } from 'supertest/types';
import { createApp } from './formations-app';

// Compara el documento publicado con el contrato de README §4, leído del
// propio README. Las descripciones y los ejemplos no se comparan.
//
// Detecta desalineación documental (rutas, esquemas, códigos, límites). No
// verifica que las respuestas reales cumplan el contrato: README §4 se generó a
// partir de este mismo documento. Eso lo comprueban las pruebas de comportamiento.

type Node = Record<string, unknown>;

function readContract(): OpenAPIObject {
  const readme = readFileSync(join(__dirname, '../../readme.md'), 'utf8');
  const blocks = [...readme.matchAll(/^```yaml\n([\s\S]*?)^```$/gm)]
    .map((match) => match[1])
    .filter((block) => block.startsWith('openapi:'));
  if (blocks.length !== 1) {
    throw new Error('README §4 debe contener un único bloque OpenAPI');
  }
  return load(blocks[0]) as OpenAPIObject;
}

// Quita descripciones y ejemplos, y sustituye las referencias a
// `components.responses` por su contenido.
function normalize(value: unknown, document: OpenAPIObject): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => normalize(item, document));
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  const node = value as Node;
  const prefix = '#/components/responses/';
  if (typeof node.$ref === 'string' && node.$ref.startsWith(prefix)) {
    const name = node.$ref.slice(prefix.length);
    return normalize(document.components?.responses?.[name], document);
  }
  return Object.fromEntries(
    Object.entries(node)
      .filter(([key]) => !['description', 'example', 'examples'].includes(key))
      .map(([key, item]) => [key, normalize(item, document)]),
  );
}

// El generador añade `parameters: []` a cada operación; README lo omite.
function operations(document: OpenAPIObject): unknown {
  const paths = normalize(document.paths, document) as Record<string, Node>;
  for (const path of Object.values(paths)) {
    for (const operation of Object.values(path) as Node[]) {
      if (Array.isArray(operation.parameters) && !operation.parameters.length) {
        delete operation.parameters;
      }
    }
  }
  return paths;
}

describe('Documento OpenAPI (e2e)', () => {
  let app: INestApplication<App>;
  let document: OpenAPIObject;
  const contract = readContract();

  beforeAll(async () => {
    app = await createApp();
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    document = response.body as OpenAPIObject;
  });

  afterAll(async () => {
    await app?.close();
  });

  it('declara la versión, el título y la versión de la API de README §4', () => {
    expect(document.openapi).toBe(contract.openapi);
    expect(document.info.title).toBe(contract.info.title);
    expect(document.info.version).toBe(contract.info.version);
  });

  it('publica las rutas y operaciones de README §4', () => {
    expect(Object.keys(contract.paths).sort()).toEqual(
      [
        '/blocks/{blockId}',
        '/blocks/{blockId}/lessons',
        '/blocks/{blockId}/move',
        '/formations',
        '/formations/{formationId}',
        '/formations/{formationId}/blocks',
        '/formations/{formationId}/suggestions',
        '/lessons/{lessonId}',
        '/lessons/{lessonId}/completion',
        '/lessons/{lessonId}/move',
        '/suggestions/limit',
      ].sort(),
    );
    expect(operations(document)).toEqual(operations(contract));
  });

  it('publica los esquemas de README §4', () => {
    expect(Object.keys(contract.components?.schemas ?? {})).toHaveLength(21);
    expect(normalize(document.components?.schemas, document)).toEqual(
      normalize(contract.components?.schemas, contract),
    );
  });

  it('sirve la interfaz en /docs', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);
  });
});
