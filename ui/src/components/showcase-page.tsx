import { useState } from "react"

import { CreatableCombobox } from "@/components/creatable-combobox"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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

export function ShowcasePage() {
  const [category, setCategory] = useState("all")
  const [project, setProject] = useState("")
  const options = [{ value: "all", label: "All Categories" }, ...CATEGORY_OPTIONS]
  const projectOptions = ["pods", "workbase", "design-system"].map((value) => ({
    value,
    label: value,
  }))

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
          Showcase
        </h1>
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          Mock states only. Nothing here is written to the app or API.
        </p>
      </div>

      <Card className="flex flex-col gap-4 p-5">
        <h2 className="ds-title text-sm text-text-default">Controls</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm">Primary</Button>
          <Button variant="secondary" size="sm">Secondary</Button>
          <Button variant="destructive" size="sm">Destructive</Button>
          <Button variant="ghost" size="sm">Ghost</Button>
          <Button variant="secondary" size="sm" disabled>Disabled</Button>
        </div>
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
          <Badge>Badge</Badge>
        </div>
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
    </section>
  )
}
