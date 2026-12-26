import { useEffect, useRef, useState } from 'react'

import { Circle, CircleCheck } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  createBlock,
  createLesson,
  deleteBlock,
  deleteLesson,
  moveBlock,
  moveLesson,
  setLessonCompleted,
  updateBlock,
  updateLesson,
  type Block,
  type FormationDetail,
  type Lesson,
  type LessonInput,
  type MoveDirection,
} from '@/lib/api/syllabus'

import type { RunResult } from './run-result'
import { LessonForm, TitleForm } from './syllabus-forms'
import { toCompletionFailure, toOperationFailure } from './syllabus-errors'

// Solo hay un formulario o una confirmación abiertos a la vez.
type Editing =
  | { kind: 'add-block' }
  | { kind: 'add-lesson'; blockId: string }
  | { kind: 'edit-block'; blockId: string }
  | { kind: 'edit-lesson'; lessonId: string }
  | { kind: 'delete-block'; blockId: string }
  | { kind: 'delete-lesson'; lessonId: string }

type ItemKind = 'block' | 'lesson'

// Lo que ve cada elemento del temario: el estado y las acciones del editor.
interface Context {
  busy: boolean
  editing: Editing | null
  open: (editing: Editing) => void
  // Cierra lo que haya abierto (el usuario cancela).
  close: (returnTo: string[]) => void
  // Termina una operación correcta: cierra `opened` solo si sigue siendo lo
  // abierto. Si el usuario ya cerró ese formulario o abrió otro, no toca nada.
  finish: (opened: Editing, returnTo: string[]) => void
  move: (kind: ItemKind, id: string, direction: MoveDirection) => Promise<void>
  toggleLesson: (lessonId: string, completed: boolean) => Promise<void>
  saveBlock: (blockId: string, title: string) => Promise<RunResult>
  removeBlock: (blockId: string) => Promise<RunResult>
  saveLesson: (lessonId: string, input: LessonInput) => Promise<RunResult>
  removeLesson: (lessonId: string) => Promise<RunResult>
  addLesson: (blockId: string, input: LessonInput) => Promise<RunResult>
}

const OPPOSITE: Record<MoveDirection, MoveDirection> = {
  UP: 'DOWN',
  DOWN: 'UP',
}

const moveId = (kind: ItemKind, direction: MoveDirection, id: string) =>
  `move-${kind}-${direction.toLowerCase()}-${id}`

const completeId = (lessonId: string) => `complete-lesson-${lessonId}`

// Marcar o desmarcar una lección. Un botón con `aria-pressed`: responde a Intro
// y a Espacio, y el estado lo comunica `aria-pressed` sin cambiar su nombre. El
// texto visible es «Completada» y el nombre accesible, explícito, es «Completada:
// {título}»: empieza por el texto visible e identifica la lección. (Calculado
// del contenido con un `span` solo para lectores de pantalla, Chromium lo da con
// un espacio antes de los dos puntos.) El estado también se ve por el símbolo y
// por un texto («Completada» o «Pendiente»), no solo por el color. Con una
// operación en curso sigue enfocable pero no hace nada.
function CompletionToggle({ lesson, ctx }: { lesson: Lesson; ctx: Context }) {
  const Symbol = lesson.completed ? CircleCheck : Circle
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        id={completeId(lesson.id)}
        type="button"
        variant={lesson.completed ? 'secondary' : 'outline'}
        size="sm"
        aria-label={`Completada: ${lesson.title}`}
        aria-pressed={lesson.completed}
        aria-disabled={ctx.busy || undefined}
        onClick={() => void ctx.toggleLesson(lesson.id, !lesson.completed)}
      >
        <Symbol aria-hidden="true" />
        Completada
      </Button>
      <span aria-hidden="true" className="text-muted-foreground text-sm">
        {lesson.completed ? 'Completada' : 'Pendiente'}
      </span>
    </div>
  )
}

