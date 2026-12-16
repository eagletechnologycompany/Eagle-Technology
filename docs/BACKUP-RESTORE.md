# Eagle Technology — Backup & Restore Procedure

## 1. SQLite Online Backup (WAL-Safe)
Because the database runs in WAL mode (`eagle-ops.db`, `eagle-ops.db-wal`, `eagle-ops.db-shm`), never copy only the `.db` file while writes are active without checkpointing or using SQLite's online backup API.

Recommended backup command:
```bash
sqlite3 data/eagle-ops.db ".backup 'backups/eagle-ops-$(date +%Y%m%d-%H%M%S).db'"
```

## 2. Restore Procedure
1. Stop the Next.js and Express processes so no active writers hold locks.
2. Move the corrupted or pre-rollback database files (`eagle-ops.db`, `-wal`, `-shm`) to a quarantine directory.
3. Copy the verified backup snapshot to `data/eagle-ops.db`.
4. Start the services and verify `GET /ready` returns `200 OK`.

## 3. Future PostgreSQL / MongoDB Migration
- All domain queries are isolated in repository classes (`src/server/repositories/` and `backend/src/repositories/`).
- To migrate, implement the repository interfaces against `pg` / `Prisma` or `mongodb` while keeping services, controllers, and UI components unchanged.
