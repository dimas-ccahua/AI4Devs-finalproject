import { buildMessage, ValidateBy, ValidationOptions } from 'class-validator';

// Esquema `http` o `https` seguido de un host: tras `//` no puede venir
// `/`, `\`, `?`, `#` ni el final (RFC 9110 §4.2).
const SCHEME_AND_HOST = /^https?:\/\/[^/\\?#]/i;
// Los espacios y los caracteres de control no forman parte de una URI.
const SPACE_OR_CONTROL = /[\s\p{Cc}]/u;

export function isHttpUrl(value: unknown): boolean {
  if (
    typeof value !== 'string' ||
    !SCHEME_AND_HOST.test(value) ||
    SPACE_OR_CONTROL.test(value) ||
    // Descarta hosts o puertos imposibles.
    !URL.canParse(value)
  ) {
    return false;
  }
  // Sin credenciales: se guardarían y se mostrarían en el listado.
  const { username, password } = new URL(value);
  return username === '' && password === '';
}

export function IsHttpUrl(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isHttpUrl',
      validator: {
        validate: isHttpUrl,
        defaultMessage: buildMessage(
          (prefix) =>
            `${prefix}$property must be an absolute http or https URL without credentials`,
          options,
        ),
      },
    },
    options,
  );
}
