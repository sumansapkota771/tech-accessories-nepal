import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

/**
 * Catalogue buttons. Squared, shadowless, and separated from the page by fill
 * or a hairline — never by elevation.
 *
 * `default` is ink: the site's ordinary primary action.
 * `signal` is the brand purple, reserved for the commerce commitments —
 * add to cart, buy now, place order — so the purple always means "this is the
 * thing you came to do".
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm text-[0.8125rem] font-medium tracking-[-0.005em] disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--signal)] aria-invalid:outline-[var(--critical)] transition-[background-color,color,border-color,opacity] duration-[var(--dur-fast)] ease-[var(--ease-out)] active:translate-y-px",
  {
    variants: {
      variant: {
        default: 'bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--ink-2)]',
        signal:
          'bg-[var(--signal)] text-white hover:brightness-110 dark:text-[var(--paper)]',
        destructive:
          'bg-[var(--critical)] text-white hover:brightness-110',
        outline:
          'border border-[var(--rule-strong)] bg-transparent text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--paper-sunk)]',
        secondary:
          'bg-[var(--paper-sunk)] text-[var(--ink)] hover:bg-[var(--rule)]',
        ghost:
          'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--paper-sunk)]',
        link: 'text-[var(--ink)] underline underline-offset-4 decoration-[var(--rule-strong)] hover:decoration-[var(--signal)]',
      },
      size: {
        default: 'h-10 px-5 has-[>svg]:px-4',
        sm: 'h-8 px-3.5 text-[0.75rem] gap-1.5 has-[>svg]:px-3',
        lg: 'h-12 px-7 text-[0.875rem] has-[>svg]:px-6',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

const Button = React.forwardRef<
  HTMLButtonElement,
  React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
      asChild?: boolean
    }
>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : 'button'

  return (
    <Comp
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
})
Button.displayName = 'Button'

export { Button, buttonVariants }
