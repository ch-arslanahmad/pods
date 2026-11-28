import { AppHeader } from "@/components/app-header"
import { NewPodDialog } from "@/components/new-pod-dialog"
import { OverviewPage } from "@/components/overview-page"
import { PodCollectionPage } from "@/components/pod-collection-page"
import { PodEditorPage } from "@/components/pod-editor-page"
import { ProjectsPage } from "@/components/projects-page"
import { ToastBanner } from "@/components/toast-banner"
import { usePodsWorkspace } from "@/hooks/usePodsWorkspace"

export default function App() {
  const workspace = usePodsWorkspace()
  const { activePod, activeTab, selectedProjectDrilldown, toast } = workspace

  return (
    <div
      style={{
        backgroundColor: "var(--surface-page)",
        color: "var(--text-default)",
        fontFamily: "var(--font-body)",
        minHeight: "100vh",
      }}
      className="flex flex-col"
    >
      <ToastBanner message={toast} />

      <AppHeader
        palette={workspace.palette}
        activeTab={activeTab}
        selectedProjectDrilldown={selectedProjectDrilldown}
        onTogglePalette={workspace.togglePalette}
        onNavigate={workspace.navigate}
        onGoToOverview={workspace.goToOverview}
        onOpenNewPod={workspace.openNewPodDialog}
      />

      <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
        {activePod && <PodEditorPage workspace={workspace} />}

        {!activePod &&
          activeTab === "overview" &&
          !selectedProjectDrilldown && (
            <OverviewPage
              pods={workspace.pods}
              quickIdeasCount={workspace.quickIdeasCount}
              recentNotesCount={workspace.recentNotesCount}
              onOpenPod={workspace.openPod}
              onDrillProject={workspace.drillIntoProject}
              onAllProjects={() => workspace.navigate("projects")}
            />
          )}

        {!activePod &&
          activeTab === "projects" &&
          !selectedProjectDrilldown && (
            <ProjectsPage
              pods={workspace.pods}
              onDrillProject={workspace.drillIntoProject}
            />
          )}

        {workspace.isPodCollectionView && (
          <PodCollectionPage workspace={workspace} />
        )}
      </main>

      <NewPodDialog workspace={workspace} />
    </div>
  )
}
