import { Activity, Github, Moon, Plus, Settings, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { NAV_ITEMS } from "@/lib/constants"
import type { NavTab, Palette } from "@/lib/types"

interface AppHeaderProps {
  palette: Palette
  activeTab: NavTab
  health: "checking" | "online" | "offline"
  counts: { pods: number; categories: number; connections: number }
  onTogglePalette: () => void
  onNavigate: (tab: NavTab) => void
  onGoToOverview: () => void
  onOpenNewPod: () => void
}

export function AppHeader({
  palette,
  activeTab,
  health,
  counts,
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

          <nav
            aria-label="Primary"
            className="flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id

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
          <div className="mr-1 hidden items-center gap-2 text-[11px] text-text-muted xl:flex">
            <span>{counts.pods} pods</span>
            <span>{counts.categories} categories</span>
            <span>{counts.connections} OAuth active</span>
          </div>

          <div
            className="hidden items-center gap-1.5 text-[11px] text-text-muted sm:flex"
            title={`Server ${health}`}
          >
            <Activity
              className={
                health === "online"
                  ? "size-3.5 text-action-primary"
                  : "size-3.5 text-text-muted"
              }
            />
            <span className="capitalize">{health}</span>
          </div>

          <Button
            variant="secondary"
            size="icon"
            nativeButton={false}
            render={
              <a
                href="https://github.com/ch-arslanahmad/pods"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                title="GitHub"
              />
            }
          >
            <Github className="size-4" />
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
