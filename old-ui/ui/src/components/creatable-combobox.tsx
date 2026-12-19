import { useCallback, useMemo, useState } from "react"
import { Plus } from "lucide-react"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

interface CreatableComboboxProps {
  value: string
  onValueChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  ariaLabel?: string
  id?: string
  className?: string
  emptyLabel?: string
  showClear?: boolean
}

export function CreatableCombobox({
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  ariaLabel,
  id,
  className,
  emptyLabel = "No results",
  showClear = true,
}: CreatableComboboxProps) {
  const [inputValue, setInputValue] = useState("")
  const optionsJson = JSON.stringify(options)
  const normalized = useMemo(
    () => JSON.parse(optionsJson) as { value: string; label: string }[],
    [optionsJson]
  )
  const typed = inputValue.trim()
  const canCreate =
    typed.length > 0 &&
    !normalized.some(
      (option) =>
        option.value === typed || option.label.toLowerCase() === typed.toLowerCase()
    )
  const itemValues = useMemo(
    () => [...normalized.map((option) => option.value), ...(canCreate ? [typed] : [])],
    [canCreate, normalized, typed]
  )
  const labelFor = useCallback(
    (item: string) =>
      canCreate && item === typed && item !== value
        ? `Create “${item}”`
        : (normalized.find((option) => option.value === item)?.label ?? item),
    [canCreate, normalized, typed, value]
  )

  return (
    <Combobox
      items={itemValues}
      value={value || null}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next)
      }}
      onInputValueChange={setInputValue}
      itemToStringLabel={labelFor}
      itemToStringValue={(item: string) => item}
      autoHighlight
    >
      <ComboboxInput
        id={id}
        aria-label={ariaLabel}
        placeholder={placeholder}
        className={className}
        showClear={showClear}
      />
      <ComboboxContent>
        <ComboboxEmpty>{emptyLabel}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {canCreate && item === typed && (
                <Plus className="size-3.5 text-action-primary" />
              )}
              {labelFor(item)}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
