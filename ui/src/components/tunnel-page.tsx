import { useState } from "react"
import { ExternalLink, Play, RotateCcw, Square } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"

export function TunnelPage({ workspace }: { workspace: PodsWorkspace }) {
  const { tunnel, runTunnelAction } = workspace
  const [busy, setBusy] = useState<string | null>(null)

  const act = async (
    provider: string,
    action: "start" | "stop" | "restart"
  ) => {
    setBusy(`${provider}:${action}`)
    try {
      await runTunnelAction(action, provider)
    } finally {
      setBusy(null)
    }
  }

  const neutralBadgeStyle = {
    backgroundColor: "var(--surface-raised)",
    color: "var(--text-muted)",
    borderColor: "var(--border-subtle)",
  }

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
          Tunnel
        </h1>
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          Local HTTPS pipes for remote MCP access. OAuth stays inside Pods.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {tunnel.providers.map((provider) => (
          <Card key={provider.provider} className="flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="ds-title text-base text-text-default capitalize">
                  {provider.provider}
                </span>
                <Badge
                  style={
                    provider.running
                      ? {
                          backgroundColor:
                            "color-mix(in srgb, var(--action-primary) 15%, transparent)",
                          color: "var(--action-primary)",
                          borderColor:
                            "color-mix(in srgb, var(--action-primary) 35%, transparent)",
                        }
                      : neutralBadgeStyle
                  }
                >
                  {provider.running ? "Running" : "Stopped"}
                </Badge>
              </div>
              <Badge style={neutralBadgeStyle}>
                {provider.installed ? "Installed" : "Not installed"}
              </Badge>
            </div>

            <div className="flex min-h-10 items-center gap-2 rounded-[7px] border border-border-subtle bg-surface-sunken px-3 py-2 text-xs">
              {provider.url ? (
                <>
                  <span className="min-w-0 flex-1 truncate text-text-default">
                    {provider.url}
                  </span>
                  <a
                    href={provider.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${provider.provider} URL`}
                    className="text-action-primary"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                </>
              ) : (
                <span className="text-text-muted">No active tunnel URL</span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                disabled={busy !== null || !provider.installed}
                onClick={() => void act(provider.provider, "start")}
              >
                <Play className="size-3.5" />
                Start
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy !== null || !provider.installed}
                onClick={() => void act(provider.provider, "restart")}
              >
                <RotateCcw className="size-3.5" />
                Restart
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy !== null || !provider.running}
                onClick={() => void act(provider.provider, "stop")}
              >
                <Square className="size-3.5" />
                Stop
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  )
}
