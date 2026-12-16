import sqlite3
import secrets
import time
from pathlib import Path
from typing import Callable

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import FileResponse, JSONResponse, RedirectResponse, Response
from starlette.staticfiles import StaticFiles

from auth import core, storage
from auth.endpoints import app as auth_app
from db import db_operations as db
from server import mcp
from tunnel import control as tunnel_control
from tunnel import status as tunnel_status


class PodCreate(BaseModel):
    pod_name: str
    content: str
    category: str
    project: str | None = None


class PodUpdate(BaseModel):
    pod_name: str | None = None
    content: str | None = None
    category: str | None = None
    project: str | None = None
    pinned: bool | None = None


class ProjectRequest(BaseModel):
    name: str


class TunnelActionRequest(BaseModel):
    provider: str


class OwnerLoginRequest(BaseModel):
    password: str


router = APIRouter()


def _json(data, status: int = 200) -> JSONResponse:
    return JSONResponse({"success": True, "data": data}, status_code=status)


def _error(msg: str, status: int = 400) -> JSONResponse:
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


@router.get("/api/ping", summary="Health check")
async def ping() -> JSONResponse:
    return _json("pong")


@router.get("/api/pods", summary="List or search pods")
async def list_pods(
    request: Request,
    query: str | None = None,
    category: str | None = None,
    project: str | None = None,
    projectless: bool = False,
    pinned: bool = False,
    limit: int = 50,
    offset: int = 0,
    page: int | None = None,
    size: int | None = None,
    created_after: str | None = None,
    created_before: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> JSONResponse:
    try:
        page_number, page_size, page_offset = _page_params(request.query_params)
    except ValueError as e:
        return _error(str(e))

    filters = {
        "query": query,
        "category": category,
        "project": project,
        "projectless": projectless,
        "pinned": pinned,
        "created_after": created_after,
        "created_before": created_before,
    }
    pods = db.find_pods(
        **filters,
        limit=page_size,
        offset=page_offset,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    total = db.count_pods(**filters)
    return _json(_page_payload(pods, page_number, page_size, total))


@router.get("/api/pods/{pod_id}", summary="Get a pod by ID")
async def get_pod(pod_id: int) -> JSONResponse:
    pod = db.get_pod(pod_id)
    if pod is None:
        return _error("Not found", 404)
    return _json(pod)


@router.post("/api/pods", status_code=201, summary="Create a new pod")
async def create_pod(body: PodCreate) -> JSONResponse:
    try:
        pod_id = db.create_pod(
            pod_name=body.pod_name,
            content=body.content,
            category=body.category,
            project=body.project,
        )
        return _json(db.get_pod(pod_id), 201)
    except (ValueError, sqlite3.Error) as e:
        return _error(str(e))


@router.patch("/api/pods/{pod_id}", summary="Update an existing pod")
async def update_pod(pod_id: int, body: PodUpdate) -> JSONResponse:
    try:
        fields = body.model_dump(exclude_unset=True)
        if "project" in fields and fields["project"] is None:
            fields["project"] = ""
        result = db.update_pod(pod_id=pod_id, **fields)
        if result is None:
            return _error("Not found", 404)
        return _json(result)
    except (ValueError, sqlite3.Error) as e:
        return _error(str(e))


@router.delete("/api/pods/{pod_id}", summary="Soft-delete a pod")
async def delete_pod(pod_id: int) -> JSONResponse:
    deleted = db.delete_pod(pod_id)
    if not deleted:
        return _error("Not found", 404)
    return _json({"deleted": True})


@router.get("/api/categories", summary="List categories")
async def list_categories() -> JSONResponse:
    return _json(db.list_categories())


@router.get("/api/projects", summary="List projects and active pod counts")
async def list_projects(
    request: Request,
    query: str | None = None,
    page: int | None = None,
    size: int | None = None,
    limit: int = 50,
    offset: int = 0,
) -> JSONResponse:
    try:
        page_number, page_size, page_offset = _page_params(request.query_params)
    except ValueError as e:
        return _error(str(e))

    projects = db.list_projects_with_counts(
        query=query, limit=page_size, offset=page_offset
    )
    payload = _page_payload(
        [project["name"] for project in projects],
        page_number,
        page_size,
        db.count_projects(query),
    )
    payload["counts"] = {
        project["name"]: project["pod_count"] for project in projects
    }
    return _json(payload)


@router.post("/api/projects", status_code=201, summary="Create an empty project")
async def create_project(body: ProjectRequest) -> JSONResponse:
    try:
        return _json(db.create_project(body.name), 201)
    except ValueError as e:
        return _error(str(e))
    except sqlite3.IntegrityError:
        return _error("Project already exists", 409)
    except sqlite3.Error as e:
        return _error(str(e), 500)


@router.patch("/api/projects/{name}", summary="Rename a project")
async def rename_project(name: str, body: ProjectRequest) -> JSONResponse:
    try:
        project = db.rename_project(name, body.name)
    except ValueError as e:
        return _error(str(e))
    except sqlite3.IntegrityError:
        return _error("Project already exists", 409)
    except sqlite3.Error as e:
        return _error(str(e), 500)
    if project is None:
        return _error("Not found", 404)
    return _json(project)


@router.get("/api/status", summary="API and database status")
async def get_status() -> JSONResponse:
    return _json(
        {
            "status": "ok",
            "pod_count": db.count_pods(),
            "project_count": db.count_projects(),
        }
    )


@router.get("/api/oauth/status", summary="Read-only OAuth connection status")
async def oauth_status() -> JSONResponse:
    return _json(storage.get_oauth_status())


def _owner_transport_allowed(request: Request) -> bool:
    if request.url.scheme == "https":
        return True
    return (
        request.url.hostname in {"localhost", "127.0.0.1", "::1"}
        and request.client is not None
        and request.client.host in {"127.0.0.1", "::1"}
    )


def _owner_origin_allowed(request: Request) -> bool:
    return request.headers.get("origin") == f"{request.url.scheme}://{request.url.netloc}"


@router.post("/api/owner/login", summary="Authenticate owner")
async def owner_login(request: Request, body: OwnerLoginRequest) -> JSONResponse:
    if not _owner_transport_allowed(request) or not _owner_origin_allowed(request):
        return _error("Secure same-origin access required", 403)
    now = time.monotonic()
    attempts = [stamp for stamp in getattr(request.app.state, "owner_attempts", []) if now - stamp < 300]
    request.app.state.owner_attempts = attempts
    if len(attempts) >= 5:
        return _error("Too many attempts", 429)
    owner = storage.get_owner()
    if owner is None or not core.verify_password(body.password, owner.password_hash, owner.salt):
        attempts.append(now)
        return _error("Invalid credentials", 401)
    attempts.clear()
    token = secrets.token_urlsafe(32)
    csrf = secrets.token_urlsafe(32)
    sessions = getattr(request.app.state, "owner_sessions", {})
    sessions = {key: value for key, value in sessions.items() if value[1] > now}
    sessions[core.hash_token(token)] = (csrf, now + 600)
    request.app.state.owner_sessions = sessions
    response = _json({"csrf": csrf})
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie("pods_owner", token, max_age=600, httponly=True,
                        secure=request.url.scheme == "https", samesite="strict", path="/api/owner")
    return response


@router.post("/api/owner/oauth/{client_id}/{action}", summary="Manage OAuth credentials")
async def owner_oauth_action(request: Request, client_id: str, action: str) -> JSONResponse:
    if not _owner_transport_allowed(request) or not _owner_origin_allowed(request):
        return _error("Secure same-origin access required", 403)
    token = request.cookies.get("pods_owner")
    sessions = getattr(request.app.state, "owner_sessions", {})
    session = sessions.get(core.hash_token(token)) if token else None
    if not session or session[1] <= time.monotonic():
        return _error("Owner authentication required", 401)
    if not secrets.compare_digest(request.headers.get("x-csrf-token", ""), session[0]):
        return _error("Invalid CSRF token", 403)
    if action not in {"revoke", "rotate"} or storage.get_client(client_id) is None:
        return _error("Not found", 404)
    if action == "rotate":
        secret = core.generate_token()
        if not storage.rotate_client_secret(client_id, core.hash_token(secret)):
            return _error("Rotation failed", 500)
        response = _json({"secret": secret})
    else:
        if not storage.revoke_client(client_id):
            return _error("Revocation failed", 500)
        response = _json({"revoked": True})
    response.headers["Cache-Control"] = "no-store"
    return response


@router.get("/api/tunnel", summary="Read-only tunnel status")
async def get_tunnel_status() -> JSONResponse:
    return _json(tunnel_status())


@router.post("/api/tunnel/{action}", summary="Start, stop or restart a tunnel")
async def post_tunnel_action(action: str, body: TunnelActionRequest) -> JSONResponse:
    if action not in {"start", "stop", "restart"}:
        return _error("Unknown tunnel action", 400)
    if body.provider not in {"tailscale", "ngrok"}:
        return _error("Unknown tunnel provider")
    return _json(tunnel_control(action, body.provider))


class OAuthProtectionMiddleware(BaseHTTPMiddleware):
    """Enforce OAuth 2.1 Bearer authentication on /mcp (RFC 9728 & RFC 6749)."""

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        if request.url.path == "/mcp":
            auth_header = request.headers.get("authorization")
            base_url = str(request.base_url).rstrip("/")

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

            request.state.client_id = stored.client_id

        return await call_next(request)


UI_DIST = Path(__file__).resolve().parent / "ui" / "dist"


def create_app() -> FastAPI:
    mcp_app = mcp.streamable_http_app()
    app = FastAPI(
        title="Pods API",
        version="1.0.0",
        description="Personal semantic memory system. Stores and retrieves structured knowledge pods.",
        openapi_url="/api/openapi.json",
        lifespan=mcp_app.router.lifespan_context,
    )
    app.add_middleware(OAuthProtectionMiddleware)
    app.router.routes.extend(mcp_app.routes)
    app.include_router(router)

    @app.exception_handler(RequestValidationError)
    async def request_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        errors = exc.errors()
        error = errors[0] if errors else {}
        if error.get("type") == "json_invalid":
            message = "Invalid JSON"
        elif error.get("type") == "missing" and error.get("loc", [None])[0] == "body":
            message = f"Missing required field: '{error['loc'][-1]}'"
        else:
            message = error.get("msg", "Invalid request")
        return _error(message, 400)

    @app.get("/", include_in_schema=False)
    async def ui_root() -> RedirectResponse:
        return RedirectResponse(url="/ui/")

    @app.get("/ui/favicon.svg", include_in_schema=False)
    async def ui_favicon() -> FileResponse:
        return FileResponse(UI_DIST / "favicon.svg")

    @app.get("/ui", include_in_schema=False)
    async def ui_index_redirect() -> RedirectResponse:
        return RedirectResponse(url="/ui/")

    app.mount(
        "/ui/assets",
        app=StaticFiles(directory=UI_DIST / "assets", check_dir=False),
        name="ui-assets",
    )

    @app.get("/ui/{path:path}", include_in_schema=False)
    async def ui_spa() -> Response:
        index_file = UI_DIST / "index.html"
        if not index_file.is_file():
            return Response(
                "Pods UI is not built. Run: cd ui && pnpm install && pnpm build",
                status_code=503,
            )
        return FileResponse(index_file)

    app.mount("/", app=auth_app)
    return app
