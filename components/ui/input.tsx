import * as React from 'react'

import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'file:text-foreground placeholder:text-[var(--ink-3)] flex h-11 w-full min-w-0 rounded-sm border border-[var(--rule)] bg-transparent px-3.5 py-1 text-base outline-none transition-[border-color] duration-[var(--dur-fast)] ease-[var(--ease-out)] file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-40 md:text-sm',
        'hover:border-[var(--rule-strong)] focus-visible:border-[var(--signal)] focus-visible:outline-none',
        'aria-invalid:border-[var(--critical)]',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
