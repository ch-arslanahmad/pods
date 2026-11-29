import { Edit3, MoreVertical, Pin, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface PodActionsMenuProps {
  podTitle: string
  pinned: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
  onEdit: () => void
  onPin: () => void
  onDelete: () => void
}

export function PodActionsMenu({
  podTitle,
  pinned,
  open,
  onOpenChange,
  onEdit,
  onPin,
  onDelete,
}: PodActionsMenuProps) {
  return (
    <div onClick={(event) => event.stopPropagation()}>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              className="size-7 p-0 text-text-muted"
              aria-label={`Actions for ${podTitle}`}
            />
          }
        >
          <MoreVertical className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-36">
          <DropdownMenuItem onClick={onEdit}>
            <Edit3 className="size-3.5" />
            <span>Edit</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onPin}>
            <Pin className="size-3.5" />
            <span>{pinned ? "Unpin" : "Pin"}</span>
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2 className="size-3.5" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
