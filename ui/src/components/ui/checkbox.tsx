"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "cn"
import { CheckSquareIcon, SquareIcon } from "lucide-react"

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "group/checkbox inline-flex size-4 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-text-muted transition-colors outline-none hover:opacity-80 focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50 data-checked:text-action-primary",
        className
      )}
      {...props}
    >
      <SquareIcon className="size-4 group-data-checked/checkbox:hidden" />
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="hidden text-current group-data-checked/checkbox:block"
      >
        <CheckSquareIcon className="size-4" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
