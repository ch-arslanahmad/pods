import { Pin } from "lucide-react"

import { Checkbox } from "@/components/ui/checkbox"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CategoryBadge } from "@/components/category-badge"
import { PodActionsMenu } from "@/components/pod-actions-menu"
import { ProjectBadge } from "@/components/project-badge"
import type { Pod } from "@/lib/types"

interface PodTableProps {
  pods: Pod[]
  multiSelectActive: boolean
  selectedPodIds: string[]
  allVisibleSelected: boolean
  openMenuPodId: string | null
  onOpenPod: (pod: Pod) => void
  onToggleSelect: (id: string) => void
  onToggleAll: () => void
  onMenuOpenChange: (id: string, open: boolean) => void
  onTogglePin: (id: string) => void
  onDelete: (id: string) => void
}

export function PodTable({
  pods,
  multiSelectActive,
  selectedPodIds,
  allVisibleSelected,
  openMenuPodId,
  onOpenPod,
  onToggleSelect,
  onToggleAll,
  onMenuOpenChange,
  onTogglePin,
  onDelete,
}: PodTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {multiSelectActive && (
            <TableHead className="w-10">
              <Checkbox
                checked={allVisibleSelected}
                onCheckedChange={() => onToggleAll()}
                aria-label="Select all rows"
              />
            </TableHead>
          )}
          <TableHead>ID</TableHead>
          <TableHead>Title</TableHead>
          <TableHead>Category</TableHead>
          <TableHead>Project</TableHead>
          <TableHead>Updated</TableHead>
          <TableHead className="w-10" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {pods.map((pod) => {
          const isSelected = selectedPodIds.includes(pod.id)

          return (
            <TableRow
              key={pod.id}
              onClick={() => onOpenPod(pod)}
              data-state={isSelected ? "selected" : undefined}
              className="cursor-pointer"
            >
              {multiSelectActive && (
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => onToggleSelect(pod.id)}
                    aria-label={`Select ${pod.title}`}
                  />
                </TableCell>
              )}
              <TableCell className="ds-mono">{pod.id}</TableCell>
              <TableCell className="font-medium">
                <div className="flex items-center gap-2">
                  {pod.pinned && (
                    <Pin className="size-3.5 shrink-0 text-action-primary" />
                  )}
                  <span>{pod.title}</span>
                </div>
              </TableCell>
              <TableCell>
                <CategoryBadge category={pod.category} />
              </TableCell>
              <TableCell>
                {pod.project ? (
                  <ProjectBadge project={pod.project} />
                ) : (
                  <span className="text-text-muted">—</span>
                )}
              </TableCell>
              <TableCell className="ds-mono text-[11px] text-text-muted whitespace-nowrap">
                {pod.updatedLabel}
              </TableCell>
              <TableCell
                className="text-right whitespace-nowrap"
                onClick={(event) => event.stopPropagation()}
              >
                <PodActionsMenu
                  podTitle={pod.title}
                  pinned={pod.pinned}
                  open={openMenuPodId === pod.id}
                  onOpenChange={(open) => onMenuOpenChange(pod.id, open)}
                  onEdit={() => onOpenPod(pod)}
                  onPin={() => onTogglePin(pod.id)}
                  onDelete={() => onDelete(pod.id)}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
