import json
import sqlite3
from pathlib import Path

from starlette.applications import Starlette
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import FileResponse, JSONResponse, RedirectResponse, Response
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles

from auth import core, storage
from auth.endpoints import app as auth_app
from db import db_operations as db
from server import mcp
from tunnel import control as tunnel_control
from tunnel import status as tunnel_status

OPENAPI_SPEC = {
    "openapi": "3.0.0",
    "info": {"title": "Pods API", "version": "1.0.0", "description": "Personal semantic memory system. Stores and retrieves structured knowledge pods."},
    "paths": {
        "/api/ping": {
            "get": {"summary": "Health check", "responses": {"200": {"description": "pong"}}},
        },
        "/api/pods": {
            "get": {
                "summary": "List or search pods",
                "description": "List all pods, or filter by category/project. Use query for FTS5 full-text search on pod_name and content.",
                "parameters": [
                    {"name": "query", "in": "query", "schema": {"type": "string"}, "description": "FTS5 full-text search query"},
                    {"name": "category", "in": "query", "schema": {"type": "string"}, "description": "Filter by exact category"},
                    {"name": "project", "in": "query", "schema": {"type": "string"}, "description": "Filter by exact project"},
                    {"name": "limit", "in": "query", "schema": {"type": "integer", "default": 50, "minimum": 1, "maximum": 1000}},
                    {"name": "offset", "in": "query", "schema": {"type": "integer", "default": 0, "minimum": 0}},
                    {"name": "page", "in": "query", "schema": {"type": "integer", "default": 1, "minimum": 1}, "description": "1-based page number; takes precedence over limit/offset"},
                    {"name": "size", "in": "query", "schema": {"type": "integer", "default": 50, "minimum": 1, "maximum": 1000}},
                    {"name": "created_after", "in": "query", "schema": {"type": "string"}, "description": "Only pods created on/after this date (YYYY-MM-DD)"},
                    {"name": "created_before", "in": "query", "schema": {"type": "string"}, "description": "Only pods created on/before this date (YYYY-MM-DD)"},
                ],
                "responses": {"200": {"description": "Paginated pods with items, page, size, totalElements, totalPages, first, last"}},
            },
            "post": {
                "summary": "Create a new pod",
                "description": "Create a knowledge pod with pod_name, content, and category. Optionally assign to a project.",
                "requestBody": {
                    "required": True,
                    "content": {"application/json": {"schema": {
                        "type": "object",
                        "required": ["pod_name", "content", "category"],
                        "properties": {
                            "pod_name": {"type": "string"},
                            "content": {"type": "string"},
                            "category": {"type": "string"},
                            "project": {"type": "string"},
                        },
                    }}},
                },
                "responses": {"201": {"description": "Created pod ID"}},
            },
        },
        "/api/pods/{pod_id}": {
            "get": {
                "summary": "Get a pod by ID",
                "parameters": [{"name": "pod_id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                "responses": {"200": {"description": "Pod object"}, "404": {"description": "Not found"}},
            },
            "patch": {
                "summary": "Update an existing pod",
                "description": "Partial update — only provided fields are changed.",
                "parameters": [{"name": "pod_id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                "requestBody": {
                    "content": {"application/json": {"schema": {
                        "type": "object",
                        "properties": {
                            "pod_name": {"type": "string"},
                            "content": {"type": "string"},
                            "category": {"type": "string"},
                            "project": {"type": "string"},
                        },
                    }}},
                },
                "responses": {"200": {"description": "Updated pod"}, "404": {"description": "Not found"}},
            },
            "delete": {
                "summary": "Soft-delete a pod",
                "description": "Mark a pod as deleted. It becomes invisible to all queries but is not permanently removed.",
                "parameters": [{"name": "pod_id", "in": "path", "required": True, "schema": {"type": "integer"}}],
                "responses": {"200": {"description": "Deleted confirmation"}, "404": {"description": "Not found"}},
            },
        },
        "/api/categories": {
            "get": {"summary": "List all distinct categories", "responses": {"200": {"description": "List of category strings"}}},
        },
        "/api/projects": {
            "get": {
                "summary": "List distinct projects",
                "parameters": [
                    {"name": "query", "in": "query", "schema": {"type": "string"}, "description": "Case-insensitive substring filter on project name"},
                    {"name": "page", "in": "query", "schema": {"type": "integer", "default": 1, "minimum": 1}},
                    {"name": "size", "in": "query", "schema": {"type": "integer", "default": 50, "minimum": 1, "maximum": 1000}},
                ],
                "responses": {"200": {"description": "Paginated projects with items, page, size, totalElements, totalPages, first, last"}},
            },
        },
        "/api/oauth/status": {
            "get": {
                "summary": "Read-only connection status per platform",
                "description": "Newest active access token per client. No secrets or token values are returned.",
                "responses": {"200": {"description": "List of connection statuses"}},
            },
        },
        "/api/tunnel": {
            "get": {
                "summary": "Read-only tunnel status",
                "responses": {"200": {"description": "Provider status list"}},
            },
        },
        "/api/tunnel/{action}": {
            "post": {
                "summary": "Start, stop or restart a tunnel",
                "parameters": [
                    {
                        "name": "action",
                        "in": "path",
                        "required": True,
                        "schema": {"type": "string", "enum": ["start", "stop", "restart"]},
                    }
                ],
                "requestBody": {
                    "required": True,
                    "content": {
                        "application/json": {
                            "schema": {
                                "type": "object",
                                "required": ["provider"],
                                "properties": {
                                    "provider": {
                                        "type": "string",
                                        "enum": ["tailscale", "ngrok"],
                                    }
                                },
                            }
                        }
                    },
                },
                "responses": {"200": {"description": "Action result"}},
            },
        },
    },
}


async def _json(data, status=200):
    return JSONResponse({"success": True, "data": data}, status_code=status)


async def _error(msg, status=400):
    return JSONResponse({"success": False, "error": msg}, status_code=status)


def _page_params(params) -> tuple[int, int, int]:
    """Return (page, size, offset). Legacy limit/offset stays supported."""
    if "page" in params or "size" in params:
        page = int(params.get("page", 1))
        size = int(params.get("size", 50))
        if page < 1 or not 1 <= size <= 1000:
            raise ValueError("page must be >= 1 and size must be between 1 and 1000")
        return page, size, (page - 1) * size

    size = int(params.get("limit", 50))
    offset = int(params.get("offset", 0))
    if not 1 <= size <= 1000 or offset < 0:
        raise ValueError("limit must be between 1 and 1000 and offset must be >= 0")
    return offset // size + 1, size, offset


def _page_payload(items, page: int, size: int, total: int) -> dict:
    total_pages = max(1, (total + size - 1) // size)
    return {
        "items": items,
        "page": page,
        "size": size,
        "totalElements": total,
        "totalPages": total_pages,
        "first": page == 1,
        "last": page >= total_pages,
    }


async def ping(_request):
    return await _json("pong")


async def list_pods(request):
    params = request.query_params
    try:
        page, size, offset = _page_params(params)
    except ValueError as e:
        return await _error(str(e))

    filters = {
        "query": params.get("query"),
        "category": params.get("category"),
        "project": params.get("project"),
        "created_after": params.get("created_after"),
        "created_before": params.get("created_before"),
    }
    pods = db.find_pods(
        **filters,
        limit=size,
        offset=offset,
        sort_by=params.get("sort_by", "created_at"),
        sort_order=params.get("sort_order", "desc"),
    )
    total = db.count_pods(**filters)
    return await _json(_page_payload(pods, page, size, total))


async def get_pod(request):
    pod_id = int(request.path_params.get("pod_id", 0))
    pod = db.get_pod(pod_id)
    if pod is None:
        return await _error("Not found", 404)
    return await _json(pod)


async def create_pod(request):
    try:
        body = await request.json()
        pod_id = db.create_pod(
            pod_name=body["pod_name"],
            content=body["content"],
            category=body["category"],
            project=body.get("project"),
        )
        return await _json(db.get_pod(pod_id), 201)
    except KeyError as e:
        return await _error(f"Missing required field: {e}")
    except (json.JSONDecodeError, ValueError, sqlite3.Error) as e:
        return await _error(str(e))


async def update_pod(request):
    pod_id = int(request.path_params.get("pod_id", 0))
    try:
        body = await request.json()
        result = db.update_pod(
            pod_id=pod_id,
            pod_name=body.get("pod_name"),
            content=body.get("content"),
            project=body.get("project"),
            category=body.get("category"),
        )
        if result is None:
            return await _error("Not found", 404)
        return await _json(result)
    except (json.JSONDecodeError, ValueError, sqlite3.Error) as e:
        return await _error(str(e))


async def delete_pod(request):
    pod_id = int(request.path_params.get("pod_id", 0))
    deleted = db.delete_pod(pod_id)
    if not deleted:
        return await _error("Not found", 404)
    return await _json({"deleted": True})


async def list_categories(_request):
    return await _json(db.list_categories())


async def list_projects(request):
    params = request.query_params
    try:
        page, size, offset = _page_params(params)
    except ValueError as e:
        return await _error(str(e))

    query = params.get("query")
    projects = db.list_projects(query=query, limit=size, offset=offset)
    total = db.count_projects(query)
    return await _json(_page_payload(projects, page, size, total))


async def oauth_status(_request):
    return await _json(storage.get_oauth_status())


async def get_tunnel_status(_request):
    return await _json(tunnel_status())


async def post_tunnel_action(request):
    action = request.path_params.get("action")
    if action not in {"start", "stop", "restart"}:
        return await _error("Unknown tunnel action", 400)
    try:
        body = await request.json()
    except json.JSONDecodeError:
        return await _error("Invalid JSON")
    provider = body.get("provider")
    if provider not in {"tailscale", "ngrok"}:
        return await _error("Unknown tunnel provider")
    return await _json(tunnel_control(action, provider))


async def openapi_spec(_request= None):
    return JSONResponse(OPENAPI_SPEC)


class OAuthProtectionMiddleware(BaseHTTPMiddleware):
    """Enforce OAuth 2.1 Bearer authentication on /mcp (RFC 9728 & RFC 6749)."""

    async def dispatch(self, request, call_next) -> Response:
        if request.url.path == "/mcp":
            auth_header = request.headers.get("authorization")
            base_url = str(request.base_url).rstrip("/")

            # Unauthenticated: challenge with 401 and resource metadata location
            if not auth_header or not auth_header.startswith("Bearer "):
                return Response(
                    "Unauthorized",
                    status_code=401,
                    headers={
                        "WWW-Authenticate": (
                            f'Bearer resource_metadata="{base_url}/.well-known/oauth-protected-resource", '
                            'scope="pods:read pods:write"'
                        )
                    },
                )

            token = auth_header.split(" ", 1)[1]
            token_hash = core.hash_token(token)
            stored = storage.get_token(token_hash)

            if not stored or stored.token_type != "access":
                return Response(
                    "Invalid or expired token",
                    status_code=401,
                    headers={"WWW-Authenticate": 'Bearer error="invalid_token"'},
                )

            request.state.client_id = stored.client_id # for provenance tracking of the client making the request (useful later on)

        return await call_next(request)


UI_DIST = Path(__file__).resolve().parent / "ui" / "dist"


async def ui_root(_request):
    return RedirectResponse(url="/ui/")


async def ui_favicon(_request):
    return FileResponse(UI_DIST / "favicon.svg")


async def ui_spa(request):
    index_file = UI_DIST / "index.html"
    if not index_file.is_file():
        return Response(
            "Pods UI is not built. Run: cd ui && pnpm install && pnpm build",
            status_code=503,
        )
    return FileResponse(index_file)


def create_app() -> Starlette:
    routes = [
        Route("/", ui_root, methods=["GET"]),
        Route("/api/ping", ping, methods=["GET"]),
        Route("/api/pods", list_pods, methods=["GET"]),
        Route("/api/pods", create_pod, methods=["POST"]),
        Route("/api/pods/{pod_id}", get_pod, methods=["GET"]),
        Route("/api/pods/{pod_id}", update_pod, methods=["PATCH"]),
        Route("/api/pods/{pod_id}", delete_pod, methods=["DELETE"]),
        Route("/api/categories", list_categories, methods=["GET"]),
        Route("/api/projects", list_projects, methods=["GET"]),
        Route("/api/oauth/status", oauth_status, methods=["GET"]),
        Route("/api/tunnel", get_tunnel_status, methods=["GET"]),
        Route("/api/tunnel/{action}", post_tunnel_action, methods=["POST"]),
        Route("/api/openapi.json", openapi_spec, methods=["GET"]),
        Mount(
            "/ui/assets",
            app=StaticFiles(directory=UI_DIST / "assets", check_dir=False),
            name="ui-assets",
        ),
        Route("/ui/favicon.svg", ui_favicon, methods=["GET"]),
        Route("/ui", ui_root, methods=["GET"]),
        Route("/ui/{path:path}", ui_spa, methods=["GET"]),
        Mount("/", app=auth_app),
    ]

    app: Starlette = mcp.streamable_http_app()
    app.add_middleware(OAuthProtectionMiddleware) # adds requireenment of OAuth for /mcp
    app.routes.extend(routes)

    return app
