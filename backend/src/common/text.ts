import type { TransformFnParams } from 'class-transformer';

// Utilidades de texto compartidas por los DTO de formaciones y del temario.

export const NULL_CHARACTER = String.fromCharCode(0);

// Sin suplentes sueltos: la base los guardaría como U+FFFD. Con `u`, un par
// válido (un emoji, por ejemplo) cuenta como un solo punto de código.
export const NO_LONE_SURROGATES = /^\P{Surrogate}*$/u;
export const wellFormed = {
  message: '$property must be well-formed Unicode',
};

// Solo se recortan los strings: otros tipos llegan intactos a los validadores.
export const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

// En los opcionales, además, la cadena vacía equivale a `null`.
export const trimToNull = (params: TransformFnParams): unknown => {
  const value = trim(params);
  return value === '' ? null : value;
};
