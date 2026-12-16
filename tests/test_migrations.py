import pytest
import sqlite3
import shutil
import importlib
from pathlib import Path

from db import migrate


def count_applied(conn: sqlite3.Connection) -> int:
    return conn.execute(f"SELECT COUNT(*) FROM {migrate.MIGRATIONS_TABLE}").fetchone()[0]


def migration_count() -> int:
    """Number of real migration files (excludes __init__ etc)."""
    mdir = Path(__file__).parent.parent / "db" / "migrations"
    return len([p for p in mdir.glob("*.py") if not p.name.startswith("_")])


class TestSchema:
    def test_pin_migration_defaults_existing_pods_to_unpinned(self, conn):
        conn.execute("CREATE TABLE pods (id INTEGER PRIMARY KEY)")
        conn.execute("INSERT INTO pods (id) VALUES (1)")
        migration = importlib.import_module("db.migrations.007_pinned")
        migration.upgrade(conn)
        migration.upgrade(conn)
        assert conn.execute("SELECT pinned FROM pods").fetchone()[0] == 0

    def test_creates_tables_and_triggers(self, conn):
        migrate.run(connection=conn)
        tables = {row["name"] for row in conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()}
        triggers = {row["name"] for row in conn.execute(
            "SELECT name FROM sqlite_master WHERE type='trigger'"
        ).fetchall()}
        assert "pods" in tables
        assert "pods_fts" in tables
        assert "pod_tags" not in tables  # dropped by migration 003
        assert "set_pods_timestamp" not in triggers  # dropped: FTS corruption bug
        assert "pods_fts_insert" in triggers
        assert "pods_fts_update" in triggers

    def test_idempotent(self, conn):
        migrate.run(connection=conn)
        assert count_applied(conn) == migration_count()

    def test_projects_migration_backfills_existing_names(self, conn, tmp_path):
        legacy_migrations = tmp_path / "legacy_migrations"
        legacy_migrations.mkdir()
        shutil.copy2(migrate.MIGRATIONS_DIR.parent / "schema.sql", tmp_path / "schema.sql")
        for migration in migrate.MIGRATIONS_DIR.glob("*.py"):
            if migration.stem != "006_projects":
                shutil.copy2(migration, legacy_migrations / migration.name)

        migrate.run(connection=conn, migrations_dir=legacy_migrations)
        conn.execute("DROP TRIGGER IF EXISTS pods_project_insert")
        conn.execute("DROP TRIGGER IF EXISTS pods_project_update")
        conn.execute("DROP TABLE IF EXISTS projects")
        conn.executemany(
            "INSERT INTO pods (pod_name, content, project, category, deleted_at) "
            "VALUES (?, ?, ?, ?, ?)",
            [
                ("active", "content", "legacy", "general", None),
                ("duplicate", "content", "legacy", "general", None),
                ("deleted", "content", "archived", "general", "2025-01-01"),
                ("standalone", "content", None, "general", None),
            ],
        )
        conn.commit()
        pods_before_migration = [
            tuple(row)
            for row in conn.execute(
                "SELECT id, pod_name, content, project, category, deleted_at "
                "FROM pods ORDER BY id"
            )
        ]

        project_migration = migrate.MIGRATIONS_DIR / "006_projects.py"
        assert project_migration.is_file()
        shutil.copy2(project_migration, legacy_migrations / project_migration.name)
        migrate.run(connection=conn, migrations_dir=legacy_migrations)

        assert [
            row["name"]
            for row in conn.execute("SELECT name FROM projects ORDER BY name")
        ] == ["archived", "legacy"]
        assert [
            tuple(row)
            for row in conn.execute(
                "SELECT id, pod_name, content, project, category, deleted_at "
                "FROM pods ORDER BY id"
            )
        ] == pods_before_migration

        conn.execute(
            "INSERT INTO pods (pod_name, content, project, category) "
            "VALUES ('new', 'content', 'created-by-pod', 'general')"
        )
        conn.execute(
            "UPDATE pods SET project = 'updated-by-pod' WHERE pod_name = 'active'"
        )
        conn.commit()
        assert {
            row["name"]
            for row in conn.execute("SELECT name FROM projects")
        } == {"archived", "created-by-pod", "legacy", "updated-by-pod"}
        migrate.run(connection=conn)
        assert count_applied(conn) == migration_count()


class TestMigrationFailure:
    def test_failure_does_not_record_failed_migration(self, conn, tmp_path):
        write = tmp_path / "001_good.py"
        write.write_text('description = "Good"\ndef upgrade(conn):\n    conn.execute("CREATE TABLE t1 (x TEXT)")\n')
        write = tmp_path / "002_bad.py"
        write.write_text('description = "Bad"\ndef upgrade(conn):\n    conn.execute("DROP TABLE nonexistent")\n')

        with pytest.raises(Exception):
            migrate.run(connection=conn, migrations_dir=tmp_path)

        assert conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='t1'"
        ).fetchone() is not None
        applied = migrate.get_applied(conn)
        assert "001_good" in applied
        assert "002_bad" not in applied
