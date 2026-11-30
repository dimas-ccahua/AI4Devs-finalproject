import { FormationType } from '../../generated/prisma/enums';

// Publica el enum como el esquema reutilizable `FormationType`.
export const formationTypeProperty = {
  enum: FormationType,
  enumName: 'FormationType',
  enumSchema: {
    description:
      'COURSE = Curso; SPECIALIZED_PROGRAM = Programa especializado; ' +
      'DIPLOMA = Diplomado; MASTERS = Maestría; DOCTORATE = Doctorado; ' +
      'SELF_STUDY_PATH = Ruta de autoestudio; OTHER = Otro.',
  },
};
