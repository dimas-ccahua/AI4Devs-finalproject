import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

import { PageHeading } from '@/app/page-heading'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { createFormation, FORMATION_TYPES } from '@/lib/api/formations'

import { FORMATION_TYPE_LABELS } from './formation-types'
import { toSaveFailure } from './server-errors'
import {
  FIELD_ORDER,
  validateFormation,
  type FormErrors,
  type FormField,
  type FormValues,
} from './validate-formation'

const EMPTY: FormValues = {
  name: '',
  type: '',
  category: '',
  institution: '',
  url: '',
}

type FocusTarget = FormField | 'notice'

function RequiredMark({ required }: { required: boolean }) {
  return (
    <span className="text-muted-foreground font-normal">
      ({required ? 'obligatorio' : 'opcional'})
    </span>
  )
}

export function NewFormationPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>(EMPTY)
  const [errors, setErrors] = useState<FormErrors>({})
  const [notice, setNotice] = useState<{
    text: string
    uncertain: boolean
  } | null>(null)
  const [pending, setPending] = useState(false)
  // Evita un segundo envío antes de que se renderice el botón deshabilitado.
  const sending = useRef(false)
  // Tras salir del formulario, la respuesta tardía no cambia nada (D9).
  const mounted = useRef(false)
  const [focusRequest, setFocusRequest] = useState<{
    target: FocusTarget
  } | null>(null)

  const noticeRef = useRef<HTMLDivElement>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // El foco se mueve tras renderizar el cambio de estado que lo motiva.
  useEffect(() => {
    if (!focusRequest) return
    const element =
      focusRequest.target === 'notice'
        ? noticeRef.current
        : document.getElementById(`field-${focusRequest.target}`)
    element?.focus()
  }, [focusRequest])

  // Un botón deshabilitado pierde el foco: pasa al estado «Guardando».
  useEffect(() => {
    if (pending) statusRef.current?.focus()
  }, [pending])

  function setValue(field: FormField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function fail(
    fields: FormErrors,
    notice: { text: string; uncertain: boolean } | null,
  ) {
    setErrors(fields)
    setNotice(notice)
    const first = FIELD_ORDER.find((field) => fields[field])
    setFocusRequest({ target: first ?? 'notice' })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending.current) return

    const result = validateFormation(values)
    if (!result.ok) {
      fail(result.errors, null)
      return
    }

    sending.current = true
    setErrors({})
    setNotice(null)
    setPending(true)
    try {
      await createFormation(result.body)
      if (!mounted.current) return
      // Reemplaza la entrada: «atrás» no vuelve al formulario enviado.
      navigate('/', { replace: true })
    } catch (error) {
      if (!mounted.current) return
      const failure = toSaveFailure(error)
      setPending(false)
      fail(
        failure.fields,
        failure.general
          ? { text: failure.general, uncertain: failure.uncertain }
          : null,
      )
    } finally {
      sending.current = false
    }
  }

  function field(name: FormField) {
    const error = errors[name]
    return {
      id: `field-${name}`,
      'aria-invalid': error ? (true as const) : undefined,
      'aria-describedby': error ? `field-${name}-error` : undefined,
    }
  }

  function fieldError(name: FormField) {
    const error = errors[name]
    return error ? (
      <p id={`field-${name}-error`} className="text-destructive text-sm">
        {error}
      </p>
    ) : null
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading>Añadir formación</PageHeading>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="field-name">
            Nombre <RequiredMark required />
          </Label>
          <Input
            {...field('name')}
            value={values.name}
            onChange={(event) => setValue('name', event.target.value)}
            autoComplete="off"
          />
          {fieldError('name')}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="field-type">
            Tipo de formación <RequiredMark required />
          </Label>
          <NativeSelect
            {...field('type')}
            value={values.type}
            onChange={(event) => setValue('type', event.target.value)}
          >
            <NativeSelectOption value="">Selecciona un tipo</NativeSelectOption>
            {FORMATION_TYPES.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {FORMATION_TYPE_LABELS[type]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {fieldError('type')}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="field-category">
            Categoría temática <RequiredMark required={false} />
          </Label>
          <Input
            {...field('category')}
            value={values.category}
            onChange={(event) => setValue('category', event.target.value)}
            autoComplete="off"
          />
          {fieldError('category')}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="field-institution">
            Institución o plataforma <RequiredMark required={false} />
          </Label>
          <Input
            {...field('institution')}
            value={values.institution}
            onChange={(event) => setValue('institution', event.target.value)}
            autoComplete="off"
          />
          {fieldError('institution')}
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="field-url">
            URL <RequiredMark required={false} />
          </Label>
          {/* `type="text"`: un campo `url` normalizaría el valor antes de validarlo. */}
          <Input
            {...field('url')}
            type="text"
            inputMode="url"
            value={values.url}
            onChange={(event) => setValue('url', event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          {fieldError('url')}
        </div>

        {notice && (
          <div
            ref={noticeRef}
            role="alert"
            tabIndex={-1}
            className="border-destructive flex flex-col items-start gap-2 rounded-lg border p-4 outline-none"
          >
            <p>{notice.text}</p>
            {notice.uncertain && (
              <a
                className="underline underline-offset-4"
                href="/"
                target="_blank"
                rel="noopener noreferrer"
              >
                Consultar Mis formaciones (se abre en una pestaña nueva)
              </a>
            )}
          </div>
        )}

        {pending && (
          <p
            ref={statusRef}
            role="status"
            tabIndex={-1}
            className="text-muted-foreground text-sm outline-none"
          >
            Guardando… Si sales ahora, la formación puede guardarse igualmente.
          </p>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={pending}>
            Guardar
          </Button>
          <Button type="button" variant="outline" onClick={() => navigate('/')}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  )
}
