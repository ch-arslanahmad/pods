import { useState } from "react"
import {
  Copy,
  ExternalLink,
  LoaderCircle,
  Play,
  RotateCcw,
  Square,
  Unplug,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { api } from "@/lib/api"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"
import { formatTimestamp } from "@/lib/pods"

export function ConnectionsPage({ workspace }: { workspace: PodsWorkspace }) {
  const { connections, tunnel, metaErrors, runTunnelAction, refreshConnections } = workspace
  const [busy, setBusy] = useState<string | null>(null)
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({})
  const [ownerAction, setOwnerAction] = useState<{ id: string; name: string; action: "revoke" | "rotate" } | null>(null)
  const [password, setPassword] = useState("")
  const [secret, setSecret] = useState<string | null>(null)
  const [ownerError, setOwnerError] = useState("")
  const [ownerBusy, setOwnerBusy] = useState(false)
  const [copiedValue, setCopiedValue] = useState<string | null>(null)
  const copyValue = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedValue(label)
    } catch {
      setActionErrors((current) => ({
        ...current,
        clipboard: "Clipboard unavailable. Select and copy the value manually.",
      }))
    }
  }
  const closeOwner = () => {
    setOwnerAction(null)
    setPassword("")
    setSecret(null)
    setOwnerError("")
  }
  const confirmOwnerAction = async () => {
    if (!ownerAction || ownerBusy) return
    if (!window.isSecureContext) {
      setPassword("")
      setOwnerError("Use HTTPS or localhost before entering the owner password.")
      return
    }
    setOwnerBusy(true)
    setOwnerError("")
    try {
      const { csrf } = await api.ownerLogin(password)
      setPassword("")
      const result = await api.ownerOAuthAction(ownerAction.id, ownerAction.action, csrf)
      await refreshConnections()
      if (result.secret) setSecret(result.secret)
      else closeOwner()
    } catch (reason) {
      setPassword("")
      setOwnerError(reason instanceof Error ? reason.message : "Action failed")
    } finally {
      setOwnerBusy(false)
    }
  }

  const act = async (
    provider: string,
    action: "start" | "stop" | "restart"
  ) => {
    setBusy(`${provider}:${action}`)
    setActionErrors((current) => ({ ...current, [provider]: "" }))
    try {
      const result = await runTunnelAction(action, provider)
      if (!result.ok) {
        setActionErrors((current) => ({
          ...current,
          [provider]: result.error ?? `${provider} ${action} failed`,
        }))
      }
    } finally {
      setBusy(null)
    }
  }

  const connectedCount = connections.filter((item) => item.connected).length
  const runningCount = tunnel.providers.filter((item) => item.running).length
  const installedCount = tunnel.providers.filter((item) => item.installed).length

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">External access</p>
          <h1 className="ds-title text-3xl text-text-default sm:text-[38px]">
            Integrations
          </h1>
          <p className="mt-1 max-w-xl text-sm text-text-muted">
            Credentials, authorized platforms, and remote MCP access.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border border-border-subtle bg-border-subtle shadow-elevation-1">
          <div className="min-w-[122px] bg-surface-card px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-text-muted">OAuth</p>
            <p className="ds-title mt-1 text-lg text-text-default">
               {metaErrors.connections ? "Unavailable" : <>{connectedCount}<span className="ml-1 text-xs font-normal text-text-muted">/ {connections.length}</span></>}
            </p>
          </div>
          <div className="min-w-[122px] bg-surface-card px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-[0.12em] text-text-muted">Tunnels</p>
            <p className="ds-title mt-1 text-lg text-text-default">
               {metaErrors.tunnel ? "Unavailable" : <>{runningCount}<span className="ml-1 text-xs font-normal text-text-muted">/ {installedCount}</span></>}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,.55fr)]">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="ds-title text-base text-text-default">OAuth connections</h2>
              <p className="mt-0.5 text-xs text-text-muted">Platforms authorized to use Pods</p>
            </div>
          </div>

          <Card className="overflow-hidden">
            {metaErrors.connections ? (
              <div role="alert" className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <Unplug className="size-5 text-state-error" />
                <p className="text-sm font-medium text-text-default">Connection status unavailable</p>
                <p className="text-xs text-text-muted">{metaErrors.connections}</p>
                <Button size="sm" variant="secondary" onClick={() => void refreshConnections()}>Retry status</Button>
              </div>
            ) : connections.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                <Unplug className="size-5 text-text-muted" />
                <p className="text-sm font-medium text-text-default">No connectors registered</p>
                <p className="text-xs text-text-muted">
                  Run <code className="ds-mono">pod status</code>
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {connections.map((connection) => (
                  <div
                    key={connection.client_id}
                    className="grid grid-cols-[minmax(140px,1fr)_auto] items-center gap-4 px-4 py-3 sm:grid-cols-[minmax(140px,1fr)_120px_160px]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-default">
                        {connection.client_name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-text-muted">
                        {connection.client_id}
                      </p>
                    </div>

                    <Badge
                      style={
                        connection.connected
                          ? {
                              backgroundColor: "color-mix(in srgb, var(--state-success) 12%, transparent)",
                              color: "var(--state-success)",
                              borderColor: "color-mix(in srgb, var(--state-success) 30%, transparent)",
                            }
                          : {
                              backgroundColor: "var(--surface-raised)",
                              color: "var(--text-muted)",
                              borderColor: "var(--border-subtle)",
                            }
                      }
                    >
                      {connection.connected ? "Connected" : "Inactive"}
                    </Badge>

                    <div className="hidden text-right sm:block">
                      <p className="text-[10px] uppercase tracking-wide text-text-muted">Last used</p>
                      <p className="mt-0.5 text-xs text-text-default">
                        {formatTimestamp(connection.last_used_at)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => setOwnerAction({ id: connection.client_id, name: connection.client_name, action: "revoke" })}>Revoke</Button>
                      <Button size="sm" variant="secondary" onClick={() => setOwnerAction({ id: connection.client_id, name: connection.client_name, action: "rotate" })}>Rotate</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-xs font-medium text-text-default">OAuth CLI</h3>
              <p className="mt-0.5 text-[11px] text-text-muted">
                Status, revoke, and rotate credentials
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                "pod oauth status",
                "pod oauth revoke <platform>",
                "pod oauth rotate <platform>",
              ].map((command) => (
                <code
                  key={command}
                  className="ds-mono rounded-[7px] border border-border-subtle bg-surface-sunken px-2 py-1 text-[10px] text-text-default"
                >
                  {command}
                </code>
              ))}
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-3">
          <div>
            <h2 className="ds-title text-base text-text-default">Remote access</h2>
            <p className="mt-0.5 text-xs text-text-muted">Public tunnels for MCP</p>
          </div>

          {metaErrors.tunnel ? (
            <Card role="alert" className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <Unplug className="size-5 text-state-error" />
              <p className="text-xs font-medium text-text-default">Tunnel status unavailable</p>
              <p className="text-xs text-text-muted">{metaErrors.tunnel}</p>
              <Button size="sm" variant="secondary" onClick={() => void refreshConnections()}>Retry status</Button>
            </Card>
          ) : tunnel.providers.length === 0 ? (
            <Card className="flex flex-col items-center gap-2 px-4 py-8 text-center">
              <Unplug className="size-5 text-text-muted" />
              <p className="text-xs font-medium text-text-default">No tunnel providers detected</p>
            </Card>
          ) : tunnel.providers.map((provider) => {
            const action = busy?.startsWith(`${provider.provider}:`)
              ? busy.split(":")[1]
              : null

            return (
              <Card key={provider.provider} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="ds-title text-sm text-text-default capitalize">
                        {provider.provider}
                      </span>
                      <span
                        className="size-1.5 rounded-full"
                        style={{
                          backgroundColor: provider.running
                            ? "var(--state-success)"
                            : "var(--text-disabled)",
                        }}
                      />
                    </div>
                    <p className="mt-1 truncate text-[11px] text-text-muted">
                      {provider.url ??
                        (provider.installed
                          ? "No active URL"
                          : "Not installed")}
                    </p>
                  </div>

                  {provider.url && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void copyValue(provider.url!, `${provider.provider} URL`)}
                        aria-label={`Copy ${provider.provider} URL`}
                        className="text-text-muted transition-colors hover:text-action-primary"
                      >
                        {copiedValue === `${provider.provider} URL` ? "Copied" : <Copy className="size-3.5" />}
                      </button>
                      <a
                        href={provider.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${provider.provider} URL`}
                        className="text-text-muted transition-colors hover:text-action-primary"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    className="flex-1"
                    disabled={
                      busy !== null || !provider.installed || provider.running
                    }
                    onClick={() => void act(provider.provider, "start")}
                  >
                    {action === "start" ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <Play className="size-3.5" />
                    )}
                    {action === "start"
                      ? "Starting…"
                      : provider.running
                        ? "Running"
                        : "Start"}
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    disabled={busy !== null || !provider.installed}
                    onClick={() => void act(provider.provider, "restart")}
                    aria-label={
                      action === "restart"
                        ? `Restarting ${provider.provider}`
                        : `Restart ${provider.provider}`
                    }
                    title={action === "restart" ? "Restarting…" : "Restart"}
                  >
                    {action === "restart" ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <RotateCcw className="size-3.5" />
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    disabled={busy !== null || !provider.running}
                    onClick={() => void act(provider.provider, "stop")}
                    aria-label={
                      action === "stop"
                        ? `Stopping ${provider.provider}`
                        : `Stop ${provider.provider}`
                    }
                    title={action === "stop" ? "Stopping…" : "Stop"}
                  >
                    {action === "stop" ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <Square className="size-3.5" />
                    )}
                  </Button>
                </div>
                {action && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-2 text-[11px] text-text-muted"
                  >
                    {action === "start"
                      ? "Starting"
                      : action === "stop"
                        ? "Stopping"
                        : "Restarting"}{" "}
                    {provider.provider}…
                  </p>
                )}
                {actionErrors[provider.provider] && (
                  <p role="alert" className="mt-2 text-[11px] text-state-error">
                    {actionErrors[provider.provider]}
                  </p>
                )}
                {actionErrors.clipboard && (
                  <p role="alert" className="mt-2 text-[11px] text-state-error">
                    {actionErrors.clipboard}
                  </p>
                )}
              </Card>
            )
          })}

        </aside>
      </div>
      <Dialog open={ownerAction !== null} onOpenChange={(open) => { if (!open && !ownerBusy) closeOwner() }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{secret ? "New client secret" : `${ownerAction?.action === "rotate" ? "Rotate" : "Revoke"} ${ownerAction?.name}`}</DialogTitle></DialogHeader>
          {secret ? (
            <div>
              <p>Copy this secret now. It will not be shown again. Reconnect the client using this secret.</p>
              <code className="break-all">{secret}</code>
              <p className="mt-2 text-xs text-text-muted">Save the original client secret in your password manager. Pods will not show it again.</p>
              <Button type="button" variant="secondary" onClick={() => void copyValue(secret, "Client secret")}>
                <Copy className="size-3.5" />
                {copiedValue === "Client secret" ? "Copied" : "Copy secret"}
              </Button>
              <Button onClick={closeOwner}>Done</Button>
            </div>
          ) : (
            <form onSubmit={(event) => { event.preventDefault(); void confirmOwnerAction() }}>
              <p>{ownerAction?.action === "rotate"
                ? "This replaces the client secret, deletes pending codes, revokes existing tokens, and requires reconnection."
                : "This deletes pending codes and revokes existing tokens. The client registration remains."}</p>
              <label htmlFor="owner-password">Owner password</label>
              <Input id="owner-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
              {ownerError && <p role="alert">{ownerError}</p>}
              <Button type="submit" disabled={!password || ownerBusy}>Confirm {ownerAction?.action}</Button>
              <Button type="button" variant="secondary" disabled={ownerBusy} onClick={closeOwner}>Cancel</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
