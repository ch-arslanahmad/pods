description = "Fix FTS update trigger so deleted-row updates do not corrupt index after optimize"


def upgrade(conn):
    conn.execute("DROP TRIGGER IF EXISTS pods_fts_update")
    conn.execute(
        """
        CREATE TRIGGER pods_fts_update AFTER UPDATE ON pods BEGIN
            INSERT INTO pods_fts(pods_fts, rowid, pod_name, content, category, project)
            SELECT 'delete', old.id, old.pod_name, old.content, old.category, old.project
            WHERE old.deleted_at IS NULL;
            INSERT INTO pods_fts(rowid, pod_name, content, category, project)
            SELECT new.id, new.pod_name, new.content, new.category, new.project
            WHERE new.deleted_at IS NULL;
        END
        """
    )
    conn.commit()