// El elemento al que se refiere lo abierto sigue existiendo: tras recargar un
// temario desfasado, un formulario de algo que ya no está no se muestra.
function stillExists(editing: Editing | null, blocks: Block[]): boolean {
  if (!editing || editing.kind === 'add-block') return true
  if ('blockId' in editing) {
    return blocks.some((block) => block.id === editing.blockId)
  }
  return blocks.some((block) =>
    block.lessons.some((lesson) => lesson.id === editing.lessonId),
  )
}

const sameEditing = (a: Editing | null, b: Editing | null): boolean => {
  if (!a || !b || a.kind !== b.kind) return false
  if ('blockId' in a && 'blockId' in b) return a.blockId === b.blockId
  if ('lessonId' in a && 'lessonId' in b) return a.lessonId === b.lessonId
  return true
}

function MoveButtons({
  kind,
  id,
  label,
  isFirst,
  isLast,
  ctx,
}: {
  kind: ItemKind
  id: string
  label: string
  isFirst: boolean
  isLast: boolean
  ctx: Context
}) {
  const noun = kind === 'block' ? 'bloque' : 'lección'
  // Sin disponibilidad en los extremos (`disabled`); con una operación en
  // curso siguen enfocables pero no hacen nada (`aria-disabled`).
  const button = (direction: MoveDirection, atEnd: boolean, text: string) => (
    <Button
      id={moveId(kind, direction, id)}
      type="button"
      variant="outline"
      size="sm"
      disabled={atEnd}
      aria-disabled={ctx.busy || undefined}
      aria-label={`${text} ${noun} «${label}»`}
      onClick={() => void ctx.move(kind, id, direction)}
    >
      {text}
    </Button>
  )
  return (
    <>
      {button('UP', isFirst, 'Subir')}
      {button('DOWN', isLast, 'Bajar')}
    </>
  )
}

function Confirmation({
  id,
  message,
  busy,
  onConfirm,
  onCancel,
}: {
  id: string
  message: string
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  const cancel = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    cancel.current?.focus()
  }, [])
  return (
    <div
      role="group"
      aria-labelledby={`${id}-message`}
      className="border-destructive flex flex-col items-start gap-3 rounded-lg border p-4"
    >
      <p id={`${id}-message`}>{message}</p>
      <div className="flex gap-3">
        <Button
          type="button"
          variant="destructive"
          aria-disabled={busy || undefined}
          onClick={onConfirm}
        >
          Confirmar eliminación
        </Button>
        <Button ref={cancel} type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </div>
  )
}

function LessonItem({
  blockId,
  lesson,
  isFirst,
  isLast,
  ctx,
}: {
  blockId: string
  lesson: Lesson
  isFirst: boolean
  isLast: boolean
  ctx: Context
}) {
  const { editing } = ctx
  const returnTo = [`edit-lesson-${lesson.id}`]

  if (editing?.kind === 'edit-lesson' && editing.lessonId === lesson.id) {
    return (
      <li>
        <LessonForm
          name="Editar lección"
          id={`edit-lesson-form-${lesson.id}`}
          initial={{ title: lesson.title, description: lesson.description }}
          submitting={ctx.busy}
          onSubmit={async (input) => {
            const result = await ctx.saveLesson(lesson.id, input)
            if (result.status === 'done') {
              ctx.finish({ kind: 'edit-lesson', lessonId: lesson.id }, returnTo)
            }
            return result
          }}
          onCancel={() => ctx.close(returnTo)}
        />
      </li>
    )
  }

  const deleting =
    editing?.kind === 'delete-lesson' && editing.lessonId === lesson.id

  return (
    <li className="flex flex-col gap-2 rounded-md border p-3">
      <div className="flex flex-col gap-1">
        <p className="font-medium">{lesson.title}</p>
        {lesson.description && (
          <p className="text-muted-foreground text-sm whitespace-pre-line">
            {lesson.description}
          </p>
        )}
      </div>
      <CompletionToggle lesson={lesson} ctx={ctx} />
      {deleting ? (
        <Confirmation
          id={`delete-lesson-${lesson.id}`}
          message={`Se eliminará la lección «${lesson.title}». Esta acción no se puede deshacer.`}
          busy={ctx.busy}
          onConfirm={async () => {
            const result = await ctx.removeLesson(lesson.id)
            if (result.status === 'done') {
              // D8: el foco va al encabezado de la sección que contenía la lección.
              ctx.finish({ kind: 'delete-lesson', lessonId: lesson.id }, [
                `block-heading-${blockId}`,
                'formation-heading',
              ])
            }
          }}
          onCancel={() => ctx.close([`delete-lesson-${lesson.id}`])}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <MoveButtons
            kind="lesson"
            id={lesson.id}
            label={lesson.title}
            isFirst={isFirst}
            isLast={isLast}
            ctx={ctx}
          />
          <Button
            id={`edit-lesson-${lesson.id}`}
            type="button"
            aria-disabled={ctx.busy || undefined}
            variant="outline"
            size="sm"
            aria-label={`Editar lección «${lesson.title}»`}
            onClick={() =>
              ctx.open({ kind: 'edit-lesson', lessonId: lesson.id })
            }
          >
            Editar
          </Button>
          <Button
            id={`delete-lesson-${lesson.id}`}
            type="button"
            aria-disabled={ctx.busy || undefined}
            variant="outline"
            size="sm"
            aria-label={`Eliminar lección «${lesson.title}»`}
            onClick={() =>
              ctx.open({ kind: 'delete-lesson', lessonId: lesson.id })
            }
          >
            Eliminar
          </Button>
        </div>
      )}
    </li>
  )
}

