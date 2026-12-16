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

export default function App() {
  const workspace = usePodsWorkspace()
  const { activePod, toast } = workspace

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
          <Route path="/overview" element={<OverviewPage workspace={workspace} />} />
          <Route
            path="/projects"
            element={
              <ProjectsPage
                projects={workspace.projectResults}
                counts={workspace.projectCounts}
                onSaveProject={workspace.saveProject}
                totalProjects={workspace.projectPagination?.totalElements ?? workspace.totalProjects}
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
          <Route path="/pods" element={<PodCollectionPage workspace={workspace} />} />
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
