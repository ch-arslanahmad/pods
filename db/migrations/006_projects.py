description = "Create project entities and backfill existing project names"


def upgrade(conn):
    conn.execute(
        "CREATE TABLE IF NOT EXISTS projects ("
        "name TEXT PRIMARY KEY COLLATE BINARY)"
    )
    conn.execute(
        "INSERT OR IGNORE INTO projects (name) "
        "SELECT DISTINCT project FROM pods WHERE project IS NOT NULL"
    )
    conn.execute(
        """
        CREATE TRIGGER IF NOT EXISTS pods_project_insert
        AFTER INSERT ON pods
        WHEN NEW.project IS NOT NULL
        BEGIN
            INSERT OR IGNORE INTO projects (name) VALUES (NEW.project);
        END
        """
    )
    conn.execute(
        """
        CREATE TRIGGER IF NOT EXISTS pods_project_update
        AFTER UPDATE OF project ON pods
        WHEN NEW.project IS NOT NULL
        BEGIN
            INSERT OR IGNORE INTO projects (name) VALUES (NEW.project);
        END
        """
    )
    conn.commit()
