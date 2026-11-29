export type Category =
  | "idea"
  | "learning"
  | "meeting"
  | "decision"
  | "reference"
  | "snippet"
  | "general"

export interface Pod {
  id: string
  title: string
  category: Category
  project: string
  content: string
  createdAt: string
  updatedAt: string
  updatedLabel: string
  lastAction?: string
  pinned: boolean
  tags: string[]
}

export type Palette = "nl" | "nd"
export type NavTab =
  | "overview"
  | "all-pods"
  | "projects"
  | "connections"
  | "tunnel"
export type TimeFilter = "all" | "7d" | "30d"
export type SortBy = "updated-desc" | "created-desc" | "title-asc"
export type ViewMode = "grid" | "table"
export type EditorMode = "write" | "preview"
