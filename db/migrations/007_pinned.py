description = "Persist pod pins"


def upgrade(conn):
    columns = {row[1] for row in conn.execute("PRAGMA table_info(pods)")}
    if "pinned" not in columns:
        conn.execute(
            "ALTER TABLE pods ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0 "
            "CHECK (pinned IN (0, 1))"
        )
    conn.commit()
