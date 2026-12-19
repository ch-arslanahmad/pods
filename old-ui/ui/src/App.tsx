import { lazy, Suspense } from "react"
import { Navigate, Route, Routes } from "react-router-dom"

import { AppBreadcrumbs } from "@/components/app-breadcrumbs"
import { AppHeader } from "@/components/app-header"
import { ConnectionsPage } from "@/components/connections-page"
import { DeleteConfirmationDialog } from "@/components/delete-confirmation-dialog"
import { NewPodDialog } from "@/components/new-pod-dialog"
import { OverviewPage } from "@/components/overview-page"
import { PodCollectionPage } from "@/components/pod-collection-page"
import { PodEditorPage } from "@/components/pod-editor-page"
import { ProjectsPage } from "@/components/projects-page"
import { ToastBanner } from "@/components/toast-banner"
import { Card } from "@/components/ui/card"
import { usePodsWorkspace } from "@/hooks/usePodsWorkspace"

const ShowcasePage = lazy(() =>
  import("@/components/showcase-page").then((module) => ({
    default: module.ShowcasePage,
  }))
)

export default function App() {
  const workspace = usePodsWorkspace()
  const { activePod, toast, navigationBlocker } = workspace

  return (
    <div
      style={{
        background:
          "radial-gradient(circle at 12% -20%, rgba(54, 122, 181, 0.13), transparent 34rem), var(--surface-page)",
        color: "var(--text-default)",
        fontFamily: "var(--font-body)",
        minHeight: "100vh",
      }}
      className="flex flex-col"
    >
      <ToastBanner message={toast} />
      {(navigationBlocker.state === "blocked" ||
        workspace.pendingNavigation) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="unsaved-title"
            aria-describedby="unsaved-description"
            className="w-full max-w-md space-y-4 rounded-xl border border-border-subtle bg-surface-card p-5 text-text-default shadow-elevation-3"
          >
            <div>
              <h2 id="unsaved-title" className="ds-title text-lg">
                Unsaved changes
              </h2>
              <p
                id="unsaved-description"
                className="mt-1 text-sm text-text-muted"
              >
                Save your edits before leaving, discard them, or keep editing.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="rounded-md border border-border-subtle px-3 py-2 text-sm"
                onClick={() => workspace.resolveNavigation("stay")}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="rounded-md border border-border-subtle px-3 py-2 text-sm"
                onClick={() => {
                  void workspace.resolveNavigation("discard")
                }}
              >
                Discard changes
              </button>
              <button
                type="button"
                className="rounded-md bg-action-primary px-3 py-2 text-sm text-action-primary-ink"
                onClick={async () => {
                  void workspace.resolveNavigation("save")
                }}
              >
                Save and leave
              </button>
            </div>
          </section>
        </div>
      )}

      <AppHeader
        palette={workspace.palette}
        activeTab={workspace.activeTab}
        health={workspace.health}
        counts={{
          pods: workspace.totalPods,
          categories: workspace.categories.length,
          connections: workspace.connections.filter((c) => c.connected).length,
        }}
        onTogglePalette={workspace.togglePalette}
        onNavigate={workspace.navigate}
        onGoToOverview={workspace.goToOverview}
        onOpenNewPod={workspace.openNewPodDialog}
      />

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
        <AppBreadcrumbs workspace={workspace} />
        <Routes>
          <Route path="/" element={<Navigate to="/pods" replace />} />
          <Route
            path="/overview"
            element={<OverviewPage workspace={workspace} />}
          />
          <Route
            path="/projects"
            element={
              <ProjectsPage
                projects={workspace.projectResults}
                counts={workspace.projectCounts}
                onSaveProject={workspace.saveProject}
                totalProjects={
                  workspace.projectPagination?.totalElements ??
                  workspace.totalProjects
                }
                loading={workspace.projectLoading}
                searchQuery={workspace.projectSearch}
                onSearchChange={workspace.setProjectSearch}
                page={workspace.projectPagination?.page ?? 1}
                totalPages={workspace.projectPagination?.totalPages ?? 1}
                onPageChange={workspace.goToProjectPage}
                onDrillProject={workspace.drillIntoProject}
                onCreatePod={workspace.openNewPodDialog}
              />
            }
          />
          <Route
            path="/pods"
            element={<PodCollectionPage workspace={workspace} />}
          />
          <Route
            path="/pods/:id"
            element={
              activePod ? (
                <PodEditorPage workspace={workspace} />
              ) : (
                <Card className="p-5 text-xs text-text-muted">
                  Loading pod…
                </Card>
              )
            }
          />
          <Route
            path="/connections"
            element={<ConnectionsPage workspace={workspace} />}
          />
          <Route
            path="/showcase"
            element={
              <Suspense
                fallback={
                  <Card className="p-5 text-sm text-text-muted">
                    Loading Showcase…
                  </Card>
                }
              >
                <ShowcasePage palette={workspace.palette} />
              </Suspense>
            }
          />
          <Route
            path="/tunnel"
            element={<Navigate to="/connections" replace />}
          />
          <Route path="*" element={<Navigate to="/pods" replace />} />
        </Routes>
      </main>

      <NewPodDialog workspace={workspace} />
      <DeleteConfirmationDialog workspace={workspace} />
    </div>
  )
}