function BlockItem({
  block,
  isFirst,
  isLast,
  ctx,
}: {
  block: Block
  isFirst: boolean
  isLast: boolean
  ctx: Context
}) {
  const { editing } = ctx
  const editingBlock =
    editing?.kind === 'edit-block' && editing.blockId === block.id
  const deleting =
    editing?.kind === 'delete-block' && editing.blockId === block.id
  const addingLesson =
    editing?.kind === 'add-lesson' && editing.blockId === block.id

  return (
    <li className="flex flex-col gap-3 rounded-lg border p-4">
      {editingBlock ? (
        <TitleForm
          name="Editar bloque"
          id={`edit-block-form-${block.id}`}
          label="Título del bloque"
          initial={block.title}
          submitting={ctx.busy}
          onSubmit={async (title) => {
            const result = await ctx.saveBlock(block.id, title)
            if (result.status === 'done') {
              ctx.finish({ kind: 'edit-block', blockId: block.id }, [
                `edit-block-${block.id}`,
              ])
            }
            return result
          }}
          onCancel={() => ctx.close([`edit-block-${block.id}`])}
        />
      ) : (
        <div className="flex flex-col gap-2">
          <h3
            id={`block-heading-${block.id}`}
            tabIndex={-1}
            className="text-lg font-medium outline-none"
          >
            {block.title}
          </h3>
          {deleting ? (
            <Confirmation
              id={`delete-block-${block.id}`}
              message={`Se eliminará el bloque «${block.title}» y todas sus lecciones. Esta acción no se puede deshacer.`}
              busy={ctx.busy}
              onConfirm={async () => {
                const result = await ctx.removeBlock(block.id)
                if (result.status === 'done') {
                  // D8: el foco va al nombre de la formación, que contenía el bloque.
                  ctx.finish({ kind: 'delete-block', blockId: block.id }, [
                    'formation-heading',
                  ])
                }
              }}
              onCancel={() => ctx.close([`delete-block-${block.id}`])}
            />
          ) : (
            <div className="flex flex-wrap gap-2">
              <MoveButtons
                kind="block"
                id={block.id}
                label={block.title}
                isFirst={isFirst}
                isLast={isLast}
                ctx={ctx}
              />
              <Button
                id={`edit-block-${block.id}`}
                type="button"
                aria-disabled={ctx.busy || undefined}
                variant="outline"
                size="sm"
                aria-label={`Editar bloque «${block.title}»`}
                onClick={() =>
                  ctx.open({ kind: 'edit-block', blockId: block.id })
                }
              >
                Editar
              </Button>
              <Button
                id={`delete-block-${block.id}`}
                type="button"
                aria-disabled={ctx.busy || undefined}
                variant="outline"
                size="sm"
                aria-label={`Eliminar bloque «${block.title}»`}
                onClick={() =>
                  ctx.open({ kind: 'delete-block', blockId: block.id })
                }
              >
                Eliminar
              </Button>
            </div>
          )}
        </div>
      )}

      {block.lessons.length > 0 && (
        <ol
          className="flex flex-col gap-2"
          aria-label={`Lecciones de «${block.title}»`}
        >
          {block.lessons.map((lesson, index) => (
            <LessonItem
              key={lesson.id}
              blockId={block.id}
              lesson={lesson}
              isFirst={index === 0}
              isLast={index === block.lessons.length - 1}
              ctx={ctx}
            />
          ))}
        </ol>
      )}

      {addingLesson ? (
        <LessonForm
          name="Añadir lección"
          id={`add-lesson-form-${block.id}`}
          submitting={ctx.busy}
          onSubmit={async (input) => {
            const result = await ctx.addLesson(block.id, input)
            if (result.status === 'done') {
              ctx.finish({ kind: 'add-lesson', blockId: block.id }, [
                `add-lesson-${block.id}`,
              ])
            }
            return result
          }}
          onCancel={() => ctx.close([`add-lesson-${block.id}`])}
        />
      ) : (
        <div>
          <Button
            id={`add-lesson-${block.id}`}
            type="button"
            aria-disabled={ctx.busy || undefined}
            variant="outline"
            size="sm"
            aria-label={`Añadir lección a «${block.title}»`}
            onClick={() => ctx.open({ kind: 'add-lesson', blockId: block.id })}
          >
            Añadir lección
          </Button>
        </div>
      )}
    </li>
  )
}

