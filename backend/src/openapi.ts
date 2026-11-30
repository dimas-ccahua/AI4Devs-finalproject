import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

// Ajusta lo que los decoradores no pueden expresar como en README §4.
function adjustSchemas({ components }: OpenAPIObject): void {
  // `@ApiSchema` no admite `additionalProperties`.
  const request = components?.schemas?.CreateFormationRequest;
  if (request && !('$ref' in request)) {
    request.additionalProperties = false;
  }

  // La librería envuelve la referencia al enum en un `allOf` de un elemento.
  for (const schema of [request, components?.schemas?.Formation]) {
    if (schema && !('$ref' in schema) && schema.properties?.type) {
      schema.properties.type = { $ref: '#/components/schemas/FormationType' };
    }
  }
}

function createDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Nivelia API')
    .setVersion('0.1.0')
    .setDescription(
      'Contrato del primer flujo de la Entrega 2 (HU-01): crear y listar formaciones.',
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
