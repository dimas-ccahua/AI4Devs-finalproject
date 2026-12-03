import type { FormationType } from '@/lib/api/formations'

export const FORMATION_TYPE_LABELS: Record<FormationType, string> = {
  COURSE: 'Curso',
  SPECIALIZED_PROGRAM: 'Programa especializado',
  DIPLOMA: 'Diplomado',
  MASTERS: 'Maestría',
  DOCTORATE: 'Doctorado',
  SELF_STUDY_PATH: 'Ruta de autoestudio',
  OTHER: 'Otro',
}
