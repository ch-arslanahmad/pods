import type { ApiPod } from "@/lib/api"
import type { Category, Pod } from "@/lib/types"

const CATEGORIES: Category[] = [
  "idea",
  "learning",
  "meeting",
  "decision",
  "reference",
  "snippet",
  "general",
]

export function categoryFromApi(value: string | null | undefined): Category {
  return CATEGORIES.includes(value as Category) ? (value as Category) : "general"
}

export function formatRelativeDate(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const minutes = Math.round((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`
  return date.toLocaleDateString()
}

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export function podFromApi(raw: ApiPod, pinnedIds: Set<string>): Pod {
  return {
    id: String(raw.id),
    title: raw.pod_name,
    category: categoryFromApi(raw.category),
    project: raw.project ?? "",
    content: raw.content ?? "",
    createdAt: raw.created_at ?? "",
    updatedAt: raw.updated_at ?? "",
    updatedLabel: formatRelativeDate(raw.updated_at),
    pinned: pinnedIds.has(String(raw.id)),
    tags: [],
  }
}

export function buildFtsQuery(input: string): string | undefined {
  const terms = input
    .trim()
    .split(/\s+/)
    .map((term) => term.replace(/[^\p{L}\p{N}_-]/gu, ""))
    .filter(Boolean)
    .map((term) => `"${term}"`)
  return terms.length ? terms.join(" AND ") : undefined
}

export function dateDaysAgo(days: number): string {
  const date = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  return date.toISOString().slice(0, 10)
}
