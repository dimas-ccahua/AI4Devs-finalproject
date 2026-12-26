import type { OperationFailure } from './syllabus-errors'

// Resultado de una operación lanzada desde la interfaz del temario: hecha,
// fallida (con su motivo) o ignorada porque ya había otra en curso.
export type RunResult =
  | { status: 'done' }
  | { status: 'failed'; failure: OperationFailure }
  | { status: 'busy' }

export type Run = (operation: () => Promise<void>) => Promise<RunResult>
