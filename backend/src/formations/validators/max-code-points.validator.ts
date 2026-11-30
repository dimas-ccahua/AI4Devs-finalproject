import { buildMessage, ValidateBy, ValidationOptions } from 'class-validator';

// Longitud en puntos de código, como la cuenta `VARCHAR` en PostgreSQL.
// `@MaxLength` descuenta los selectores de variación.
export function MaxCodePoints(
  max: number,
  options?: ValidationOptions,
): PropertyDecorator {
  return ValidateBy(
    {
      name: 'maxCodePoints',
      constraints: [max],
      validator: {
        validate: (value: unknown) =>
          typeof value === 'string' && [...value].length <= max,
        defaultMessage: buildMessage(
          (prefix) =>
            `${prefix}$property must be shorter than or equal to $constraint1 characters`,
          options,
        ),
      },
    },
    options,
  );
}
