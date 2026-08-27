import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Badges carry status, never decoration. On the storefront they appear only
 * where the state changes what the shopper can do — out of stock, a real
 * price reduction, an order status. Everything else is set as plain metadata.
 */
const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-sm px-1.5 py-0.5 text-[0.6875rem] font-medium leading-none w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none tabular-nums',
  {
    variants: {
      variant: {
        default: 'bg-[var(--ink)] text-[var(--paper)]',
        signal: 'bg-[var(--signal)] text-white dark:text-[var(--paper)]',
        secondary: 'bg-[var(--paper-sunk)] text-[var(--ink-2)]',
        destructive: 'bg-[var(--critical)] text-white',
        success: 'bg-[var(--positive)] text-white dark:text-[var(--paper)]',
        warning: 'bg-[var(--caution)] text-[var(--ink)]',
        outline: 'border border-[var(--rule-strong)] text-[var(--ink-2)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'span'

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
