// Comprobaciones de tipos del modelo generado por Prisma. No se ejecutan:
// las verifica `npx tsc --noEmit -p tsconfig.json`.
import type { Formation } from '../src/generated/prisma/client';
import type { FormationType } from '../src/generated/prisma/enums';

// `true` solo si ambos tipos son idénticos, incluida la nulabilidad.
type Equals<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

export type FormationTypeIsExpected = Expect<
  Equals<
    FormationType,
    | 'COURSE'
    | 'SPECIALIZED_PROGRAM'
    | 'DIPLOMA'
    | 'MASTERS'
    | 'DOCTORATE'
    | 'SELF_STUDY_PATH'
    | 'OTHER'
  >
>;

export type FormationIsExpected = Expect<
  Equals<
    Formation,
    {
      id: string;
      name: string;
      type: FormationType;
      category: string | null;
      institution: string | null;
      url: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  >
>;
