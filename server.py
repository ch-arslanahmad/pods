import argparse
import sys

from pydantic import Field
from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

from db import db_operations as db

# Hints read by ChatGPT/Gemini to badge tools read vs write (MCP ToolAnnotations)
READ = ToolAnnotations(readOnlyHint=True, openWorldHint=False)
WRITE = ToolAnnotations(readOnlyHint=False, destructiveHint=False, openWorldHint=False)
DELETE = ToolAnnotations(readOnlyHint=False, destructiveHint=True, openWorldHint=False)

mcp = FastMCP(
    name="pods",
    instructions="Personal semantic memory system. Stores and retrieves structured knowledge pods across AI tools and sessions.",
    host="0.0.0.0",
)  # 0.0.0.0 required for ngrok tunnel — 127.0.0.1 triggers DNS rebinding protection that blocks ngrok's Host header


@mcp.tool(
    description="Add a new knowledge pod. Provide pod_name, category, content & project(optional). Returns the created pod.",
    annotations=WRITE,
)
def pods_add(
    pod_name: str = Field(min_length=1, max_length=200),
    content: str = Field(min_length=1),
    category: str = Field(min_length=1, max_length=100),
    project: str | None = None,
) -> dict:
    pod_id = db.create_pod(pod_name, content, project, category)
    return {
    "message": "pod created",
    "pod_id": pod_id
    }

@mcp.tool(
    description="Retrieve a pod by unique ID. Returns None if not found or soft-deleted.",
    annotations=READ,
)
def pods_get(
    pod_id: int = Field(gt=0),
) -> dict | None:
    return db.get_pod(pod_id)


@mcp.tool(
    description="Update fields on an existing pod (partial update)",
    annotations=WRITE,
)
def pods_update(
    pod_id: int = Field(gt=0),
    pod_name: str | None = Field(None, min_length=1, max_length=200),
    content: str | None = Field(None, min_length=1),
    project: str | None = None,
    category: str | None = Field(None, min_length=1, max_length=100),
) -> dict | None:
    return db.update_pod(pod_id, pod_name, content, project, category)


@mcp.tool(
    description="Soft-delete a pod by ID. hidden but not permanently removed.",
    annotations=DELETE,
)
def pods_delete(
    pod_id: int = Field(gt=0),
) -> dict:
    return {"deleted": db.delete_pod(pod_id), "id": pod_id}


@mcp.tool(
    description="List all distinct category labels used across pods.",
    annotations=READ,
)
def pods_list_categories() -> list[str]:
    return db.list_categories()


@mcp.tool(
    description="Search or list pods. Provide query for FTS5 full-text search (matches pod_name/content), or use category/project to filter. created_after/created_before filter by date (YYYY-MM-DD). Returns newest first with 50 results, to get more results, increase the limit variable.",
    annotations=READ,
)
def pods_find(
    query: str | None = None,
    category: str | None = None,
    project: str | None = None,
    limit: int = Field(default=50, ge=1),
    offset: int = Field(default=0, ge=0),
    created_after: str | None = None,
    created_before: str | None = None,
) -> list[dict]:
    return db.find_pods(
        query=query,
        category=category,
        project=project,
        limit=limit,
        offset=offset,
        created_after=created_after,
        created_before=created_before,
    )


@mcp.tool(
    description="List all distinct project labels used across pods.",
    annotations=READ,
)
def pods_list_projects() -> list[str]:
    return db.list_projects()


@mcp.tool(
    description="Health check. 'pong' if alive.",
    annotations=READ,
)
def pods_ping() -> str:
    return "pong"


@mcp.prompt()
def pods_project_context(project: str) -> str:
    pods = db.find_pods(project=project)
    if not pods:
        return f"No pods found for project '{project}'."

    lines = [f"Project context: {project}", f"Total pods: {len(pods)}", ""]
    for p in pods:
        lines.append(f"[{p['category']}] {p['pod_name']}: {p['content']}")

    return "\n".join(lines)


if __name__ == "__main__":
    try:
        db.ensure_schema()
    except Exception as e:
        print(f"migration failed: {e}", file=sys.stderr, flush=True)
        raise SystemExit(1)

    parser = argparse.ArgumentParser()
    parser.add_argument("--http", action="store_true", help="Run in HTTP mode (SSE + REST API)")
    parser.add_argument("--seed", action="store_true", help="Load seed data from db/seed.json")
    parser.add_argument("--port", type=int, default=8000, help="Port for HTTP mode (default: 8000)")
    parser.add_argument("--host", default="0.0.0.0", help="Host for HTTP mode (default: 0.0.0.0)")
    args = parser.parse_args()

    if args.seed:
        n = db.seed_db()
        print(f"Seeded {n} pods from seed.json", file=sys.stderr)

    if args.http:
        import uvicorn
        from pathlib import Path
        from api import create_app

        ui_index = Path(__file__).resolve().parent / "ui" / "dist" / "index.html"
        if not ui_index.is_file():
            print("warning: Pods UI is not built; run: cd ui && pnpm install && pnpm build", file=sys.stderr, flush=True)

        app = create_app()
        uvicorn.run(app, host=args.host, port=args.port)
    else:
        mcp.run(transport="stdio")
