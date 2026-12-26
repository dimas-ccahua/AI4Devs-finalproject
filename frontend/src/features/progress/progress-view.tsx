import type { NextLesson, Progress } from '@/lib/api/progress'

import { progressLabel } from './progress-label'

// La próxima lección pendiente, como texto y sin enlace propio. No se muestra
// si no queda ninguna pendiente.
export function NextLessonText({
  nextLesson,
}: {
  nextLesson: NextLesson | null
}) {
  if (!nextLesson) return null
  return (
    <p>
      Próxima lección: <span className="font-medium">{nextLesson.title}</span> ·{' '}
      <span>{nextLesson.blockTitle}</span>
    </p>
  )
}

// Barra de avance; sin lecciones no hay porcentaje y no se muestra.
export function ProgressBar({ progress }: { progress: Progress }) {
  const { percentage } = progress
  if (percentage === null) return null
  return (
    <div
      role="progressbar"
      aria-label="Avance de la formación"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percentage}
      className="bg-muted h-2 w-full overflow-hidden rounded-full"
    >
      <div
        className="bg-primary h-full rounded-full"
        style={{ width: `${percentage}%` }}
      />
    </div>
  )
}

// Avance y próxima lección en la tarjeta de «Mis formaciones».
export function ProgressSummary({
  progress,
  nextLesson,
}: {
  progress: Progress
  nextLesson: NextLesson | null
}) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p>
        Avance: <span className="font-medium">{progressLabel(progress)}</span>
      </p>
      <NextLessonText nextLesson={nextLesson} />
    </div>
  )
}

// Avance y próxima lección en el detalle de la formación.
export function ProgressSection({
  progress,
  nextLesson,
}: {
  progress: Progress
  nextLesson: NextLesson | null
}) {
  return (
    <section
      aria-labelledby="progress-heading"
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <h2 id="progress-heading" className="text-xl font-semibold">
        Avance
      </h2>
      <p className="text-2xl font-semibold">{progressLabel(progress)}</p>
      <ProgressBar progress={progress} />
      <NextLessonText nextLesson={nextLesson} />
    </section>
  )
}
