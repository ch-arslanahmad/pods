import { useState } from "react"

import { CreatableCombobox } from "@/components/creatable-combobox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Badge as DsBadge } from "@/showcase/badge"
import { Button as DsButton } from "@/showcase/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { INITIAL_PODS } from "@/data/initialPods"
import { CATEGORY_OPTIONS } from "@/lib/constants"
import "@/showcase/profile.css"

type PreviewMode = "current" | "profile"

export function ShowcasePage() {
  const [mode, setMode] = useState<PreviewMode>("profile")
  const [category, setCategory] = useState("all")
  const [project, setProject] = useState("")
  const options = [{ value: "all", label: "All Categories" }, ...CATEGORY_OPTIONS]
  const projectOptions = ["pods", "workbase", "design-system"].map((value) => ({
    value,
    label: value,
  }))

  const scopeClass = mode === "profile" ? "ds-scope flex flex-col gap-4" : "flex flex-col gap-4"

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
            Showcase
          </h1>
          <p className="mt-1 text-xs text-text-muted sm:text-sm">
            Mock states only. Nothing here is written to the app or API.
          </p>
        </div>
        <div className="flex items-center gap-1.5" role="group" aria-label="Preview mode">
          <Button
            variant={mode === "current" ? "primary" : "secondary"}
            size="sm"
            aria-pressed={mode === "current"}
            onClick={() => setMode("current")}
          >
            Current app
          </Button>
          <Button
            variant={mode === "profile" ? "primary" : "secondary"}
            size="sm"
            aria-pressed={mode === "profile"}
            onClick={() => setMode("profile")}
          >
            DS profile
          </Button>
        </div>
      </div>

      <div className={scopeClass}>
        <Card className="flex flex-col gap-3 p-5">
          <h2 className="ds-title text-sm text-text-default">
            {mode === "profile" ? "Design profile" : "Current app"}
          </h2>
          {mode === "profile" ? (
            <div className="flex flex-wrap gap-2">
              <DsBadge>Nordic Light</DsBadge>
              <DsBadge variant="secondary">Design profile fonts</DsBadge>
              <DsBadge variant="outline">Serif titles off</DsBadge>
              <DsBadge variant="info">Compact</DsBadge>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Badge>Nordic Light</Badge>
              <Badge variant="secondary">Current app fonts</Badge>
              <Badge variant="outline">Serif titles off</Badge>
              <Badge variant="ghost">Compact</Badge>
            </div>
          )}
          <p className="ds-mono text-[11px] text-text-muted">
            BODY DM SANS · TITLE BRICOLAGE GROTESQUE · MONO DM MONO
          </p>
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="ds-title text-sm text-text-default">Buttons</h2>
          <p className="text-[11px] text-text-muted">
            {mode === "profile"
              ? "Copied ds Button — hover, press and check every state."
              : "Hover, press and focus any key to check its states."}
          </p>
          {mode === "profile" ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <DsButton variant="primary" size="sm">Primary</DsButton>
                <DsButton variant="secondary" size="sm">Secondary</DsButton>
                <DsButton variant="quiet" size="sm">Quiet</DsButton>
                <DsButton variant="ghost" size="sm">Ghost</DsButton>
                <DsButton variant="destructive" size="sm">Destructive</DsButton>
                <DsButton variant="destructiveOutline" size="sm">
                  Destructive outline
                </DsButton>
                <DsButton variant="destructiveGhost" size="sm">
                  Destructive ghost
                </DsButton>
                <DsButton variant="secondary" size="sm" disabled>
                  Disabled
                </DsButton>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <DsButton variant="iconPrimary" aria-label="Mock icon button">+</DsButton>
                <DsButton variant="iconGhost" aria-label="Mock ghost icon button">⋯</DsButton>
                <DsButton variant="primary" size="sm" state="loading">Loading</DsButton>
                <DsButton variant="primary" size="sm" state="success">Saved</DsButton>
                <DsButton variant="primary" size="sm" state="error">Try again</DsButton>
                <DsButton variant="primary" size="sm" state="progress" progress={60}>
                  Progress
                </DsButton>
                <DsButton variant="secondary" size="sm" state="confirm">Confirm</DsButton>
                <DsButton variant="secondary" size="sm" state="hold">Hold</DsButton>
                <DsButton variant="secondary" size="sm" state="cooldown" cooldown={5}>
                  Resend
                </DsButton>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm">Primary</Button>
                <Button variant="secondary" size="sm">Secondary</Button>
                <Button variant="outline" size="sm">Outline</Button>
                <Button variant="ghost" size="sm">Ghost</Button>
                <Button variant="destructive" size="sm">Destructive</Button>
                <Button variant="secondary" size="sm" disabled>Disabled</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary">Default size</Button>
                <Button variant="secondary" size="icon" aria-label="Mock icon button">
                  +
                </Button>
                <Button variant="ghost" aria-label="Mock ghost icon button">
                  ⋯
                </Button>
              </div>
            </>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="ds-title text-sm text-text-default">Badges</h2>
          {mode === "profile" ? (
            <div className="flex flex-wrap items-center gap-2">
              <DsBadge>Default</DsBadge>
              <DsBadge variant="secondary">Secondary</DsBadge>
              <DsBadge variant="destructive">Destructive</DsBadge>
              <DsBadge variant="outline">Outline</DsBadge>
              <DsBadge variant="good">Good</DsBadge>
              <DsBadge variant="warn">Warn</DsBadge>
              <DsBadge variant="bad">Bad</DsBadge>
              <DsBadge variant="info">Info</DsBadge>
              <DsBadge variant="support">Support</DsBadge>
              <DsBadge variant="note">Note</DsBadge>
              <DsBadge variant="supportOutline">Support outline</DsBadge>
              <DsBadge variant="noteOutline">Note outline</DsBadge>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="destructive">Destructive</Badge>
              <Badge variant="outline">Outline</Badge>
              <Badge variant="ghost">Ghost</Badge>
              <Badge variant="link">Link</Badge>
            </div>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-5">
          <h2 className="ds-title text-sm text-text-default">Form controls</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Input aria-label="Mock input" placeholder="Mock input" className="w-48" />
            <CreatableCombobox
              value={category}
              onValueChange={setCategory}
              options={options}
              ariaLabel="Mock category"
              placeholder="Select a category"
              className="w-40 text-sm"
            />
            <CreatableCombobox
              value={project}
              onValueChange={setProject}
              options={projectOptions}
              ariaLabel="Mock project"
              placeholder="Select a project"
              className="w-40 text-sm"
            />
          </div>
          <Textarea aria-label="Mock textarea" placeholder="Mock textarea" className="max-w-md" />
        </Card>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="min-w-[420px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {INITIAL_PODS.slice(0, 5).map((pod) => (
                  <TableRow key={pod.id}>
                    <TableCell className="font-medium">{pod.title}</TableCell>
                    <TableCell className="text-text-muted capitalize">
                      {pod.category}
                    </TableCell>
                    <TableCell className="text-text-muted">{pod.project}</TableCell>
                    <TableCell className="text-text-muted">
                      {pod.updatedLabel}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      </div>
    </section>
  )
}
