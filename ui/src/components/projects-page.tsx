import { Folder, Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Pager } from "@/components/pager"
import type { Pod } from "@/lib/types"

interface ProjectsPageProps {
  pods: Pod[]
  projects: string[]
  totalProjects: number
  loading: boolean
  searchQuery: string
  onSearchChange: (value: string) => void
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  onDrillProject: (project: string) => void
  onCreatePod: () => void
}

export function ProjectsPage({
  pods,
  projects,
  totalProjects,
  loading,
  searchQuery,
  onSearchChange,
  page,
  totalPages,
  onPageChange,
  onDrillProject,
  onCreatePod,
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
        <Card className="flex flex-col items-center gap-2 p-8 text-center">
          <Folder className="size-5 text-text-muted" />
          <p className="text-sm font-medium text-text-default">
            {loading
              ? "Loading projects…"
              : searchQuery
                ? "No projects match your search"
                : "No projects yet"}
          </p>
          {!loading && (searchQuery ? (
            <Button variant="secondary" size="sm" onClick={() => onSearchChange("")}>
              Clear search
            </Button>
          ) : (
            <>
              <p className="max-w-sm text-xs text-text-muted">
                Projects appear here when you assign them to a pod.
              </p>
              <Button variant="primary" size="sm" onClick={onCreatePod}>
                Create a pod
              </Button>
            </>
          ))}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const count = pods.filter((pod) => pod.project === project).length

            return (
              <Card key={project} className="p-0 transition-colors hover:border-[var(--action-primary)]">
                <button
                  type="button"
                  onClick={() => onDrillProject(project)}
                  className="flex w-full items-center justify-between gap-3 rounded-[12px] p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Folder className="size-4 shrink-0 text-action-primary" />
                    <span className="ds-title truncate text-base leading-snug text-text-default">
                      {project}
                    </span>
                  </span>
                  <Badge
                    style={{
                      backgroundColor: "var(--surface-raised)",
                      color: "var(--text-default)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    {count} pods
                  </Badge>
                </button>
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
