import { HttpStatus, Param, ParseUUIDPipe } from '@nestjs/common';

// Parámetro de ruta que es un UUID. Un valor con otro formato nunca puede
// identificar un elemento, así que responde 404, igual que un UUID sin
// elemento, y no 400.
export const IdParam = (name: string): ParameterDecorator =>
  Param(name, new ParseUUIDPipe({ errorHttpStatusCode: HttpStatus.NOT_FOUND }));
