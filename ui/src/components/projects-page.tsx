import { Folder } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { PROJECT_DESCRIPTION_PLACEHOLDER } from "@/lib/constants"
import type { Pod } from "@/lib/types"

interface ProjectsPageProps {
  pods: Pod[]
  projects: string[]
  onDrillProject: (project: string) => void
}

export function ProjectsPage({
  pods,
  projects,
  onDrillProject,
}: ProjectsPageProps) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
          Projects
        </h1>
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          Select a project to filter and manage its pods.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => {
          const count = pods.filter((pod) => pod.project === project).length

          return (
            <Card
              key={project}
              onClick={() => onDrillProject(project)}
              className="flex cursor-pointer flex-col gap-3 p-5 hover:border-[var(--action-primary)]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Folder className="size-4 text-action-primary" />
                    <span className="ds-mono text-sm font-semibold">
                      {project}
                    </span>
                  </div>
                  <Badge
                    style={{
                      backgroundColor: "var(--surface-raised)",
                      color: "var(--text-default)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {count} pods
                  </Badge>
                </div>
                <p className="line-clamp-2 text-[11px] leading-relaxed font-sans text-text-muted">
                  {PROJECT_DESCRIPTION_PLACEHOLDER}
                </p>
              </div>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
