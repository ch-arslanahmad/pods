import { Pin, Tag } from "lucide-react"
import Markdown from "react-markdown"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { CategoryBadge } from "@/components/category-badge"
import { PodActionsMenu } from "@/components/pod-actions-menu"
import { ProjectBadge } from "@/components/project-badge"
import type { Pod } from "@/lib/types"

interface PodCardProps {
  pod: Pod
  multiSelectActive: boolean
  selected: boolean
  menuOpen: boolean
  onOpen: () => void
  onSelect: () => void
  onMenuOpenChange: (open: boolean) => void
  onTogglePin: () => void
  onDelete: () => void
}

export function PodCard({
  pod,
  multiSelectActive,
  selected,
  menuOpen,
  onOpen,
  onSelect,
  onMenuOpenChange,
  onTogglePin,
  onDelete,
}: PodCardProps) {
  return (
    <Card
      style={{
        borderColor: selected
          ? "var(--action-primary)"
          : "var(--border-subtle)",
      }}
      className="flex cursor-pointer flex-col justify-between gap-3 p-4 hover:border-[var(--action-primary)]"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {multiSelectActive && (
              <div onClick={(event) => event.stopPropagation()}>
                <Checkbox
                  checked={selected}
                  onCheckedChange={() => onSelect()}
                  aria-label={`Select ${pod.title}`}
                />
              </div>
            )}
            <CategoryBadge category={pod.category} />
            {pod.pinned && (
              <Pin
                className="size-3.5 shrink-0 text-action-primary"
                aria-label="Pinned"
              />
            )}
          </div>

          <PodActionsMenu
            podTitle={pod.title}
            pinned={pod.pinned}
            open={menuOpen}
            onOpenChange={onMenuOpenChange}
            onEdit={onOpen}
            onPin={onTogglePin}
            onDelete={onDelete}
          />
        </div>

        <button
          type="button"
          onClick={onOpen}
          className="flex w-full flex-col items-start gap-2.5 rounded-[7px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
        >
          <h3 className="ds-title text-base leading-snug text-text-default">
            {pod.title}
          </h3>
          <span className="ds-mono text-xs text-text-muted">ID: {pod.id}</span>
          <div className="line-clamp-2 text-xs leading-relaxed text-text-muted">
            <Markdown skipHtml disallowedElements={["img", "a"]} unwrapDisallowed>{pod.content}</Markdown>
          </div>

          {pod.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {pod.tags.map((tag) => (
                <Badge
                  key={tag}
                  style={{
                    backgroundColor: "var(--surface-raised)",
                    color: "var(--text-muted)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <Tag className="size-2.5" />
                  <span>{tag}</span>
                </Badge>
              ))}
            </div>
          )}
        </button>
      </div>

      <div
        style={{ borderColor: "var(--border-subtle)" }}
        className="flex items-center justify-between gap-2 border-t pt-2.5 text-[11px]"
      >
        {pod.project ? (
          <ProjectBadge project={pod.project} />
        ) : (
          <span />
        )}
        <span className="ds-mono text-text-muted">{pod.updatedLabel}</span>
      </div>
    </Card>
  )
}
