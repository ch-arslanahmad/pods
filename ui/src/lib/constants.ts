import type { CSSProperties } from "react"

import type { Category, NavTab } from "@/lib/types"

export const CATEGORIES: { key: "all" | Category; label: string }[] = [
  { key: "all", label: "All Categories" },
  { key: "idea", label: "Idea" },
  { key: "learning", label: "Learning" },
  { key: "meeting", label: "Meeting" },
  { key: "decision", label: "Decision" },
  { key: "reference", label: "Reference" },
  { key: "snippet", label: "Snippet" },
  { key: "general", label: "General" },
]

export const CATEGORY_OPTIONS = CATEGORIES.filter(
  (category) => category.key !== "all"
).map((category) => ({ value: category.key, label: category.label }))

export function categoryLabel(key: string): string {
  return CATEGORIES.find((category) => category.key === key)?.label ?? key
}

export const PROJECTS = [
  "pods",
  "workbase",
  "dyno-matching-app",
  "career-counselor-ai",
  "personal-portfolio",
]

export const PROJECT_DESCRIPTIONS: Record<string, string> = {
  pods: "Core knowledge workspace, search/filter tooling, and pod editor workflows.",
  workbase:
    "Team workspace permissions, RBAC policies, and operational runbooks.",
  "dyno-matching-app":
    "Real-time matching engine ideas, dispatch reliability, and routing notes.",
  "career-counselor-ai":
    "Skill progression graphs, structured learning paths, and evaluation notes.",
  "personal-portfolio":
    "Case study drafts, editorial copy, and personal engineering notes.",
}

export const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "all-pods", label: "Pods" },
  { id: "projects", label: "Projects" },
  { id: "connections", label: "Connections" },
  { id: "tunnel", label: "Tunnel" },
]

export function getCategoryBadgeStyle(category: Category): CSSProperties {
  switch (category) {
    case "idea":
      return {
        backgroundColor:
          "color-mix(in srgb, var(--accent-opt1) 16%, transparent)",
        color: "var(--o1-ink-sf)",
        borderColor:
          "color-mix(in srgb, var(--accent-opt1) 36%, transparent)",
      }
    case "learning":
      return {
        backgroundColor:
          "color-mix(in srgb, var(--action-primary) 15%, transparent)",
        color: "var(--primary-lo)",
        borderColor:
          "color-mix(in srgb, var(--action-primary) 34%, transparent)",
      }
    case "decision":
      return {
        backgroundColor:
          "color-mix(in srgb, var(--accent-secondary) 16%, transparent)",
        color: "var(--sc-ink-sf)",
        borderColor:
          "color-mix(in srgb, var(--accent-secondary) 36%, transparent)",
      }
    case "meeting":
      return {
        backgroundColor:
          "color-mix(in srgb, var(--accent-opt2) 16%, transparent)",
        color: "var(--o2-ink)",
        borderColor:
          "color-mix(in srgb, var(--accent-opt2) 36%, transparent)",
      }
    case "reference":
      return {
        backgroundColor: "var(--surface-raised)",
        color: "var(--text-default)",
        borderColor: "var(--border-strong)",
      }
    case "snippet":
      return {
        backgroundColor: "var(--surface-raised)",
        color: "var(--text-muted)",
        borderColor: "var(--border-subtle)",
      }
    case "general":
    default:
      return {
        backgroundColor: "var(--surface-raised)",
        color: "var(--text-default)",
        borderColor: "var(--border-subtle)",
      }
  }
}
