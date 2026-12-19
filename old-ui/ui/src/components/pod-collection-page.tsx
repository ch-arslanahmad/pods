import {
  ArrowLeft,
  CheckSquare,
  LayoutGrid,
  Search,
  Table as TableIcon,
  Trash2,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Pager } from "@/components/pager"
import { PodCard } from "@/components/pod-card"
import { PodTable } from "@/components/pod-table"
import { ProjectCombobox } from "@/components/project-combobox"
import { SelectField } from "@/components/select-field"
import { categoryLabel } from "@/lib/constants"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

const MOVE_TO_PROJECT = "__move__"
const PROJECTLESS_FILTER = "__projectless__"

const TIME_FILTERS = [
  { value: "all", label: "All Time" },
  { value: "7d", label: "Date created: past 7 days" },
  { value: "30d", label: "Date created: past 30 days" },
]

const SORT_OPTIONS = [
  { value: "updated-desc", label: "Updated" },
  { value: "created-desc", label: "Created" },
  { value: "title-asc", label: "A–Z" },
]

export function PodCollectionPage({ workspace }: { workspace: PodsWorkspace }) {
  const {
    selectedProjectDrilldown,
    libraryPods,
    libraryLoading,
    visiblePods,
    categories,
    projects,
    loading,
    error,
    libraryError,
    retryWorkspace,
    podPagination,
    goToPage,
    allVisibleSelected,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    selectedProject,
    projectless,
    setProjectless,
    setSelectedProject,
    timeFilter,
    setTimeFilter,
    sortBy,
    setSortBy,
    viewMode,
    setViewMode,
    multiSelectActive,
    toggleMultiSelect,
    selectedPodIds,
    openMenuPodId,
    setOpenMenuPodId,
    toggleSelectId,
    toggleSelectAllVisible,
    bulkDelete,
    bulkAssignProject,
    exitProjectDrilldown,
    exitMultiSelect,
    resetFilters,
    openPod,
    togglePin,
    deletePod,
    openNewPodDialog,
  } = workspace

  const categoryFilters = [
    { value: "all", label: "All Categories" },
    ...categories.map((category) => ({
      value: category,
      label: categoryLabel(category),
    })),
  ]
  const projectFilters = [
    { value: "all", label: "All Projects" },
    { value: PROJECTLESS_FILTER, label: "No project" },
    ...projects.map((project) => ({ value: project, label: project })),
  ]
  const workspaceIsEmpty =
    !libraryLoading && !libraryError && libraryPods.length === 0

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {selectedProjectDrilldown && (
            <Button
              variant="secondary"
              size="icon"
              onClick={exitProjectDrilldown}
              title="Back"
              aria-label="Back"
            >
              <ArrowLeft className="size-4" />
            </Button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="ds-title truncate text-2xl text-text-default sm:text-3xl">
                {selectedProjectDrilldown || "All Pods"}
              </h1>
              <Badge
                style={{
                  backgroundColor: "var(--surface-raised)",
                  color: "var(--text-muted)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                {podPagination?.totalElements ?? visiblePods.length}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <Card className="flex flex-col gap-2.5 p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted" />
          <Input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search pod titles and content..."
            aria-label="Search pods"
            className="pr-8 pl-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-text-muted hover:text-text-default"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <SelectField
              value={selectedCategory}
              onValueChange={(value) =>
                setSelectedCategory(value as typeof selectedCategory)
              }
              options={categoryFilters}
              ariaLabel="Filter by category"
              className="w-full sm:w-auto"
            />

            {!selectedProjectDrilldown && (
              <ProjectCombobox
                value={projectless ? PROJECTLESS_FILTER : selectedProject}
                onValueChange={(value) => {
                  if (value === PROJECTLESS_FILTER) {
                    setSelectedProject("all")
                    setProjectless(true)
                  } else {
                    setSelectedProject(value)
                  }
                }}
                options={projectFilters}
                ariaLabel="Filter by project"
                placeholder="All projects"
                allowCreate={false}
                className="w-full text-sm sm:w-40"
              />
            )}
            <SelectField
              value={timeFilter}
              onValueChange={(value) =>
                setTimeFilter(value as typeof timeFilter)
              }
              options={TIME_FILTERS}
              ariaLabel="Filter by timeframe"
              className="w-full sm:w-auto"
            />

            <SelectField
              value={sortBy}
              onValueChange={(value) => setSortBy(value as typeof sortBy)}
              options={SORT_OPTIONS}
              ariaLabel="Sort pods"
              className="w-full sm:w-auto"
            />
          </div>

          <div className="flex items-center justify-end gap-1.5 sm:w-auto">
            <Button
              variant={multiSelectActive ? "primary" : "secondary"}
              size="icon"
              onClick={toggleMultiSelect}
              title="Multi-select"
              aria-label="Multi-select"
            >
              <CheckSquare className="size-4" />
            </Button>

            <Button
              variant={viewMode === "grid" ? "primary" : "secondary"}
              size="icon"
              onClick={() => setViewMode("grid")}
              title="Grid view"
              aria-label="Grid view"
            >
              <LayoutGrid className="size-4" />
            </Button>

            <Button
              variant={viewMode === "table" ? "primary" : "secondary"}
              size="icon"
              onClick={() => setViewMode("table")}
              title="Table view"
              aria-label="Table view"
            >
              <TableIcon className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      {multiSelectActive && (
        <Card
          style={{ borderColor: "var(--action-primary)" }}
          className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 shadow-elevation-2"
        >
          <div className="flex items-center gap-3">
            <Checkbox
              checked={allVisibleSelected}
              onCheckedChange={() => toggleSelectAllVisible()}
              aria-label="Select all visible pods"
            />
            <span className="ds-mono text-xs font-medium">
              {selectedPodIds.length} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ProjectCombobox
              value={MOVE_TO_PROJECT}
              onValueChange={(value) => {
                if (value !== MOVE_TO_PROJECT) bulkAssignProject(value)
              }}
              options={[
                { value: MOVE_TO_PROJECT, label: "Move to project..." },
                ...projects.map((project) => ({
                  value: project,
                  label: project,
                })),
              ]}
              ariaLabel="Move selected pods to project"
              placeholder="Move to project..."
              className="w-44"
            />
            <Button
              variant="destructive"
              size="icon"
              disabled={selectedPodIds.length === 0}
              onClick={bulkDelete}
              title="Delete selected"
              aria-label="Delete selected"
            >
              <Trash2 className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={exitMultiSelect}
              title="Exit multi-select"
              aria-label="Exit multi-select"
            >
              <X className="size-4" />
            </Button>
          </div>
        </Card>
      )}

      {(error || libraryError) && (
        <Card role="alert" className="flex flex-wrap items-center justify-between gap-3 border-state-error p-4">
          <p className="text-sm text-text-default">
            {error ? `Could not refresh this list: ${error}` : `Workspace status unavailable: ${libraryError}`}
            {visiblePods.length > 0 && " Showing the last loaded results."}
          </p>
          <Button variant="secondary" size="sm" onClick={() => void retryWorkspace()}>
            Retry
          </Button>
        </Card>
      )}

      {visiblePods.length === 0 ? (
        <Card className="space-y-3 p-8 text-center">
          <p className="text-xs font-medium text-text-muted">
            {loading || libraryLoading
              ? "Loading pods…"
              : error
                ? "Pods could not be loaded. Your library has not been confirmed empty."
              : libraryError
                ? "Workspace status is unavailable. Your library has not been confirmed empty."
              : projectless
                ? "No pods with no project match the current filters."
              : workspaceIsEmpty
                ? "No pods yet"
                : "No pods match the current search or filters."}
          </p>
          {!loading && !libraryLoading && workspaceIsEmpty ? (
            <Button variant="primary" size="sm" onClick={openNewPodDialog}>
              Create your first pod
            </Button>
          ) : !loading && !libraryLoading ? (
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          ) : null}
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visiblePods.map((pod) => (
            <PodCard
              key={pod.id}
              pod={pod}
              multiSelectActive={multiSelectActive}
              selected={selectedPodIds.includes(pod.id)}
              menuOpen={openMenuPodId === pod.id}
              onOpen={() => openPod(pod)}
              onSelect={() => toggleSelectId(pod.id)}
              onMenuOpenChange={(open) => setOpenMenuPodId(open ? pod.id : null)}
              onTogglePin={() => togglePin(pod.id)}
              onDelete={() => deletePod(pod.id)}
            />
          ))}
        </div>
      ) : (
        <PodTable
          pods={visiblePods}
          multiSelectActive={multiSelectActive}
          selectedPodIds={selectedPodIds}
          allVisibleSelected={allVisibleSelected}
          openMenuPodId={openMenuPodId}
          onOpenPod={openPod}
          onToggleSelect={toggleSelectId}
          onToggleAll={toggleSelectAllVisible}
          onMenuOpenChange={(id, open) => setOpenMenuPodId(open ? id : null)}
          onTogglePin={togglePin}
          onDelete={deletePod}
        />
      )}

      {podPagination && podPagination.totalElements > 0 && (
        <Pager
          page={podPagination.page}
          totalPages={podPagination.totalPages}
          totalElements={podPagination.totalElements}
          onPageChange={goToPage}
          disabled={loading}
        />
      )}
    </section>
  )
}
