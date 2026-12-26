import type { Progress } from '@/lib/api/progress'

// El texto del avance: el porcentaje entero, o «Sin temario» si la formación
// no tiene lecciones (con o sin bloques vacíos).
export const progressLabel = ({ percentage }: Progress) =>
  percentage === null ? 'Sin temario' : `${percentage} %`
