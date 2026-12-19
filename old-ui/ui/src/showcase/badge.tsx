import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/* Official shadcn Base UI badge specification:
   https://ui.shadcn.com/docs/components/base/badge
   Clean rounded pill without dot/circle, using token-backed palette colors. */
const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-semibold w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none transition-colors select-none",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground",
        outline:
          "text-foreground border-border bg-transparent",
        good:
          "border-transparent bg-[var(--accent-secondary)] text-[var(--action-secondary-ink)]",
        warn:
          "border-transparent bg-[var(--accent-opt1)] text-[var(--text-on-opt1)]",
        bad:
          "border-transparent bg-[var(--accent-pop)] text-[var(--action-destructive-ink)]",
        info:
          "border-transparent bg-[var(--action-primary)] text-[var(--text-on-accent)]",
        /* Role variants: colour jobs, not states. Every palette repaints them,
           so a badge can name a supporting group without implying "good/warn". */
        support:
          "border-transparent bg-[var(--accent-secondary)] text-[var(--action-secondary-ink)]",
        note:
          "border-transparent bg-[var(--accent-opt1)] text-[var(--text-on-opt1)]",
        supportOutline:
          "border-[var(--accent-secondary-ink)] bg-transparent text-[var(--accent-secondary-ink-soft)]",
        noteOutline:
          "border-[var(--accent-opt1-ink)] bg-transparent text-[var(--accent-opt1-ink)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
