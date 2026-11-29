import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/* Styling comes from .banner and its modifiers in src/css/components.css.
   The title/description are h3/p because the design system styles those
   elements directly inside a banner. */
const alertVariants = cva("banner", {
  variants: {
    variant: {
      default: "",
      info: "banner--info",
      success: "banner--success",
      error: "banner--error",
      caution: "banner--caution",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function Alert({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"article"> & VariantProps<typeof alertVariants>) {
  return (
    <article
      data-slot="alert"
      data-variant={variant}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 data-slot="alert-title" className={cn(className)} {...props} />
}

function AlertDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="alert-description" className={cn(className)} {...props} />
}

export { Alert, AlertTitle, AlertDescription, alertVariants }
