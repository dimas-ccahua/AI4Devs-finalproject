import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

// Encabezado de cada vista. `tabIndex={-1}` permite llevarle el foco con código
// al cambiar de vista, sin añadirlo al orden del tabulador.
export function PageHeading({ className, ...props }: ComponentProps<'h1'>) {
  return (
    <h1
      tabIndex={-1}
      className={cn('text-2xl font-semibold outline-none', className)}
      {...props}
    />
  )
}
