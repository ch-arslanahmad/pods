import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface SelectFieldProps {
  value: string
  onValueChange: (value: string) => void
  options: { value: string; label: string }[]
  id?: string
  ariaLabel?: string
  className?: string
}

export function SelectField({
  value,
  onValueChange,
  options,
  id,
  ariaLabel,
  className,
}: SelectFieldProps) {
  return (
    <Select
      value={value}
      items={options}
      onValueChange={(nextValue) => {
        if (nextValue !== null) onValueChange(nextValue)
      }}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
