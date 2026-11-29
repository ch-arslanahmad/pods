import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[7px] border text-xs font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-100 outline-none active:translate-y-px active:shadow-none active:brightness-95 disabled:cursor-not-allowed disabled:border-border-subtle disabled:bg-surface-raised disabled:text-text-disabled disabled:opacity-55 disabled:shadow-none disabled:hover:opacity-55 disabled:active:translate-y-0 disabled:active:brightness-100 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
  {
    variants: {
      variant: {
        default:
          "border-primary-edge bg-action-primary text-action-primary-ink shadow-elevation-1 hover:opacity-95",
        primary:
          "border-primary-edge bg-action-primary text-action-primary-ink shadow-elevation-1 hover:opacity-95",
        secondary:
          "border-border-subtle bg-surface-card text-text-default hover:opacity-95",
        outline:
          "border-border-subtle bg-surface-card text-text-default hover:opacity-95",
        ghost:
          "border-transparent bg-transparent text-text-muted hover:opacity-95",
        destructive:
          "border-danger-edge bg-destructive text-destructive-foreground shadow-elevation-1 hover:opacity-95",
        link:
          "border-transparent bg-transparent text-action-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-1.5 px-3.5",
        xs: "h-7 gap-1 px-2 text-[11px] [&_svg]:size-3.5",
        sm: "h-8 gap-1.5 px-2.5 [&_svg]:size-3.5",
        lg: "h-10 gap-1.5 px-4",
        icon: "size-8 p-0",
        "icon-xs": "size-6 p-0 [&_svg]:size-3.5",
        "icon-sm": "size-8 p-0",
        "icon-lg": "size-9 p-0",
        none: "",
      },
      motion: {
        push: "",
        still: "",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "secondary",
  size = "default",
  motion = "push",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, motion, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
