"""REST-first data access for the CLI, with a direct SQLite fallback."""

import json
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode, urlsplit
from urllib.request import Request, urlopen

from db import db_operations as db

API_BASE_URL = "http://localhost:8000"
REQUEST_TIMEOUT = 2


class TransportError(Exception):
    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


class _ServerUnavailable(Exception):
    pass


def server_reachable(
    base_url: str | None = None, timeout: float = REQUEST_TIMEOUT
) -> bool:
    base_url = base_url or API_BASE_URL
    request = Request(f"{base_url.rstrip('/')}/api/ping", method="GET")
    try:
        with urlopen(request, timeout=timeout):
            return True
    except HTTPError:
        # Any HTTP response means the server answered; application errors must
        # not be mistaken for an unreachable server.
        return True
    except (URLError, TimeoutError, OSError):
        return False


class CLITransport:
    def __init__(
        self, base_url: str | None = None, timeout: float = REQUEST_TIMEOUT
    ):
        self.base_url = (base_url or API_BASE_URL).rstrip("/")
        self.timeout = timeout
        self.source = "rest" if server_reachable(self.base_url, timeout) else "local-db"
        self._warned = False
        if self.source == "local-db":
            self._warn_fallback()

    @property
    def endpoint(self) -> str:
        return urlsplit(self.base_url).netloc

    def source_line(self) -> str:
        if self.source == "rest":
            return f"via REST · {self.endpoint}"
        return "via local DB · server down"

    def _warn_fallback(self) -> None:
        if self._warned:
            return
        import sys

        print("warning: server unreachable, using local DB", file=sys.stderr)
        self._warned = True

    def _use_local_db(self) -> None:
        self.source = "local-db"
        self._warn_fallback()

    def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict | None = None,
        payload: dict | None = None,
    ) -> tuple[int, object]:
        url = f"{self.base_url}{path}"
        if params:
            url = f"{url}?{urlencode(params)}"
        data = json.dumps(payload).encode() if payload is not None else None
        request = Request(
            url,
            data=data,
            headers={
                "Accept": "application/json",
                "Content-Type": "application/json",
            },
            method=method,
        )
        try:
            with urlopen(request, timeout=self.timeout) as response:
                status = response.status
                body = response.read()
        except HTTPError as error:
            status = error.code
            body = error.read()
        except (URLError, TimeoutError, OSError) as error:
            raise _ServerUnavailable(str(error)) from error

        try:
            response_body = json.loads(body)
        except (json.JSONDecodeError, UnicodeDecodeError):
            raise TransportError(500, "Server returned invalid JSON") from None

        if not isinstance(response_body, dict):
            raise TransportError(500, "Server returned an invalid response")
        if status >= 400 or response_body.get("success") is False:
            message = (
                response_body.get("error")
                or response_body.get("message")
                or f"HTTP {status}"
            )
            raise TransportError(status, str(message))
        return status, response_body.get("data")

    def _call(
        self,
        method: str,
        path: str,
        *,
        fallback,
        params: dict | None = None,
        payload: dict | None = None,
        write: bool = False,
    ) -> tuple[int, object]:
        if self.source == "local-db":
            return fallback()

        try:
            return self._request(method, path, params=params, payload=payload)
        except _ServerUnavailable as error:
            if write:
                raise TransportError(
                    503,
                    "Server connection failed while sending a write; the result "
                    "is unknown. Check before retrying.",
                ) from error
            self._use_local_db()
            return fallback()

    def find_pods(
        self,
        *,
        query: str | None = None,
        category: str | None = None,
        project: str | None = None,
        created_after: str | None = None,
        created_before: str | None = None,
        limit: int = 50,
        offset: int = 0,
        sort_by: str = "created_at",
        sort_order: str = "desc",
        pinned: bool = False,
    ) -> list[dict]:
        filters = {
            "query": query,
            "category": category,
            "project": project,
            "created_after": created_after,
            "created_before": created_before,
            "limit": limit,
            "offset": offset,
            "sort_by": sort_by,
            "sort_order": sort_order,
            "pinned": pinned,
        }
        params = {key: value for key, value in filters.items() if value is not None}
        _, result = self._call(
            "GET",
            "/api/pods",
            params=params,
            fallback=lambda: (
                200,
                db.find_pods(
                    query=query,
                    category=category,
                    project=project,
                    created_after=created_after,
                    created_before=created_before,
                    limit=limit,
                    offset=offset,
                    sort_by=sort_by,
                    sort_order=sort_order,
                    pinned=pinned,
                ),
            ),
        )
        if isinstance(result, dict):
            return result["items"]
        return result

    def get_pod(self, pod_id: int) -> dict | None:
        try:
            _, pod = self._call(
                "GET",
                f"/api/pods/{pod_id}",
                fallback=lambda: (200, db.get_pod(pod_id)),
            )
        except TransportError as error:
            if error.status == 404:
                return None
            raise
        return pod

    def create_pod(
        self, *, pod_name: str, content: str, category: str, project: str | None
    ) -> tuple[int, dict]:
        def fallback():
            pod_id = db.create_pod(pod_name, content, project, category)
            return 201, db.get_pod(pod_id)

        return self._call(
            "POST",
            "/api/pods",
            payload={
                "pod_name": pod_name,
                "content": content,
                "category": category,
                "project": project,
            },
            fallback=fallback,
            write=True,
        )

    def update_pod(self, pod_id: int, **fields) -> tuple[int, dict | None]:
        payload = {key: value for key, value in fields.items() if value is not None}
        return self._call(
            "PATCH",
            f"/api/pods/{pod_id}",
            payload=payload,
            fallback=lambda: (
                200,
                db.update_pod(
                    pod_id=pod_id,
                    pod_name=fields.get("pod_name"),
                    content=fields.get("content"),
                    project=fields.get("project"),
                    category=fields.get("category"),
                    pinned=fields.get("pinned"),
                ),
            ),
            write=True,
        )

    def delete_pod(self, pod_id: int) -> tuple[int, dict]:
        return self._call(
            "DELETE",
            f"/api/pods/{pod_id}",
            fallback=lambda: (200, {"deleted": db.delete_pod(pod_id)}),
            write=True,
        )

    def list_projects(self) -> list[dict]:
        if self.source == "local-db":
            return db.list_projects_with_counts()

        projects: list[dict] = []
        page = 1
        while True:
            _, result = self._call(
                "GET",
                "/api/projects",
                params={"page": page, "size": 1000},
                fallback=lambda: (200, db.list_projects_with_counts()),
            )
            if isinstance(result, list):
                return result

            counts = result.get("counts", {})
            projects.extend(
                {"name": name, "pod_count": counts.get(name, 0)}
                for name in result["items"]
            )
            if result["last"]:
                return projects
            page += 1

    def create_project(self, name: str) -> tuple[int, dict]:
        return self._call(
            "POST",
            "/api/projects",
            payload={"name": name},
            fallback=lambda: (201, db.create_project(name)),
            write=True,
        )

    def rename_project(self, old_name: str, new_name: str) -> tuple[int, dict | None]:
        path = f"/api/projects/{quote(old_name, safe='')}"
        try:
            return self._call(
                "PATCH",
                path,
                payload={"name": new_name},
                fallback=lambda: (200, db.rename_project(old_name, new_name)),
                write=True,
            )
        except TransportError as error:
            if error.status == 404:
                return 404, None
            raise
