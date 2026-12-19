import json
import sqlite3 as sql
from datetime import datetime
from pathlib import Path
from sqlite3 import Row

from . import database as db


# apply pending migrations (schema = migrations, not "create db")
def ensure_schema():
    from . import migrate

    migrate.run()


def backup(dest_dir: Path = Path("backups")) -> Path:
    dest_dir = db.DB_PATH.parent / dest_dir

    dest_dir.mkdir(parents=True, exist_ok=True)
    src = db.get_connection()

    # microseconds — two backups in the same second must never collide
    # (a colliding auto-backup would overwrite the file restore() is reading)
    dest = dest_dir / f"pods-{datetime.now():%Y-%m-%d_%H-%M-%S-%f}.db"

    dst = sql.connect(dest)
    src.backup(dst)
    dst.close()  # file-local conn; src is the shared cached conn
    return dest


def restore(backup_path: Path) -> None:
    if not backup_path.exists():
        raise sql.DatabaseError(f"backup file not found: {backup_path}")

    # pre-flight: never touch live db until backup proven good
    src = sql.connect(backup_path)
    try:
        status = src.execute("PRAGMA integrity_check").fetchone()[0]
        tables = src.execute("SELECT COUNT(*) FROM sqlite_master").fetchone()[0]
    except sql.DatabaseError as e:
        src.close()
        raise sql.DatabaseError(f"not a valid sqlite backup: {backup_path}") from e
    if status != "ok":
        src.close()
        raise sql.DatabaseError(f"backup file corrupt: {backup_path} ({status})")
    if tables == 0:
        src.close()
        raise sql.DatabaseError(f"not a pods backup (no tables): {backup_path}")

    # snapshot current db before overwriting — insurance if restore goes wrong
    backup()

    dst = db.get_connection()
    src.backup(dst)
    src.close()  # file-local conn; dst is the shared cached conn


def create_pod(pod_name: str, content: str, project: str | None, category: str) -> int:
    conn = db.get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            """
        INSERT INTO pods (pod_name, content, project, category)
        VALUES (?, ?, ?, ?)
    """,
            (pod_name, content, project, category),
        )
        # timestamps handled by DB triggers

        conn.commit()
    except sql.Error:
        conn.rollback()  # cached conn: don't leave a half-open txn behind
        raise
    pod_id: int = (
        cursor.lastrowid if cursor.lastrowid else -1
    )  # get the id of the newly created pod
    return pod_id


def get_pod(pod_id: int) -> dict | None:
    conn = db.get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM pods WHERE id = ? AND deleted_at IS NULL", (pod_id,))
    row: Row = cursor.fetchone()

    if row:
        pod = dict(row)
        pod["pinned"] = bool(pod["pinned"])
        return pod
    else:
        return None


def _pod_filter_sql(
    query: str | None,
    category: str | None,
    project: str | None,
    created_after: str | None,
    created_before: str | None,
    projectless: bool = False,
    pinned: bool = False,
) -> tuple[str, list]:
    if query:
        sql = (
            " FROM pods p JOIN pods_fts fts ON p.id = fts.ROWID"
            " WHERE pods_fts MATCH ? AND p.deleted_at IS NULL"
        )
        params: list = [query]
    else:
        sql = " FROM pods p WHERE p.deleted_at IS NULL"
        params = []

    if category:
        sql += " AND p.category = ?"
        params.append(category)
    if project:
        sql += " AND p.project = ?"
        params.append(project)
    if projectless:
        sql += " AND p.project IS NULL"
    if pinned:
        sql += " AND p.pinned = 1"
    if created_after:
        sql += " AND date(p.created_at) >= date(?)"
        params.append(created_after)
    if created_before:
        sql += " AND date(p.created_at) <= date(?)"
        params.append(created_before)

    return sql, params


def find_pods(
    query: str | None = None,
    category: str | None = None,
    project: str | None = None,
    limit: int = 50,
    offset: int = 0,
    created_after: str | None = None,
    created_before: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    projectless: bool = False,
    pinned: bool = False,
) -> list[dict]:
    sort_columns = {
        "created_at": "created_at",
        "updated_at": "updated_at",
        "pod_name": "pod_name",
    }
    sort_column = sort_columns.get(sort_by, "created_at")
    sort_direction = "ASC" if sort_order.lower() == "asc" else "DESC"

    base, params = _pod_filter_sql(
        query, category, project, created_after, created_before, projectless, pinned
    )
    cursor = db.get_connection().cursor()
    cursor.execute(
        f"SELECT p.*{base} ORDER BY p.{sort_column} {sort_direction}, p.id DESC LIMIT ? OFFSET ?",
        [*params, limit, offset],
    )
    pods = [dict(row) for row in cursor.fetchall()]
    for pod in pods:
        pod["pinned"] = bool(pod["pinned"])
    return pods


def count_pods(
    query: str | None = None,
    category: str | None = None,
    project: str | None = None,
    created_after: str | None = None,
    created_before: str | None = None,
    projectless: bool = False,
    pinned: bool = False,
) -> int:
    base, params = _pod_filter_sql(
        query, category, project, created_after, created_before, projectless, pinned
    )
    cursor = db.get_connection().cursor()
    cursor.execute(f"SELECT COUNT(*){base}", params)
    return cursor.fetchone()[0]


def count_non_project_pods() -> int:
    """Count active pods without a project."""
    conn = db.get_connection()
    return conn.execute(
        "SELECT COUNT(*) FROM pods WHERE deleted_at IS NULL AND project IS NULL"
    ).fetchone()[0]


