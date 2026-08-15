import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'
import { cn } from './utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.12em]',
  {
    variants: {
      tone: {
        neutral: 'border-border bg-muted text-muted-foreground',
        ready: 'border-primary/30 bg-primary/8 text-primary',
        degraded: 'border-destructive/30 bg-destructive/8 text-destructive',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

export function Badge({
  className,
  tone,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ className, tone }))} data-slot="badge" {...props} />
}
