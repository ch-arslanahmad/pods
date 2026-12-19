-- single source of truth — edit this file, then rebuild the DB
CREATE TABLE IF NOT EXISTS projects (
    name TEXT PRIMARY KEY COLLATE BINARY
);

CREATE TABLE IF NOT EXISTS pods (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    pod_name    TEXT NOT NULL,
    content     TEXT NOT NULL DEFAULT '{}',   -- one JSON bag, not two
    project     TEXT,                          -- synchronized with projects; NULL = standalone
    category    TEXT NOT NULL DEFAULT 'general',
    pinned      INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0, 1)),
    created_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    deleted_at  TEXT                           -- soft delete; never hard-delete rows
);

-- pod_tags dropped (migration 003) — tags return as a fresh feature if ever needed

CREATE INDEX IF NOT EXISTS idx_pods_category ON pods(category);
CREATE INDEX IF NOT EXISTS idx_pods_project  ON pods(project);

-- Preserve every existing project name, including names with no active pods.
INSERT OR IGNORE INTO projects (name)
SELECT DISTINCT project FROM pods WHERE project IS NOT NULL;

-- Keep project entities in sync with every pod assignment path, including
-- MCP tools and seed imports that write directly through the database layer.
CREATE TRIGGER IF NOT EXISTS pods_project_insert AFTER INSERT ON pods
WHEN NEW.project IS NOT NULL BEGIN
    INSERT OR IGNORE INTO projects (name) VALUES (NEW.project);
END;

CREATE TRIGGER IF NOT EXISTS pods_project_update AFTER UPDATE OF project ON pods
WHEN NEW.project IS NOT NULL BEGIN
    INSERT OR IGNORE INTO projects (name) VALUES (NEW.project);
END;

CREATE VIRTUAL TABLE IF NOT EXISTS pods_fts USING fts5(
    pod_name, content, category,project, -- search across every value
    content='pods',
    content_rowid='id'
);

-- set_pods_timestamp trigger removed (migration 004): a second AFTER UPDATE
-- trigger with a nested UPDATE corrupts the external-content FTS5 index
-- (upstream SQLite bug). updated_at is set by SQL in update_pod/delete_pod.

-- after insert: add new pod to the search index
CREATE TRIGGER IF NOT EXISTS pods_fts_insert AFTER INSERT ON pods BEGIN
    INSERT INTO pods_fts(rowid, pod_name, content, category, project) VALUES (new.id, new.pod_name, new.content, new.category, new.project);
END;

-- after update: delete the old FTS entry only when it existed, then re-add
-- active rows. Soft-deleted rows have no FTS entry, so deleting them after
-- optimize can corrupt the external-content FTS index.
CREATE TRIGGER IF NOT EXISTS pods_fts_update AFTER UPDATE ON pods BEGIN
    INSERT INTO pods_fts(pods_fts, rowid, pod_name, content, category, project)
    SELECT 'delete', old.id, old.pod_name, old.content, old.category, old.project
    WHERE old.deleted_at IS NULL;
    INSERT INTO pods_fts(rowid, pod_name, content, category, project)
    SELECT new.id, new.pod_name, new.content, new.category, new.project
    WHERE new.deleted_at IS NULL;
END;

-- rebuild FTS index for any existing rows (safety net for re-runs)
INSERT INTO pods_fts(pods_fts) VALUES('rebuild');
