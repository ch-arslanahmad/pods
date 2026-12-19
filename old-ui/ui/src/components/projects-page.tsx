import { useEffect, useRef, useState } from "react"
import { Folder, Pencil, Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Pager } from "@/components/pager"

interface ProjectsPageProps {
  projects: string[]
  counts: Record<string, number>
  onSaveProject: (name: string, oldName?: string) => Promise<boolean>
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
  projects,
  counts,
  onSaveProject,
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
  const [name, setName] = useState("")
  const [editing, setEditing] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)
  
  // Track which project save is in progress to handle race conditions
  const [savingProject, setSavingProject] = useState<string | null>(null)
  
  useEffect(() => {
    if (editing !== null) renameInputRef.current?.focus({ preventScroll: true })
  }, [editing])
  
  const exitEditMode = () => {
    setName("")
    setEditing(null)
    setBusy(false)
    setSavingProject(null)
    setError(null)
  }
  
  const saveRename = async (oldName: string) => {
    const nextName = name.trim()
    
    // Prevent if already busy or no changes or empty
    if (busy && savingProject !== oldName) return
    if (!nextName || nextName === oldName) {
      exitEditMode()
      return
    }
    
    // Prevent duplicate names
    if (projects.some(p => p.toLowerCase() === nextName.toLowerCase() && p !== oldName)) {
      setError("A project with this name already exists")
      setName(oldName)
      return
    }
    setError(null)
    
    setBusy(true)
    setSavingProject(oldName)
    try {
      const success = await onSaveProject(nextName, oldName)
      if (success) {
        exitEditMode()
      } else {
        // On failure, keep in edit mode but restore old name
        setName(oldName)
        setBusy(false)
        setSavingProject(null)
      }
    } catch (error) {
      // On error, restore old name and exit
      setName(oldName)
      exitEditMode()
    }
  }
  return (
    <section className="flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between gap-3">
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
                Assign a pod to a project to get started, or create a new pod.
              </p>
              <Button variant="primary" size="sm" onClick={onCreatePod}>
                Create a pod
              </Button>
            </>
          ))}
        </Card>
      ) : (
        <div className="grid w-full grid-cols-1 justify-items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const count = counts[project] ?? 0

            return (
              <Card
                key={project}
                className="min-h-28 w-full rounded-[12px] p-0 transition-colors hover:border-[var(--action-primary)]"
              >
                <div className="flex min-h-28 items-start gap-2 p-3">
                  <Folder className="mt-0.5 size-4 shrink-0 text-action-primary" />
                  <div className="min-w-0 flex-1">
                    {editing === project ? (
                      <>
                        <input
                          ref={renameInputRef}
                          type="text"
                          aria-label={`Rename ${project}`}
                          value={name}
                          disabled={busy}
                          onChange={(event) => setName(event.target.value)}
                          onBlur={() => {
                            // Only save if we were actually editing this project
                            if (editing === project) {
                              void saveRename(project)
                            }
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault()
                              event.currentTarget.blur()
                            }
                            if (event.key === "Escape") {
                              event.preventDefault()
                              setName(project)
                              exitEditMode()
                            }
                          }}
                          style={{
                            border: error ? "1px solid var(--state-error)" : "none",
                            background: "transparent",
                            boxShadow: "none",
                            outline: "none",
                          }}
                          className="ds-title m-0 h-[1.375rem] w-full min-w-0 rounded-none p-0 text-base leading-snug text-text-default"
                        />
                        {error && editing === project && (
                          <p className="mt-0.5 text-[11px] text-state-error">{error}</p>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDrillProject(project)}
                        className="ds-title block max-w-full truncate rounded text-left text-base leading-snug text-text-default focus-visible:outline-2 focus-visible:outline-action-primary"
                      >
                        {project}
                      </button>
                    )}
                    <p className="mt-0.5 line-clamp-2 text-xs leading-snug text-text-muted">
                      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore.
                    </p>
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
                  <Button
                    className="size-8 shrink-0"
                    variant="ghost"
                    size="icon"
                    disabled={busy || savingProject === project}
                    onClick={() => {
                      // If we're already editing this project, clicking pencil cancels
                      if (editing === project) {
                        setName(project)
                        exitEditMode()
                        return
                      }
                      // If we're editing a different project, complete that first
                      if (editing !== null && editing !== project) {
                        // Try to save current edit before switching
                        void saveRename(editing)
                        return
                      }
                      // Start editing this project
                      setEditing(project)
                      setName(project)
                    }}
                    aria-label={editing === project ? `Cancel renaming ${project}` : `Rename ${project}`}
                    title={editing === project ? `Cancel renaming ${project}` : `Rename ${project}`}
                  >
                    {editing === project ? <X className="size-3.5" /> : <Pencil className="size-3.5" />}
                  </Button>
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
