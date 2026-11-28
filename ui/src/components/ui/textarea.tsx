import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex w-full rounded-[7px] border border-border-subtle bg-surface-sunken px-3 py-2 text-xs leading-relaxed text-text-default transition-colors outline-none placeholder:text-text-muted focus-visible:border-action-primary focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-55 aria-invalid:border-destructive aria-invalid:ring-0",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
