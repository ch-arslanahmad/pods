import { Unplug } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { PodsWorkspace } from "@/hooks/usePodsWorkspace"
import { formatTimestamp } from "@/lib/pods"

export function ConnectionsPage({ workspace }: { workspace: PodsWorkspace }) {
  const { connections } = workspace

  return (
    <section className="flex flex-col gap-4">
      <div>
        <h1 className="ds-title text-2xl text-text-default sm:text-3xl">
          Connections
        </h1>
        <p className="mt-1 text-xs text-text-muted sm:text-sm">
          Read-only connector status. Tokens and secrets are never shown here.
        </p>
      </div>

      <Card className="overflow-hidden">
        {connections.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <Unplug className="size-5 text-text-muted" />
            <p className="text-sm font-medium text-text-default">
              No connectors registered
            </p>
            <p className="text-xs text-text-muted">
              Run <code className="ds-mono">pod status</code> to inspect the
              server configuration.
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Platform</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Connected</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead>Expires</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {connections.map((connection) => (
                <TableRow key={connection.client_id}>
                  <TableCell className="font-medium">
                    {connection.client_name}
                  </TableCell>
                  <TableCell>
                    <Badge
                      style={
                        connection.connected
                          ? {
                              backgroundColor:
                                "color-mix(in srgb, var(--action-primary) 15%, transparent)",
                              color: "var(--action-primary)",
                              borderColor:
                                "color-mix(in srgb, var(--action-primary) 35%, transparent)",
                            }
                          : {
                              backgroundColor: "var(--surface-raised)",
                              color: "var(--text-muted)",
                              borderColor: "var(--border-subtle)",
                            }
                      }
                    >
                      {connection.connected ? "Connected" : "Not connected"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-text-muted">
                    {formatTimestamp(connection.connected_at)}
                  </TableCell>
                  <TableCell className="text-text-muted">
                    {formatTimestamp(connection.last_used_at)}
                  </TableCell>
                  <TableCell className="text-text-muted">
                    {formatTimestamp(connection.expires_at)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="ds-title text-sm text-text-default">CLI actions</h2>
        <p className="mt-1 text-xs text-text-muted">
          OAuth status and per-platform revocation/rotation are CLI-only in this
          release. Rotation prints a new secret once; reconnect after rotating.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            "pod oauth status",
            "pod revoke <platform>",
            "pod oauth rotate <platform>",
          ].map((command) => (
            <code
              key={command}
              className="ds-mono rounded-[7px] border border-border-subtle bg-surface-sunken px-2.5 py-1.5 text-xs text-text-default"
            >
              {command}
            </code>
          ))}
        </div>
      </Card>
    </section>
  )
}
