import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

// Esquemas de petición: ninguno admite propiedades adicionales.
const REQUEST_SCHEMAS = [
  'CreateFormationRequest',
  'CreateBlockRequest',
  'UpdateBlockRequest',
  'CreateLessonRequest',
  'UpdateLessonRequest',
  'MoveRequest',
  'SetCompletionRequest',
];

// Esquemas con el campo `type` de formación.
const FORMATION_SCHEMAS = ['Formation', 'FormationListItem', 'FormationDetail'];

// Ajusta lo que los decoradores no pueden expresar como en README §4.
function adjustSchemas({ components }: OpenAPIObject): void {
  // `@ApiSchema` no admite `additionalProperties`.
  for (const name of REQUEST_SCHEMAS) {
    const request = components?.schemas?.[name];
    if (request && !('$ref' in request)) {
      request.additionalProperties = false;
    }
  }

  // La librería envuelve la referencia al enum en un `allOf` de un elemento.
  for (const name of [...REQUEST_SCHEMAS, ...FORMATION_SCHEMAS]) {
    const schema = components?.schemas?.[name];
    if (schema && !('$ref' in schema) && schema.properties?.type) {
      if ('allOf' in schema.properties.type) {
        schema.properties.type = {
          $ref: '#/components/schemas/FormationType',
        };
      }
    }
  }
}

function createDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Nivelia API')
    .setVersion('0.1.0')
    .setDescription(
      'Contrato de las formaciones (HU-01), de su temario de bloques y lecciones (HU-02), del avance de sus lecciones (HU-03) y de las sugerencias de proyectos (HU-04).',
    )
    .setOpenAPIVersion('3.0.3')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  adjustSchemas(document);
  return document;
}

// Interfaz en `/docs` y documento en `/docs-json`.
export function setupOpenApi(app: INestApplication): void {
  SwaggerModule.setup('docs', app, createDocument(app));
}
