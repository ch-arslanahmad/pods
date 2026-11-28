import { Github, Moon, Plus, Settings, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NAV_ITEMS } from "@/lib/constants"
import type { NavTab, Palette } from "@/lib/types"

interface AppHeaderProps {
  palette: Palette
  activeTab: NavTab
  selectedProjectDrilldown: string | null
  onTogglePalette: () => void
  onNavigate: (tab: NavTab) => void
  onGoToOverview: () => void
  onOpenNewPod: () => void
}

export function AppHeader({
  palette,
  activeTab,
  selectedProjectDrilldown,
  onTogglePalette,
  onNavigate,
  onGoToOverview,
  onOpenNewPod,
}: AppHeaderProps) {
  return (
    <header
      style={{
        height: "64px",
        backgroundColor: "var(--surface-page)",
        borderColor: "var(--border-subtle)",
      }}
      className="sticky top-0 z-30 flex h-16 border-b backdrop-blur-sm"
    >
      <div className="mx-auto flex h-full w-full max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-5 sm:gap-7">
          <button
            type="button"
            onClick={onGoToOverview}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left"
          >
            <div
              style={{
                backgroundColor: "var(--action-primary)",
                color: "var(--action-primary-ink)",
                borderRadius: "var(--r-sm)",
                boxShadow: "var(--elevation-1)",
              }}
              className="ds-title flex size-8 items-center justify-center text-sm"
            >
              P
            </div>
            <div className="leading-tight">
              <div className="ds-title text-base text-text-default">Pods</div>
              <div className="ds-mono hidden text-[10px] tracking-wider text-text-muted uppercase sm:block">
                KNOWLEDGE WORKSPACE
              </div>
            </div>
          </button>

          <nav aria-label="Primary" className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                (item.id === "overview" &&
                  activeTab === "overview" &&
                  !selectedProjectDrilldown) ||
                (item.id === "all-pods" &&
                  activeTab === "all-pods" &&
                  !selectedProjectDrilldown) ||
                (item.id === "projects" &&
                  (activeTab === "projects" ||
                    Boolean(selectedProjectDrilldown)))

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  style={{
                    backgroundColor: isActive
                      ? "var(--surface-raised)"
                      : "transparent",
                    color: isActive
                      ? "var(--action-primary)"
                      : "var(--text-muted)",
                    borderColor: isActive
                      ? "var(--border-subtle)"
                      : "transparent",
                    borderRadius: "var(--r-sm)",
                  }}
                  className="cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button variant="secondary" size="icon" asChild>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <Github className="size-4" />
            </a>
          </Button>

          <Button
            variant="secondary"
            size="icon"
            disabled
            title="Settings (currently disabled)"
            aria-label="Settings (currently disabled)"
          >
            <Settings className="size-4" />
          </Button>

          <Button
            variant="secondary"
            size="icon"
            onClick={onTogglePalette}
            title={
              palette === "nl"
                ? "Switch to Nordic Dark"
                : "Switch to Nordic Light"
            }
            aria-label={
              palette === "nl"
                ? "Switch to Nordic Dark"
                : "Switch to Nordic Light"
            }
          >
            {palette === "nl" ? (
              <Moon className="size-4" />
            ) : (
              <Sun className="size-4" />
            )}
          </Button>

          <Button variant="primary" size="sm" onClick={onOpenNewPod} title="New Pod">
            <Plus className="size-3.5" />
            <span>New Pod</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
