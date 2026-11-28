import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "group/badge ds-mono inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-[9999px] border px-2.5 py-0.5 text-[11px] leading-tight font-medium whitespace-nowrap select-none [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "border-border-subtle bg-surface-raised text-text-default",
        secondary: "border-border-subtle bg-surface-raised text-text-default",
        destructive: "border-danger-edge bg-destructive text-white",
        outline: "border-border-subtle bg-surface-raised text-text-default",
        ghost: "border-transparent bg-transparent text-text-muted",
        link: "border-transparent bg-transparent text-action-primary",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
)

function Badge({
  className,
  variant = "secondary",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