def update_pod(
    pod_id: int,
    pod_name: str | None = None,
    content: str | None = None,
    project: str | None = None,
    category: str | None = None,
    pinned: bool | None = None,
) -> dict | None:

    if all(value is None for value in (pod_name, content, project, category, pinned)):
        return None

    conn = db.get_connection()
    cursor = conn.cursor()

    fields = []
    params: list = []

    if pod_name is not None:
        fields.append("pod_name = ?")
        params.append(pod_name)
    if content is not None:
        fields.append("content = ?")
        params.append(content)
    if project is not None:
        fields.append("project = ?")
        params.append(None if project == "" else project)
    if category is not None:
        fields.append("category = ?")
        params.append(category)
    if pinned is not None:
        fields.append("pinned = ?")
        params.append(int(pinned))

    fields.append("updated_at = datetime('now', 'localtime')")

    params.append(pod_id)  # added ID for the WHERE clause

    try:
        cursor.execute(
            f"UPDATE pods SET {', '.join(fields)} WHERE id = ? AND deleted_at IS NULL",
            params,
        )
        conn.commit()
    except sql.Error:
        conn.rollback()
        raise

    return get_pod(pod_id)


def delete_pod(pod_id: int) -> bool:
    conn = db.get_connection()
    cursor = conn.cursor()

    try:
        cursor.execute(
            "UPDATE pods SET deleted_at = datetime('now', 'localtime'), "
            "updated_at = datetime('now', 'localtime') "
            "WHERE id = ? AND deleted_at IS NULL",
            (pod_id,),
        )  # soft delete
        conn.commit()
    except sql.Error:
        conn.rollback()
        raise
    return cursor.rowcount > 0


def list_categories() -> list[str]:
    conn = db.get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT DISTINCT category FROM pods WHERE deleted_at IS NULL ORDER BY category"
    )
    rows = cursor.fetchall()

    results = [r["category"] for r in rows]

    return results


def list_projects(
    query: str | None = None, limit: int | None = None, offset: int = 0
) -> list[str]:
    return [
        project["name"]
        for project in list_projects_with_counts(query, limit, offset)
    ]


def list_projects_with_counts(
    query: str | None = None, limit: int | None = None, offset: int = 0
) -> list[dict]:
    statement = (
        "SELECT projects.name, COUNT(pods.id) AS pod_count "
        "FROM projects LEFT JOIN pods "
        "ON pods.project = projects.name AND pods.deleted_at IS NULL"
    )
    params: list = []
    if query:
        statement += " WHERE LOWER(projects.name) LIKE LOWER(?)"
        params.append(f"%{query}%")
    statement += " GROUP BY projects.name ORDER BY projects.name"
    if limit is not None:
        statement += " LIMIT ? OFFSET ?"
        params.extend([limit, offset])

    cursor = db.get_connection().cursor()
    cursor.execute(statement, params)
    return [dict(row) for row in cursor.fetchall()]


def count_projects(query: str | None = None) -> int:
    statement = "SELECT COUNT(*) FROM projects"
    params: list = []
    if query:
        statement += " WHERE LOWER(name) LIKE LOWER(?)"
        params.append(f"%{query}%")

    cursor = db.get_connection().cursor()
    cursor.execute(statement, params)
    return cursor.fetchone()[0]


def get_project(name: str) -> dict | None:
    cursor = db.get_connection().cursor()
    cursor.execute(
        "SELECT projects.name, COUNT(pods.id) AS pod_count "
        "FROM projects LEFT JOIN pods "
        "ON pods.project = projects.name AND pods.deleted_at IS NULL "
        "WHERE projects.name = ? GROUP BY projects.name",
        (name,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def create_project(name: str) -> dict:
    if not name or not name.strip():
        raise ValueError("Project name cannot be empty.")

    conn = db.get_connection()
    try:
        conn.execute("INSERT INTO projects (name) VALUES (?)", (name,))
        conn.commit()
    except sql.Error:
        conn.rollback()
        raise
    return get_project(name)


def rename_project(old_name: str, new_name: str) -> dict | None:
    if not new_name or not new_name.strip():
        raise ValueError("Project name cannot be empty.")

    conn = db.get_connection()
    try:
        conn.execute("BEGIN IMMEDIATE")
        exists = conn.execute(
            "SELECT 1 FROM projects WHERE name = ?", (old_name,)
        ).fetchone()
        if exists is None:
            conn.rollback()
            return None
        if old_name != new_name:
            conn.execute(
                "UPDATE projects SET name = ? WHERE name = ?",
                (new_name, old_name),
            )
            conn.execute(
                "UPDATE pods SET project = ?, "
                "updated_at = datetime('now', 'localtime') WHERE project = ?",
                (new_name, old_name),
            )
        conn.commit()
    except sql.Error:
        conn.rollback()
        raise
    return get_project(new_name)


def seed_db() -> int:
    conn = db.get_connection()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) FROM pods")
    if cursor.fetchone()[0] > 0:
        return 0

    seed_path = Path(__file__).parent / "seed.json"
    if not seed_path.exists():
        print("seed.json not found, skipping", file=__import__("sys").stderr)
        return 0

    pods = json.loads(seed_path.read_text())
    count = 0
    try:
        for pod in pods:
            cursor.execute(
                """
            INSERT INTO pods (pod_name, content, category, project)
            VALUES (?, ?, ?, ?)
        """,
                (pod["pod_name"], pod["content"], pod["category"], pod.get("project")),
            )
            count += 1
        conn.commit()
    except sql.Error:
        conn.rollback()
        raise
    return count
