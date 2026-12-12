# Current Problems - pods

All entries below are **single-user** (one human user; AI agents act on their behalf). Each item links to its GitHub issue when one exists.

---

## Resolved (via migrations)

- **Bug 1 – FTS search missing `category`/`project`**: fixed by migration 002. ✅
- **Bug 2 – Timestamp format mismatch**: fixed by migration 002. ✅
- **Bug 3 – Soft-delete corrupting FTS5**: fixed by migration 004. ✅
- Pagination/limit defaults, time filters, dict return shapes, cached connections, `set_pods_timestamp` removal: improved. ✅

---

## Open Issues

### #11 — Unwanted AI data pollution
LLM agents can insert junk into the knowledge base without user intent. Over time this dilutes signal-to-noise. **Not yet solved.**

### #12 — Sessions scoping
Pods cannot be scoped to a conversation. Multiple parallel AI chats mix knowledge. Proposed optional `session` parameter on `pods_add`, `pods_find`, etc. See GH #12.

### #13 — Provenance (`created_by`)
No field indicating who created a pod (user vs AI). Needed to stop cross-user leakage. Proposed `created_by` column. See GH #13.

### #6 — Token inefficiency in `pods_find`
Default `limit=50` returns ~34KB/8K tokens per call. No `has_more`/total. No field projection. Lower default limit, add pagination, projection. See GH #6.

### #7 — BM25 ranking & duplicate detection
FTS5 scores ignored; duplicates pollute results. Expose `bm25()`, sort by relevance, prevent verbatim duplicates. See GH #7.

### #8 — CLI search output format
`pod find` needs JSON or human-readable results directly in terminal. See GH #8.

### #4 — No identity / user_id (historical multi-user)
Pods lack a `user_id`/owner column; every query needs `WHERE user_id = ?`. Not applicable to single-user but flagged as future blocker.

### #5 — No auth on HTTP API (historical multi-user)
Server binds `0.0.0.0:8000` behind ngrok/tunnel; anyone can reach and read/write all pods. Fix before publishing tunnel. Not applicable now.

### #3 — SQLite single-writer lock (historical multi-user)
WAL = 1 writer + N readers; 2+ concurrent writers → `database is locked`. Consider Postgres/Turso for heavy concurrency. Not applicable now.

---

## Multi-user blockers (historical — NOT applicable to single-user)

1. No identity/user_id
2. No auth on HTTP API
3. SQLite single-writer lock
4. Semantic dedup/user-scoped
5. Ops: backups, live migrations, rate limiting, pagination

*(Single-user keeps these out.)*

---

## Pod tracking

- Pod: `Pods repo - problems doc` (category `problems`, project `pods`). This file is canonical; update only.
