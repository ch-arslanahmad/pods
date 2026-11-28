"use client"

import * as React from "react"
import { cn } from "cn"
import { Checkbox as CheckboxPrimitive } from "radix-ui"
import { CheckSquareIcon, SquareIcon } from "lucide-react"

function Checkbox({
  className,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "group/checkbox inline-flex size-4 shrink-0 items-center justify-center border-0 bg-transparent p-0 text-text-muted transition-colors outline-none hover:opacity-80 focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:text-action-primary",
        className
      )}
      {...props}
    >
      <SquareIcon className="size-4 group-data-[state=checked]/checkbox:hidden" />
      <CheckSquareIcon className="hidden size-4 group-data-[state=checked]/checkbox:block" />
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