interface Notice {
  text: string
  uncertain: boolean
}

// El temario de una formación y todo lo que se puede hacer con él. Cada
// operación se envía a la API y, si sale bien, se vuelve a pedir el detalle:
// nunca se muestra un cambio que el servidor no haya confirmado.
export function SyllabusEditor({
  detail,
  refresh,
}: {
  detail: FormationDetail
  refresh: () => Promise<void>
}) {
  const [editing, setEditingState] = useState<Editing | null>(null)
  // Lo abierto, también para quien lo consulta fuera del renderizado.
  const editingRef = useRef<Editing | null>(null)
  const setEditing = (next: Editing | null) => {
    editingRef.current = next
    setEditingState(next)
  }
  const [notice, setNotice] = useState<Notice | null>(null)
  const [busy, setBusy] = useState(false)
  // Evita una segunda operación antes de que se renderice `busy`.
  const busyRef = useRef(false)
  const mounted = useRef(false)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const noticeRef = useRef<HTMLDivElement>(null)
  // Dónde llevar el foco tras el siguiente renderizado: el primero de estos
  // elementos que exista y esté disponible, o el aviso, o el encabezado.
  const pendingFocus = useRef<string[] | 'notice' | null>(null)
  const [, setFocusTick] = useState(0)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    const target = pendingFocus.current
    if (!target) return
    pendingFocus.current = null
    if (target === 'notice') {
      noticeRef.current?.focus()
      return
    }
    for (const id of target) {
      const element = document.getElementById(id)
      if (element && !(element as HTMLButtonElement).disabled) {
        element.focus()
        return
      }
    }
    headingRef.current?.focus()
  })

  function requestFocus(target: string[] | 'notice') {
    pendingFocus.current = target
    setFocusTick((tick) => tick + 1)
  }

  const run = async (
    operation: () => Promise<void>,
    toFailure = toOperationFailure,
  ): Promise<RunResult> => {
    if (busyRef.current) return { status: 'busy' }
    busyRef.current = true
    setBusy(true)
    setNotice(null)
    try {
      await operation()
      await refresh()
      return { status: 'done' }
    } catch (error) {
      const failure = toFailure(error)
      // Un elemento que ya no existe o un extremo: el detalle estaba desfasado.
      if (failure.stale) await refresh()
      if (mounted.current && failure.general) {
        setNotice({ text: failure.general, uncertain: failure.uncertain })
        if (Object.keys(failure.fields).length === 0) requestFocus('notice')
      }
      return { status: 'failed', failure }
    } finally {
      busyRef.current = false
      if (mounted.current) setBusy(false)
    }
  }

  // Lo abierto, salvo que se refiera a algo que ya no está en el temario.
  const visibleEditing = stillExists(editing, detail.blocks) ? editing : null

  const ctx: Context = {
    busy,
    editing: visibleEditing,
    // Una sola operación a la vez (D7): con una en curso, abrir otro formulario
    // se ignora, y así lo que se escribiera en él no se perdería al terminar.
    open: (next) => {
      if (busyRef.current) return
      setNotice(null)
      setEditing(next)
    },
    close: (returnTo) => {
      setEditing(null)
      requestFocus(returnTo)
    },
    finish: (opened, returnTo) => {
      if (!sameEditing(editingRef.current, opened)) return
      setEditing(null)
      requestFocus(returnTo)
    },
    move: async (kind, id, direction) => {
      const result = await run(() =>
        kind === 'block' ? moveBlock(id, direction) : moveLesson(id, direction),
      )
      if (result.status === 'done') {
        requestFocus([
          moveId(kind, direction, id),
          moveId(kind, OPPOSITE[direction], id),
        ])
      }
    },
    toggleLesson: async (lessonId, completed) => {
      const result = await run(
        () => setLessonCompleted(lessonId, completed),
        toCompletionFailure,
      )
      // El control sigue montado tras recargar el detalle: conserva el foco.
      if (result.status === 'done') requestFocus([completeId(lessonId)])
    },
    saveBlock: (blockId, title) => run(() => updateBlock(blockId, title)),
    removeBlock: (blockId) => run(() => deleteBlock(blockId)),
    saveLesson: (lessonId, input) => run(() => updateLesson(lessonId, input)),
    removeLesson: (lessonId) => run(() => deleteLesson(lessonId)),
    addLesson: (blockId, input) => run(() => createLesson(blockId, input)),
  }

  const addingBlock = visibleEditing?.kind === 'add-block'
  const { blocks } = detail

  const addBlockForm = (
    <TitleForm
      name="Añadir bloque"
      id="add-block-form"
      label="Título del bloque"
      submitting={busy}
      onSubmit={async (title) => {
        const result = await run(() => createBlock(detail.id, title))
        if (result.status === 'done') {
          ctx.finish({ kind: 'add-block' }, ['add-block-button'])
        }
        return result
      }}
      onCancel={() => ctx.close(['add-block-button'])}
    />
  )

  const addBlockButton = (variant: 'default' | 'outline') => (
    <Button
      id="add-block-button"
      type="button"
      aria-disabled={busy || undefined}
      variant={variant}
      onClick={() => ctx.open({ kind: 'add-block' })}
    >
      Añadir bloque
    </Button>
  )

  return (
    <section aria-labelledby="syllabus-heading" className="flex flex-col gap-4">
      <h2
        id="syllabus-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-semibold outline-none"
      >
        Temario
      </h2>

      {busy && (
        <p role="status" className="text-muted-foreground text-sm">
          Guardando cambios…
        </p>
      )}

      {notice && (
        <div
          ref={noticeRef}
          role="alert"
          tabIndex={-1}
          className="border-destructive flex flex-col items-start gap-2 rounded-lg border p-4 outline-none"
        >
          <p>{notice.text}</p>
          {notice.uncertain && (
            <Button
              type="button"
              variant="outline"
              aria-disabled={busy || undefined}
              onClick={() => void run(async () => {})}
            >
              Volver a cargar el temario
            </Button>
          )}
        </div>
      )}

      {blocks.length === 0 ? (
        addingBlock ? (
          addBlockForm
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-lg border p-4">
            <p>Esta formación todavía no tiene bloques.</p>
            {addBlockButton('default')}
          </div>
        )
      ) : (
        <>
          <ol className="flex flex-col gap-4" aria-label="Bloques del temario">
            {blocks.map((block, index) => (
              <BlockItem
                key={block.id}
                block={block}
                isFirst={index === 0}
                isLast={index === blocks.length - 1}
                ctx={ctx}
              />
            ))}
          </ol>
          {addingBlock ? addBlockForm : <div>{addBlockButton('outline')}</div>}
        </>
      )}
    </section>
  )
}
