import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "@/lib/utils"

/* Styling comes from .toggle and .toggle-thumb in src/css/components.css.
   The switch keeps aria-checked in sync, which is what the CSS reads. */
function Switch({
  className,
  ...props
}: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn("toggle", className)}
      {...props}
    >
      <SwitchPrimitive.Thumb data-slot="switch-thumb" className="toggle-thumb" />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
