# Current Problems - pods

Tracking file for problems in this repo. Scope is single-user: one human user, AI agents act on their behalf. Items that have a GitHub issue are listed by number only; the issue holds the full description, approaches, and acceptance criteria.

## Open

| Problem                                              | Issue |
| ---------------------------------------------------- | ----- |
| Unwanted AI data pollution                           | #11   |
| Sessions scoping, pods cannot be scoped to a session  | #12   |
| Provenance (created_by), cannot tell user vs AI pods  | #13   |
| Token inefficiency in pods_find                       | #6    |
| BM25 ranking not exposed, FTS5 scores thrown away    | #7    |
| Duplicate detection, no dedup on insert               | #7    |
| CLI search output format, pod find needs JSON or human-readable output | #8 |

## Resolved

Bugs:

- FTS search missing category and project. Fixed by migration 002.
- Timestamp format mismatch between default and trigger. Fixed by migration 002.
- Soft-delete corrupting FTS5. Fixed by migration 004.
- Auto-migration on startup masked failures silently. Boot still auto-migrates for single-dev convenience, but failures print to stderr and exit non-zero; pod migrate runs them explicitly.

Gaps that are now closed:

- No pagination and limit: pods_find returned every matching row. limit and offset params implemented on pods_find.
- No time-based filtering: could not ask "pods from today". created_after and created_before (YYYY-MM-DD) on pods_find, db.find_pods, REST /api/pods.
- Timestamps mismatch: default and trigger formats diverged. Migration 002 rebuilt the table with datetime('now','localtime') defaults and normalized existing rows.

Minor fixes:

- Return format was inconsistent: pods_add returned int, pods_find returned dicts, pods_delete returned bool. All tools return dicts now (breaking change).
- Typo Iidx_pods_category in db/database.py (double i). Fixed.
- Connection per call opened and closed on every invocation. Now one cached connection per DB_PATH; write ops rollback on error so the shared connection never holds a stale transaction.
- set_pods_timestamp trigger corrupted FTS5 (nested UPDATE plus external-content sync trigger produced "database disk image is malformed" on UPDATE). Migration 004 drops the trigger; updated_at is set by SQL in update_pod() and delete_pod(); index rebuilt.
- create_db() renamed to ensure_schema() in db/db_operations.py. The old name implied it created the DB, but it only runs migrations.
- pod_tags dropped by migration 003 (003_drop_pod_tags.py) and removed from schema.sql.