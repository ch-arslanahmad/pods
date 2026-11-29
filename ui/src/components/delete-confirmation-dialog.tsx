import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

export function DeleteConfirmationDialog({
  workspace,
}: {
  workspace: PodsWorkspace
}) {
  const { pendingDelete, cancelDeletePod, confirmDeletePod } = workspace
  const count = pendingDelete?.ids.length ?? 0

  return (
    <Dialog
      open={count > 0}
      onOpenChange={(open) => {
        if (!open) cancelDeletePod()
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Delete {count === 1 ? "pod" : `${count} pods`}?</DialogTitle>
          <DialogDescription>
            This archives the selected pods. They disappear from search and all
            lists, but are not permanently removed.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="secondary" size="sm" />}>
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => void confirmDeletePod()}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
