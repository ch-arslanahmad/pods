"""Unit tests for db/db_operations.py — CRUD, FTS search, filters, soft delete."""

import sqlite3
from datetime import date
from pathlib import Path

import pytest

from db import database, db_operations, migrate


@pytest.fixture
def pods_db(tmp_path, monkeypatch) -> Path:
    """Isolated migrated DB per test — pattern copied from tests/test_backup.py."""
    db_path = tmp_path / "pods.db"
    monkeypatch.setattr(database, "DB_PATH", db_path)

    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    migrate.run(connection=conn)
    conn.close()
    return db_path


# --- create / get -----------------------------------------------------------


def test_create_get_roundtrip(pods_db):
    pod_id = db_operations.create_pod("alpha", "content one", "proj-x", "general")
    assert pod_id > 0

    pod = db_operations.get_pod(pod_id)
    assert pod["id"] == pod_id
    assert pod["pod_name"] == "alpha"
    assert pod["content"] == "content one"
    assert pod["project"] == "proj-x"
    assert pod["category"] == "general"
    assert pod["deleted_at"] is None


def test_pin_state_and_filter_survive_updates(pods_db):
    first = db_operations.create_pod("pinned", "text", None, "general")
    second = db_operations.create_pod("other", "text", None, "general")
    assert db_operations.get_pod(first)["pinned"] is False
    assert db_operations.update_pod(first, pinned=True)["pinned"] is True
    assert [pod["id"] for pod in db_operations.find_pods(pinned=True)] == [first]
    assert db_operations.count_pods(pinned=True) == 1
    db_operations.update_pod(first, pinned=False)
    assert db_operations.find_pods(pinned=True) == []
    assert db_operations.get_pod(second)["pinned"] is False


def test_get_missing_pod_returns_none(pods_db):
    assert db_operations.get_pod(9999) is None


# --- search / filters -------------------------------------------------------


def test_find_fts_query(pods_db):
    db_operations.create_pod("kubernetes notes", "how to kubectl apply", None, "general")
    db_operations.create_pod("rust notes", "borrow checker lifetime", None, "general")

    rows = db_operations.find_pods(query="kubectl")
    assert len(rows) == 1
    assert rows[0]["pod_name"] == "kubernetes notes"


def test_find_category_and_project_filters(pods_db):
    db_operations.create_pod("a", "x", "proj-1", "cat-a")
    db_operations.create_pod("b", "y", "proj-1", "cat-b")
    db_operations.create_pod("c", "z", "proj-2", "cat-a")

    assert {p["pod_name"] for p in db_operations.find_pods(category="cat-a")} == {"a", "c"}
    assert {p["pod_name"] for p in db_operations.find_pods(project="proj-1")} == {"a", "b"}

    combined = db_operations.find_pods(category="cat-a", project="proj-1")
    assert [p["pod_name"] for p in combined] == ["a"]


def test_project_assignments_create_project_entities(pods_db):
    pod_id = db_operations.create_pod("a", "x", "proj-1", "cat-a")
    assert db_operations.list_projects() == ["proj-1"]

    db_operations.update_pod(pod_id, project="proj-2")
    assert db_operations.list_projects() == ["proj-1", "proj-2"]


def test_create_and_list_projects_includes_empty_projects(pods_db):
    db_operations.create_project("empty-project")

    assert db_operations.list_projects_with_counts() == [
        {"name": "empty-project", "pod_count": 0}
    ]
    assert db_operations.count_projects() == 1


def test_project_counts_only_active_pods_and_support_filters(pods_db):
    active_id = db_operations.create_pod("a", "x", "active", "cat-a")
    db_operations.create_pod("b", "y", "active", "cat-b")
    db_operations.create_pod("c", "z", "other", "cat-a")
    db_operations.delete_pod(active_id)

    assert db_operations.list_projects_with_counts(query="ACT", limit=1) == [
        {"name": "active", "pod_count": 1}
    ]


def test_rename_project_updates_pods_atomically(pods_db):
    active_id = db_operations.create_pod("a", "x", "old-name", "cat-a")
    deleted_id = db_operations.create_pod("b", "y", "old-name", "cat-b")
    db_operations.delete_pod(deleted_id)

    renamed = db_operations.rename_project("old-name", "new-name")

    assert renamed == {"name": "new-name", "pod_count": 1}
    assert db_operations.get_pod(active_id)["project"] == "new-name"
    assert db_operations.get_pod(deleted_id) is None
    assert db_operations.list_projects() == ["new-name"]
    rows = db_operations.db.get_connection().execute(
        "SELECT id, pod_name, content, category, deleted_at IS NOT NULL "
        "FROM pods ORDER BY id"
    ).fetchall()
    assert [tuple(row) for row in rows] == [
        (active_id, "a", "x", "cat-a", 0),
        (deleted_id, "b", "y", "cat-b", 1),
    ]


