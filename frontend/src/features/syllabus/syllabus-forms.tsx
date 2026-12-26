import { useEffect, useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { LessonInput } from '@/lib/api/syllabus'

import type { RunResult } from './run-result'
import { validateDescription, validateTitle } from './validate-syllabus'

interface FormProps<T> {
  // Nombre accesible del formulario y prefijo de los identificadores.
  name: string
  id: string
  submitting: boolean
  onSubmit: (value: T) => Promise<RunResult>
  onCancel: () => void
}

function FieldError({ id, error }: { id: string; error: string | undefined }) {
  return error ? (
    <p id={id} className="text-destructive text-sm">
      {error}
    </p>
  ) : null
}

function Actions({
  submitting,
  onCancel,
}: {
  submitting: boolean
  onCancel: () => void
}) {
  // Con una operación en curso el botón sigue en el orden del tabulador, para
  // no perder el foco, pero no hace nada (`aria-disabled`).
  return (
    <div className="flex gap-3">
      <Button
        type="submit"
        aria-disabled={submitting || undefined}
        onClick={(event) => {
          if (submitting) event.preventDefault()
        }}
      >
        Guardar
      </Button>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  )
}

// Formulario de un título (alta y edición de bloques).
export function TitleForm({
  name,
  id,
  label,
  initial = '',
  submitting,
  onSubmit,
  onCancel,
}: FormProps<string> & { label: string; initial?: string }) {
  const [title, setTitle] = useState(initial)
  const [error, setError] = useState<string>()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    input.current?.focus()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const result = validateTitle(title)
    if (!result.ok) {
      setError(result.error)
      input.current?.focus()
      return
    }
    setError(undefined)
    const outcome = await onSubmit(result.value)
    if (outcome.status === 'failed' && outcome.failure.fields.title) {
      setError(outcome.failure.fields.title)
      input.current?.focus()
    }
  }

  return (
    <form
      noValidate
      aria-label={name}
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-title`}>{label}</Label>
        <Input
          ref={input}
          id={`${id}-title`}
          value={title}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-title-error` : undefined}
          onChange={(event) => {
            setTitle(event.target.value)
            setError(undefined)
          }}
        />
        <FieldError id={`${id}-title-error`} error={error} />
      </div>
      <Actions submitting={submitting} onCancel={onCancel} />
    </form>
  )
}

// Formulario de una lección: título y descripción opcional.
export function LessonForm({
  name,
  id,
  initial,
  submitting,
  onSubmit,
  onCancel,
}: FormProps<LessonInput> & { initial?: LessonInput }) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [errors, setErrors] = useState<{
    title?: string
    description?: string
  }>({})
  const titleInput = useRef<HTMLInputElement>(null)
  const descriptionInput = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    titleInput.current?.focus()
  }, [])

  function focusFirst(found: { title?: string; description?: string }) {
    if (found.title) titleInput.current?.focus()
    else if (found.description) descriptionInput.current?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const checkedTitle = validateTitle(title)
    const checkedDescription = validateDescription(description)
    const found = {
      ...(checkedTitle.ok ? {} : { title: checkedTitle.error }),
      ...(checkedDescription.ok
        ? {}
        : { description: checkedDescription.error }),
    }
    if (!checkedTitle.ok || !checkedDescription.ok) {
      setErrors(found)
      focusFirst(found)
      return
    }
    setErrors({})
    const outcome = await onSubmit({
      title: checkedTitle.value,
      description: checkedDescription.value,
    })
    if (
      outcome.status === 'failed' &&
      Object.keys(outcome.failure.fields).length
    ) {
      setErrors(outcome.failure.fields)
      focusFirst(outcome.failure.fields)
    }
  }

  return (
    <form
      noValidate
      aria-label={name}
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-title`}>Título de la lección</Label>
        <Input
          ref={titleInput}
          id={`${id}-title`}
          value={title}
          autoComplete="off"
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          onChange={(event) => {
            setTitle(event.target.value)
            setErrors((current) => ({ ...current, title: undefined }))
          }}
        />
        <FieldError id={`${id}-title-error`} error={errors.title} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-description`}>
          Descripción de la lección{' '}
          <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>
        <Textarea
          ref={descriptionInput}
          id={`${id}-description`}
          value={description}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={
            errors.description ? `${id}-description-error` : undefined
          }
          onChange={(event) => {
            setDescription(event.target.value)
            setErrors((current) => ({ ...current, description: undefined }))
          }}
        />
        <FieldError id={`${id}-description-error`} error={errors.description} />
      </div>
      <Actions submitting={submitting} onCancel={onCancel} />
    </form>
  )
}
