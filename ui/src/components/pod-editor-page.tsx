import {
  ArrowLeft,
  Eye,
  PenLine,
  Pin,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react"
import Markdown from "react-markdown"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"
import { ProjectCombobox } from "@/components/project-combobox"
import { SelectField } from "@/components/select-field"
import { categoryLabel } from "@/lib/constants"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

export function PodEditorPage({ workspace }: { workspace: PodsWorkspace }) {
  const {
    activePod,
    categories,
    projects,
    hasUnsavedChanges,
    editTitle,
    setEditTitle,
    editContent,
    setEditContent,
    editCategory,
    setEditCategory,
    editProject,
    setEditProject,
    editTags,
    tagInput,
    setTagInput,
    editorMode,
    setEditorMode,
    addEditTag,
    handleEditTagKeyDown,
    removeEditTag,
    savePod,
    discardPod,
    backFromPod,
    togglePin,
    deletePod,
  } = workspace

  if (!activePod) return null

  const categoryOptions = categories.map((category) => ({
    value: category,
    label: categoryLabel(category),
  }))
  const projectOptions = [
    { value: "", label: "No project" },
    ...projects.map((project) => ({ value: project, label: project })),
  ]

  return (
    <section className="flex flex-col gap-4">
      <Card className="flex flex-row items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="secondary"
            size="icon"
            onClick={backFromPod}
            title="Back"
            aria-label="Back"
          >
            <ArrowLeft className="size-4" />
          </Button>
          {hasUnsavedChanges && (
            <Badge
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--state-warning) 16%, transparent)",
                color: "var(--state-warning)",
                borderColor:
                  "color-mix(in srgb, var(--state-warning) 35%, transparent)",
              }}
            >
              edited
            </Badge>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="secondary"
            size="icon"
            onClick={() => togglePin(activePod.id)}
            title={activePod.pinned ? "Unpin" : "Pin"}
            aria-label={activePod.pinned ? "Unpin" : "Pin"}
          >
            <Pin
              className={`size-4 ${
                activePod.pinned ? "text-action-primary" : "text-text-muted"
              }`}
            />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            onClick={discardPod}
            disabled={!hasUnsavedChanges}
            title="Discard changes"
            aria-label="Discard changes"
          >
            <RotateCcw className="size-4" />
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={savePod}
            disabled={!hasUnsavedChanges}
            title="Save"
          >
            <Save className="size-4" />
            <span>Save</span>
          </Button>
          <Button
            variant="destructive"
            size="icon"
            onClick={() => deletePod(activePod.id)}
            title="Delete"
            aria-label="Delete"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </Card>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          savePod()
        }}
        className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3"
      >
        <Card className="space-y-4 p-4 sm:p-5 lg:col-span-2">
          <div>
            <Label
              htmlFor="edit-pod-title"
              className="ds-mono mb-1.5 block text-[11px] tracking-wider text-text-muted uppercase"
            >
              Title
            </Label>
            <Input
              id="edit-pod-title"
              value={editTitle}
              onChange={(event) => setEditTitle(event.target.value)}
              placeholder="Pod title"
              className="py-2 text-sm font-semibold"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="edit-pod-content"
                className="ds-mono text-[11px] tracking-wider text-text-muted uppercase"
              >
                Content
              </Label>

              <ToggleGroup
                value={[editorMode]}
                onValueChange={(value) => {
                  if (value[0]) setEditorMode(value[0] as typeof editorMode)
                }}
                spacing={0.5}
                className="inline-flex items-center gap-0.5 rounded-[7px] border border-border-subtle bg-surface-sunken p-0.5"
              >
                <ToggleGroupItem
                  value="write"
                  title="Write"
                  aria-label="Write"
                  className="h-auto gap-1.5 px-2.5 py-1 text-xs font-medium text-text-muted hover:bg-transparent data-[state=on]:bg-surface-card data-[state=on]:text-action-primary"
                >
                  <PenLine className="size-3.5" />
                  <span>Write</span>
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="preview"
                  title="Preview"
                  aria-label="Preview"
                  className="h-auto gap-1.5 px-2.5 py-1 text-xs font-medium text-text-muted hover:bg-transparent data-[state=on]:bg-surface-card data-[state=on]:text-action-primary"
                >
                  <Eye className="size-3.5" />
                  <span>Preview</span>
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            {editorMode === "write" ? (
              <Textarea
                id="edit-pod-content"
                rows={13}
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
                placeholder="Write pod content..."
                className="resize-y p-3 text-xs leading-relaxed"
              />
            ) : (
              <div
                style={{
                  backgroundColor: "var(--surface-sunken)",
                  color: "var(--text-default)",
                  borderColor: "var(--border-subtle)",
                  borderRadius: "var(--r-sm)",
                }}
                className="min-h-[292px] border p-3.5 text-xs leading-relaxed whitespace-pre-wrap"
              >
                {editContent.trim() ? (
                  <Markdown skipHtml disallowedElements={["img"]}>{editContent}</Markdown>
                ) : (
                  <span className="text-text-muted">Empty content</span>
                )}
              </div>
            )}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="space-y-4 p-4 sm:p-5">
            <div>
              <Label
                htmlFor="edit-pod-category"
                className="ds-mono mb-1.5 block text-[11px] tracking-wider text-text-muted uppercase"
              >
                Category
              </Label>
              <SelectField
                id="edit-pod-category"
                value={editCategory}
                onValueChange={(value) =>
                  setEditCategory(value as typeof editCategory)
                }
                options={categoryOptions}
                ariaLabel="Category"
                className="w-full"
              />
            </div>

            <div>
              <Label
                htmlFor="edit-pod-project"
                className="ds-mono mb-1.5 block text-[11px] tracking-wider text-text-muted uppercase"
              >
                Project
              </Label>
              <ProjectCombobox
                id="edit-pod-project"
                value={editProject}
                onValueChange={setEditProject}
                options={projectOptions}
                ariaLabel="Project"
                placeholder="No project"
                className="ds-mono w-full"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="edit-pod-tag-input"
                className="ds-mono block text-[11px] tracking-wider text-text-muted uppercase"
              >
                Tags
              </Label>
              <div className="flex items-center gap-1.5">
                <Input
                  id="edit-pod-tag-input"
                  value={tagInput}
                  onChange={(event) => setTagInput(event.target.value)}
                  onKeyDown={handleEditTagKeyDown}
                  placeholder="Add tag"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onClick={addEditTag}
                  title="Add tag"
                  aria-label="Add tag"
                >
                  <Plus className="size-4" />
                </Button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {editTags.map((tag) => (
                  <Badge
                    key={tag}
                    style={{
                      backgroundColor: "var(--surface-raised)",
                      color: "var(--text-default)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <span>#{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeEditTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="cursor-pointer text-text-muted hover:text-destructive"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </Card>

          <Card className="ds-mono space-y-2 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-text-muted">Created</span>
              <span>{activePod.createdAt}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-text-muted">Updated</span>
              <span className="text-action-primary">
                {activePod.updatedLabel}
              </span>
            </div>
          </Card>
        </div>
      </form>
    </section>
  )
}