def test_rename_project_after_soft_delete_and_fts_optimize(pods_db):
    active_id = db_operations.create_pod("active", "live content", "old-name", "cat-a")
    deleted_id = db_operations.create_pod("deleted", "hidden content", "old-name", "cat-b")
    db_operations.delete_pod(deleted_id)

    conn = db_operations.db.get_connection()
    conn.execute("INSERT INTO pods_fts(pods_fts) VALUES('optimize')")
    conn.commit()

    renamed = db_operations.rename_project("old-name", "new-name")

    assert renamed == {"name": "new-name", "pod_count": 1}
    assert db_operations.get_pod(active_id)["project"] == "new-name"
    assert db_operations.get_pod(deleted_id) is None
    assert db_operations.find_pods(query="live") == [db_operations.get_pod(active_id)]
    assert db_operations.find_pods(query="hidden") == []
    row = conn.execute("SELECT project, deleted_at FROM pods WHERE id = ?", (deleted_id,)).fetchone()
    assert tuple(row) == ("new-name", row["deleted_at"])
    assert conn.execute("PRAGMA integrity_check").fetchone()[0] == "ok"


def test_rename_project_missing_and_conflict(pods_db):
    db_operations.create_project("existing")
    db_operations.create_project("target")

    assert db_operations.rename_project("missing", "new") is None
    with pytest.raises(sqlite3.IntegrityError):
        db_operations.rename_project("existing", "target")
    assert db_operations.list_projects() == ["existing", "target"]


def test_find_limit_offset_pagination(pods_db):
    for i in range(3):
        db_operations.create_pod(f"pod-{i}", f"content {i}", None, "general")

    page1 = db_operations.find_pods(limit=2, offset=0)
    page2 = db_operations.find_pods(limit=2, offset=2)

    assert len(page1) == 2
    assert len(page2) == 1
    ids = [p["id"] for p in page1 + page2]
    assert len(set(ids)) == 3  # pages never overlap


def test_find_can_sort_by_updated_at(pods_db):
    older_id = db_operations.create_pod("older", "c", None, "general")
    newer_id = db_operations.create_pod("newer", "c", None, "general")
    conn = db_operations.db.get_connection()
    conn.execute("UPDATE pods SET updated_at = '2025-01-01 00:00:00' WHERE id = ?", (older_id,))
    conn.execute("UPDATE pods SET updated_at = '2025-02-01 00:00:00' WHERE id = ?", (newer_id,))
    conn.commit()

    descending = db_operations.find_pods(sort_by="updated_at", sort_order="desc")
    ascending = db_operations.find_pods(sort_by="updated_at", sort_order="asc")

    assert [pod["id"] for pod in descending] == [newer_id, older_id]
    assert [pod["id"] for pod in ascending] == [older_id, newer_id]


def test_find_created_date_filters(pods_db):
    db_operations.create_pod("dated", "c", None, "general")
    today = date.today().isoformat()

    assert len(db_operations.find_pods(created_after=today)) == 1
    assert len(db_operations.find_pods(created_before=today)) == 1
    assert db_operations.find_pods(created_after="2999-01-01") == []
    assert db_operations.find_pods(created_before="2000-01-01") == []


# --- update -----------------------------------------------------------------


def test_update_fields_and_bumps_updated_at(pods_db):
    pod_id = db_operations.create_pod("name", "content", "proj", "cat")

    # stale updated_at so the bump is observable at second granularity
    conn = db_operations.db.get_connection()
    conn.execute("UPDATE pods SET updated_at = '2000-01-01 00:00:00' WHERE id = ?", (pod_id,))
    conn.commit()

    updated = db_operations.update_pod(pod_id, pod_name="renamed", content="new content")
    assert updated["pod_name"] == "renamed"
    assert updated["content"] == "new content"
    assert updated["category"] == "cat"  # untouched field stays
    assert updated["updated_at"] > "2000-01-01 00:00:00"


def test_update_without_fields_returns_none(pods_db):
    pod_id = db_operations.create_pod("n", "c", None, "cat")
    assert db_operations.update_pod(pod_id) is None


def test_update_missing_pod_returns_none(pods_db):
    assert db_operations.update_pod(9999, pod_name="x") is None


# --- soft delete ------------------------------------------------------------


def test_soft_delete_hides_pod_everywhere(pods_db):
    pod_id = db_operations.create_pod("gone", "vanished content", "proj-del", "cat-del")

    assert db_operations.delete_pod(pod_id) is True

    # hidden from get / find / FTS / category & project listings
    assert db_operations.get_pod(pod_id) is None
    assert all(p["id"] != pod_id for p in db_operations.find_pods())
    assert db_operations.find_pods(query="vanished") == []
    assert "cat-del" not in db_operations.list_categories()
    assert "proj-del" in db_operations.list_projects()

    # second delete reports failure
    assert db_operations.delete_pod(pod_id) is False
