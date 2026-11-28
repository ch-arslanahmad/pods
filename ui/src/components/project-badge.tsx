import { Folder } from "lucide-react"

import { Badge } from "@/components/ui/badge"

const neutralStyle = {
  backgroundColor: "var(--surface-raised)",
  color: "var(--text-default)",
  borderColor: "var(--border-subtle)",
}

export function ProjectBadge({ project }: { project: string }) {
  return (
    <Badge style={neutralStyle}>
      <Folder className="size-3 text-text-muted" />
      <span>{project}</span>
    </Badge>
  )
}
