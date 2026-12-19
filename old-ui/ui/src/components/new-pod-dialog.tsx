import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { CreatableCombobox } from "@/components/creatable-combobox"
import { ProjectCombobox } from "@/components/project-combobox"
import { categoryLabel } from "@/lib/constants"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

export function NewPodDialog({ workspace }: { workspace: PodsWorkspace }) {
  const {
    categories,
    projects,
    newPodOpen,
    setNewPodOpen,
    newTitle,
    setNewTitle,
    newCategory,
    setNewCategory,
    newProject,
    setNewProject,
    newContent,
    setNewContent,
    createBusy,
    selectedProjectDrilldown,
    createPod,
  } = workspace

  const categoryOptions = categories.map((category) => ({
    value: category,
    label: categoryLabel(category),
  }))
  const projectOptions = [
    { value: "", label: "No project" },
    ...projects.map((project) => ({ value: project, label: project })),
  ]

  return (
    <Dialog open={newPodOpen} onOpenChange={setNewPodOpen}>
      <DialogContent showCloseButton={false} className="gap-0 space-y-4">
        <DialogHeader className="border-b border-border-subtle pb-3">
          <DialogTitle>New Pod</DialogTitle>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close dialog"
                title="Close dialog"
              />
            }
          >
            <X className="size-4" />
          </DialogClose>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            createPod()
          }}
          className="space-y-3"
        >
          <div>
            <Label
              htmlFor="new-pod-title"
              className="ds-mono mb-1 block text-[11px] tracking-wider text-text-muted uppercase"
            >
              Title
            </Label>
            <Input
              id="new-pod-title"
              required
              maxLength={200}
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              placeholder="Pod title"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <Label
                htmlFor="new-pod-category"
                className="ds-mono mb-1 block text-[11px] tracking-wider text-text-muted uppercase"
              >
                Category
              </Label>
              <CreatableCombobox
                id="new-pod-category"
                value={newCategory}
                onValueChange={setNewCategory}
                options={categoryOptions}
                ariaLabel="Category"
                placeholder="Select a category"
                emptyLabel="No categories found"
                className="ds-mono w-full text-sm"
              />
            </div>

            <div>
              <Label
                htmlFor="new-pod-project"
                className="ds-mono mb-1 block text-[11px] tracking-wider text-text-muted uppercase"
              >
                Project
              </Label>
              {selectedProjectDrilldown ? (
                <div
                  aria-label={`Project, locked to ${selectedProjectDrilldown}`}
                  className="ds-mono flex min-h-9 items-center rounded-md border border-border-subtle bg-surface-sunken px-3 text-sm"
                >
                  {selectedProjectDrilldown}
                </div>
              ) : (
                <ProjectCombobox
                  id="new-pod-project"
                  value={newProject}
                  onValueChange={setNewProject}
                  options={projectOptions}
                  ariaLabel="Project"
                  placeholder="No project"
                  className="ds-mono w-32 text-sm"
                />
              )}
            </div>
          </div>

          <div>
            <Label
              htmlFor="new-pod-content"
              className="ds-mono mb-1 block text-[11px] tracking-wider text-text-muted uppercase"
            >
              Content
            </Label>
            <Textarea
              id="new-pod-content"
              required
              rows={4}
              value={newContent}
              onChange={(event) => setNewContent(event.target.value)}
              placeholder="Write notes..."
              className="resize-y p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setNewPodOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={createBusy}>
              {createBusy ? "Creating…" : "Create"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
