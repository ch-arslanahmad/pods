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

const NO_PROJECT = "__no_project__"

interface ProjectComboboxProps {
  value: string
  onValueChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  ariaLabel?: string
  id?: string
  className?: string
  allowCreate?: boolean
}

export function ProjectCombobox({
  value,
  onValueChange,
  options,
  placeholder = "Select a project",
  ariaLabel,
  id,
  className,
  allowCreate = true,
}: ProjectComboboxProps) {
  const [inputValue, setInputValue] = useState("")
  const optionsJson = JSON.stringify(options)
  const normalized = useMemo(
    () =>
      (JSON.parse(optionsJson) as { value: string; label: string }[]).map(
        (option) => ({
          ...option,
          value: option.value || NO_PROJECT,
        })
      ),
    [optionsJson]
  )
  const hasNoProject = normalized.some((option) => option.value === NO_PROJECT)
  const typed = inputValue.trim()
  const canCreate =
    allowCreate &&
    typed.length > 0 &&
    !normalized.some(
      (option) =>
        option.value === typed || option.label.toLowerCase() === typed.toLowerCase()
    )
  const itemValues = useMemo(
    () => [
      ...normalized.map((option) => option.value),
      ...(canCreate ? [typed] : []),
    ],
    [canCreate, normalized, typed]
  )
  const labelFor = useCallback(
    (item: string) =>
      canCreate && item === typed && item !== value
        ? `Create “${item}”`
        : (normalized.find((option) => option.value === item)?.label ?? item),
    [canCreate, normalized, typed, value]
  )
  const valueForItem = useCallback((item: string) => item, [])

  return (
    <Combobox
      items={itemValues}
      value={value || (hasNoProject ? NO_PROJECT : null)}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next === NO_PROJECT ? "" : next)
      }}
      onInputValueChange={(next) => setInputValue(next)}
      itemToStringLabel={labelFor}
      itemToStringValue={valueForItem}
      autoHighlight
    >
      <ComboboxInput
        id={id}
        aria-label={ariaLabel}
        placeholder={placeholder}
        className={className}
        showClear
      />
      <ComboboxContent>
        <ComboboxEmpty>No projects found</ComboboxEmpty>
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
