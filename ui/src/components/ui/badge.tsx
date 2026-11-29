import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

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
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
