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
import { PodTable } from "@/components/pod-table"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

const neutralBadgeStyle = {
  backgroundColor: "var(--surface-raised)",
  color: "var(--text-default)",
  borderColor: "var(--border-subtle)",
}

export function OverviewPage({ workspace }: { workspace: PodsWorkspace }) {
  const {
    libraryPods,
    libraryLoading,
    projects,
    metaLoading,
    totalPods,
    totalProjects,
    quickIdeasCount,
    recentNotesCount,
    setSelectedCategory,
    setSelectedProject,
    setSearchQuery,
    setSortBy,
    setTimeFilter,
    openNewPodDialog,
    openPod,
    drillIntoProject,
    navigate,
    openMenuPodId,
    setOpenMenuPodId,
    togglePin,
    deletePod,
  } = workspace

  const openIdeaPods = () => {
    setSearchQuery("")
    setSelectedProject("all")
    setTimeFilter("all")
    setSortBy("updated-desc")
    setSelectedCategory("idea")
    navigate("all-pods")
  }

  const openRecentPods = () => {
    setSearchQuery("")
    setSelectedProject("all")
    setTimeFilter("all")
    setSortBy("updated-desc")
    setSelectedCategory("all")
    navigate("all-pods")
  }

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
        <button
          type="button"
          onClick={() => navigate("all-pods")}
          className="w-full cursor-pointer text-left"
          title="View all pods"
        >
          <Card className="h-full p-4 transition-colors hover:border-[var(--action-primary)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted">
                Total Pods
              </span>
              <FileText className="size-4 text-action-primary" />
            </div>
            <div className="ds-title mt-2 text-2xl">{totalPods}</div>
          </Card>
        </button>

        <button
          type="button"
          onClick={() => navigate("projects")}
          className="w-full cursor-pointer text-left"
          title="View all projects"
        >
          <Card className="h-full p-4 transition-colors hover:border-[var(--action-primary)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted">
                Projects
              </span>
              <Layers className="size-4 text-accent-secondary" />
            </div>
            <div className="ds-title mt-2 text-2xl">{totalProjects}</div>
          </Card>
        </button>

        <button
          type="button"
          onClick={openIdeaPods}
          aria-label="View quick idea pods"
          className="rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
        >
          <Card className="h-full p-4 transition-colors hover:border-[var(--action-primary)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted">Quick Ideas</span>
              <Sparkles className="size-4 text-accent-opt1" />
            </div>
            <div className="ds-title mt-2 text-2xl">{quickIdeasCount}</div>
            <p className="mt-1.5 flex items-center justify-between gap-2 text-[11px] leading-snug text-text-muted">
              <span>Early concepts and experiments</span>
              <ArrowRight className="size-3.5 shrink-0 text-action-primary" />
            </p>
          </Card>
        </button>

        <button
          type="button"
          onClick={openRecentPods}
          aria-label="View recently updated pods"
          className="rounded-[12px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
        >
          <Card className="h-full p-4 transition-colors hover:border-[var(--action-primary)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-text-muted">Recent Notes</span>
              <Clock className="size-4 text-accent-opt2" />
            </div>
            <div className="ds-title mt-2 text-2xl">{recentNotesCount}</div>
            <p className="mt-1.5 flex items-center justify-between gap-2 text-[11px] leading-snug text-text-muted">
              <span>Learning and reference memories</span>
              <ArrowRight className="size-3.5 shrink-0 text-action-primary" />
            </p>
          </Card>
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="ds-title text-lg text-text-default">Projects</h2>
          <button
            type="button"
            onClick={() => navigate("projects")}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-action-primary hover:underline"
          >
            <span>All projects</span>
            <ArrowRight className="size-3.5" />
          </button>
        </div>

        {metaLoading ? (
          <Card className="p-5 text-xs text-text-muted">Loading projects…</Card>
        ) : projects.length === 0 ? (
          <Card className="flex flex-col items-start gap-2 p-5">
            <p className="text-sm font-medium text-text-default">No projects yet</p>
            <p className="text-xs text-text-muted">
              Add a project to a pod and it will appear here.
            </p>
            <button
              type="button"
              onClick={() => navigate("all-pods")}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-action-primary hover:underline"
            >
              Browse pods <ArrowRight className="size-3.5" />
            </button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((project) => {
            const count = libraryPods.filter(
              (pod) => pod.project === project
            ).length

            return (
              <Card key={project} className="p-0 transition-colors hover:border-[var(--action-primary)]">
                <button
                  type="button"
                  onClick={() => drillIntoProject(project)}
                  className="flex w-full items-center justify-between gap-2 rounded-[12px] p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-primary"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Folder className="size-4 shrink-0 text-action-primary" />
                    <span className="ds-title truncate text-sm text-text-default">{project}</span>
                  </span>
                  <Badge style={neutralBadgeStyle}>{count} pods</Badge>
                </button>
              </Card>
            )
            })}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="ds-title text-lg text-text-default">Recent Pods</h2>
        {libraryLoading ? (
          <Card className="p-5 text-xs text-text-muted">Loading recent pods…</Card>
        ) : libraryPods.length === 0 ? (
          <Card className="flex flex-col items-start gap-2 p-5">
            <p className="text-sm font-medium text-text-default">No pods yet</p>
            <p className="text-xs text-text-muted">Create a pod to start building your workspace memory.</p>
            <button
              type="button"
              onClick={openNewPodDialog}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-action-primary hover:underline"
            >
              Create your first pod <ArrowRight className="size-3.5" />
            </button>
          </Card>
        ) : (
        <PodTable
          pods={libraryPods.slice(0, 5)}
          multiSelectActive={false}
          selectedPodIds={[]}
          allVisibleSelected={false}
          openMenuPodId={openMenuPodId}
          onOpenPod={openPod}
          onToggleSelect={() => {}}
          onToggleAll={() => {}}
          onMenuOpenChange={(id, open) => setOpenMenuPodId(open ? id : null)}
          onTogglePin={togglePin}
          onDelete={deletePod}
        />
        )}
      </div>
    </section>
  )
}
