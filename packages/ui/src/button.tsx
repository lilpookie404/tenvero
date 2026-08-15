import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from './utils'

export const buttonVariants = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-md border text-sm font-semibold tracking-[-0.01em] transition-[background-color,color,border-color,transform] outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 active:translate-y-px disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-primary bg-primary px-4 text-primary-foreground hover:bg-primary/90',
        outline: 'border-border bg-background px-4 text-foreground hover:border-primary/50',
        quiet: 'border-transparent bg-transparent px-2 text-foreground hover:bg-muted',
      },
      size: {
        default: 'h-10',
        sm: 'h-8 min-h-8 px-3 text-xs',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export function Button({
  asChild = false,
  className,
  size,
  variant,
  ...props
}: ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Component = asChild ? Slot.Root : 'button'
  return (
    <Component
      className={cn(buttonVariants({ className, size, variant }))}
      data-slot="button"
      {...props}
    />
  )
}
