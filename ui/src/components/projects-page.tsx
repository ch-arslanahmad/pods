import { Folder, Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Pager } from "@/components/pager"
import { PROJECT_DESCRIPTION_PLACEHOLDER } from "@/lib/constants"
import type { Pod } from "@/lib/types"

interface ProjectsPageProps {
  pods: Pod[]
  projects: string[]
  totalProjects: number
  searchQuery: string
  onSearchChange: (value: string) => void
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  onDrillProject: (project: string) => void
}

export function ProjectsPage({
  pods,
  projects,
  totalProjects,
  searchQuery,
  onSearchChange,
  page,
  totalPages,
  onPageChange,
  onDrillProject,
}: ProjectsPageProps) {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
            Projects
          </h1>
          <Badge
            style={{
              backgroundColor: "var(--surface-raised)",
              color: "var(--text-muted)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {totalProjects}
          </Badge>
        </div>
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          Select a project to filter and manage its pods.
        </p>
      </div>

      <Card className="p-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted" />
          <Input
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="pl-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear project search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-text-muted hover:text-text-default"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </Card>

      {projects.length === 0 ? (
        <Card className="space-y-3 p-8 text-center">
          <p className="text-xs font-medium text-text-muted">
            No projects match your search.
          </p>
        </Card>
      ) : (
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
                      <span className="ds-title text-base leading-snug text-text-default">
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
                  <p className="line-clamp-2 text-xs leading-relaxed text-text-muted">
                    {PROJECT_DESCRIPTION_PLACEHOLDER}
                  </p>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {totalProjects > 0 && (
        <Pager
          page={page}
          totalPages={totalPages}
          totalElements={totalProjects}
          onPageChange={onPageChange}
        />
      )}
    </section>
  )
}
