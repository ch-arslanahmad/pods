import { ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"

interface PagerProps {
  page: number
  totalPages: number
  totalElements: number
  onPageChange: (page: number) => void
  disabled?: boolean
}

export function Pager({
  page,
  totalPages,
  totalElements,
  onPageChange,
  disabled = false,
}: PagerProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
      <Button
        variant="secondary"
        size="icon"
        onClick={() => onPageChange(page - 1)}
        disabled={disabled || page <= 1}
        title="Previous page"
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" />
      </Button>
      <span className="ds-mono text-xs text-text-muted">
        Page {page} of {totalPages} · {totalElements} total
      </span>
      <Button
        variant="secondary"
        size="icon"
        onClick={() => onPageChange(page + 1)}
        disabled={disabled || page >= totalPages}
        title="Next page"
        aria-label="Next page"
      >
        <ChevronRight className="size-4" />
      </Button>
    </div>
  )
}
