import {
  ArrowRight,
  Clock,
  FileText,
  Folder,
  Layers,
  Sparkles,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { CategoryBadge } from "@/components/category-badge"
import { ProjectBadge } from "@/components/project-badge"
import {
  PROJECTS,
  PROJECT_DESCRIPTIONS,
} from "@/lib/constants"
import type { Pod } from "@/lib/types"

const neutralBadgeStyle = {
  backgroundColor: "var(--surface-raised)",
  color: "var(--text-default)",
  borderColor: "var(--border-subtle)",
}

interface OverviewPageProps {
  pods: Pod[]
  quickIdeasCount: number
  recentNotesCount: number
  onOpenPod: (pod: Pod) => void
  onDrillProject: (project: string) => void
  onAllProjects: () => void
}

export function OverviewPage({
  pods,
  quickIdeasCount,
  recentNotesCount,
  onOpenPod,
  onDrillProject,
  onAllProjects,
}: OverviewPageProps) {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
          Overview
        </h1>
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          Workspace summary, project repositories, and recent pod updates.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">
              Total Pods
            </span>
            <FileText className="size-4 text-action-primary" />
          </div>
          <div className="ds-title mt-2 text-2xl">{pods.length}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">
              Projects
            </span>
            <Layers className="size-4 text-accent-secondary" />
          </div>
          <div className="ds-title mt-2 text-2xl">{PROJECTS.length}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">
              Quick Ideas
            </span>
            <Sparkles className="size-4 text-accent-opt1" />
          </div>
          <div className="ds-title mt-2 text-2xl">{quickIdeasCount}</div>
          <p className="mt-1.5 text-[11px] leading-snug text-text-muted">
            Early concepts and experiments ready to shape into specs or tasks.
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-text-muted">
              Recent Notes
            </span>
            <Clock className="size-4 text-accent-opt2" />
          </div>
          <div className="ds-title mt-2 text-2xl">{recentNotesCount}</div>
          <p className="mt-1.5 text-[11px] leading-snug text-text-muted">
            Learning takeaways and reference lookups for fast recall across
            builds.
          </p>
        </Card>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="ds-title text-lg text-text-default">Projects</h2>
          <button
            type="button"
            onClick={onAllProjects}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-action-primary hover:underline"
          >
            <span>All projects</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROJECTS.map((project) => {
            const count = pods.filter((pod) => pod.project === project).length

            return (
              <Card
                key={project}
                onClick={() => onDrillProject(project)}
                className="flex cursor-pointer flex-col justify-between gap-3 p-4 hover:border-[var(--action-primary)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Folder className="size-4 shrink-0 text-action-primary" />
                    <span className="ds-mono truncate text-xs font-semibold">
                      {project}
                    </span>
                  </div>
                  <Badge style={neutralBadgeStyle}>{count}</Badge>
                </div>
                <p className="line-clamp-2 text-xs leading-relaxed text-text-muted">
                  {PROJECT_DESCRIPTIONS[project]}
                </p>
              </Card>
            )
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="ds-title text-lg text-text-default">Recent Pods</h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pods.slice(0, 4).map((pod) => (
              <TableRow
                key={pod.id}
                onClick={() => onOpenPod(pod)}
                className="cursor-pointer"
              >
                <TableCell className="font-medium">{pod.title}</TableCell>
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
                <TableCell className="ds-mono text-[11px] whitespace-nowrap text-text-muted">
                  {pod.updatedLabel}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Badge
                    style={{
                      backgroundColor: "var(--surface-raised)",
                      color: "var(--text-muted)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {pod.lastAction || "Edited"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}
