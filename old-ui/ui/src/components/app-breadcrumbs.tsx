import { Fragment } from "react"
import { useLocation } from "react-router-dom"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

const STATIC_PAGES: Record<string, string> = {
  "/projects": "Projects",
  "/connections": "Integrations",
  "/tunnel": "Integrations",
}

export function AppBreadcrumbs({ workspace }: { workspace: PodsWorkspace }) {
  const { pathname } = useLocation()
  const crumbs: { label: string; to?: string }[] = [
    { label: "Overview", to: "/overview" },
  ]

  if (pathname.startsWith("/pods")) {
    crumbs.push({ label: "Pods", to: "/pods" })
    const project = workspace.selectedProjectDrilldown ?? workspace.activePod?.project
    if (project) {
      crumbs.push({
        label: project,
        to: `/pods?project=${encodeURIComponent(project)}`,
      })
    }
    if (workspace.activePod) crumbs.push({ label: workspace.activePod.title })
  } else {
    const label = STATIC_PAGES[pathname]
    if (label) crumbs.push({ label })
  }

  return (
    <Breadcrumb className="mb-1">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => (
          <Fragment key={`${crumb.label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {crumb.to && index < crumbs.length - 1 ? (
                <BreadcrumbLink
                  render={
                    <button
                      type="button"
                      onClick={() => workspace.requestNavigation(crumb.to!)}
                    />
                  }
                >
                  {crumb.label}
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
