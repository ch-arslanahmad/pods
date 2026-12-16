interface ApiEnvelope<T> {
  success: boolean
  data?: T
  error?: string
}

export class ApiError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError("Pods API is unavailable")
  }

  let payload: ApiEnvelope<T> | null = null
  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    // Some error responses are plain text.
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(payload?.error ?? `Request failed (${response.status})`)
  }
  if (!payload || payload.data === undefined) {
    throw new ApiError("Malformed API response")
  }
  return payload.data
}

export interface ApiPod {
  id: number
  pod_name: string
  content: string
  project: string | null
  category: string
  pinned: boolean
  created_at: string
  updated_at: string
  deleted_at?: string | null
}

export interface ConnectionStatus {
  client_id: string
  client_name: string
  connected: boolean
  connected_at: string | null
  last_used_at: string | null
  expires_at: string | null
}

export interface TunnelProviderStatus {
  provider: string
  installed: boolean
  running: boolean
  url: string | null
}

export interface TunnelStatus {
  providers: TunnelProviderStatus[]
}

export interface TunnelActionResult {
  provider: string
  action: string
  ok: boolean
  url: string | null
  error: string | null
}

export interface Page<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface PodQuery {
  query?: string
  category?: string
  project?: string
  projectless?: boolean
  pinned?: boolean
  limit?: number
  offset?: number
  page?: number
  size?: number
  created_after?: string
  sort_by?: string
  sort_order?: string
}

export interface ProjectQuery {
  query?: string
  page?: number
  size?: number
}

function toSearchParams(query: PodQuery | ProjectQuery): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value))
    }
  }
  return params
}

export const api = {
  ping: () => request<string>("/api/ping"),
  listPods: (query: PodQuery) =>
    request<Page<ApiPod>>(`/api/pods?${toSearchParams(query).toString()}`),
  getPod: (id: string) => request<ApiPod>(`/api/pods/${encodeURIComponent(id)}`),
  createPod: (body: {
    pod_name: string
    content: string
    category: string
    project?: string | null
  }) =>
    request<ApiPod>("/api/pods", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updatePod: (
    id: string,
    body: {
      pod_name?: string
      content?: string
      category?: string
      project?: string | null
      pinned?: boolean
    }
  ) =>
    request<ApiPod>(`/api/pods/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  deletePod: (id: string) =>
    request<{ deleted: boolean }>(`/api/pods/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  listCategories: () => request<string[]>("/api/categories"),
  listProjects: (query: ProjectQuery = {}) =>
    request<Page<string> & { counts: Record<string, number> }>(`/api/projects?${toSearchParams(query).toString()}`),
  createProject: (name: string) =>
    request<{ name: string; pod_count: number }>("/api/projects", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),
  renameProject: (oldName: string, name: string) =>
    request<{ name: string; pod_count: number }>(`/api/projects/${encodeURIComponent(oldName)}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),
  oauthStatus: () => request<ConnectionStatus[]>("/api/oauth/status"),
  ownerLogin: (password: string) =>
    request<{ csrf: string }>("/api/owner/login", {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({ password }),
    }),
  ownerOAuthAction: (clientId: string, action: "revoke" | "rotate", csrf: string) =>
    request<{ secret?: string; revoked?: boolean }>(
      `/api/owner/oauth/${encodeURIComponent(clientId)}/${action}`,
      { method: "POST", cache: "no-store", headers: { "X-CSRF-Token": csrf } }
    ),
  tunnelStatus: () => request<TunnelStatus>("/api/tunnel"),
  tunnelAction: (action: "start" | "stop" | "restart", provider: string) =>
    request<TunnelActionResult>(`/api/tunnel/${action}`, {
      method: "POST",
      body: JSON.stringify({ provider }),
    }),
}
