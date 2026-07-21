# Backing Up Your StockFlow Database

Your data lives in Neon (Postgres), not on your computer, so "backing up" means
making sure you can recover it if something goes wrong — an accidental bulk
delete, a bad migration, or an outage on Neon's end.

## Option 1: Neon's built-in point-in-time recovery (easiest)

Neon automatically keeps a history of your database and lets you restore to
any earlier point in time, directly from their dashboard — no setup needed.

- **Free tier**: typically ~24 hours of history
- **Paid tiers**: several days to weeks, depending on plan

To restore: go to your project on https://console.neon.tech → your branch →
look for "Restore" or "Point-in-time restore". This creates a new branch at
the chosen timestamp that you can inspect before deciding whether to promote
it to your main branch.

**This is enough for most accidental-mistake scenarios** (e.g. "I ran the
wrong bulk delete 10 minutes ago"). It is not enough if you need to guarantee
data survives for months or comply with a specific retention policy — for
that, use Option 2 as well.

## Option 2: Manual backups with pg_dump (extra safety net)

For a real copy of your data that you control, independent of Neon's
retention window, use `pg_dump`. This requires the PostgreSQL command-line
tools installed locally (`pg_dump` ships with PostgreSQL — see
https://www.postgresql.org/download/ if you don't have it).

```bash
# Run this from anywhere, using the same DATABASE_URL from your backend/.env
pg_dump "postgresql://user:password@ep-xxx.neon.tech/stockflow?sslmode=require" \
  --format=custom \
  --file="stockflow-backup-$(date +%Y-%m-%d).dump"
```

Store the resulting `.dump` file somewhere safe (a separate cloud drive, an
external disk, etc.) — the whole point is that it doesn't live only on Neon.

To restore from a dump file into a fresh (or the same) database:

```bash
pg_restore --clean --if-exists \
  --dbname="postgresql://user:password@ep-xxx.neon.tech/stockflow?sslmode=require" \
  stockflow-backup-2026-07-20.dump
```

**Suggested schedule:** run this manually once a week while your data volume
is small. Once this matters for a real business, look into automating it
with a scheduled task (cron job, GitHub Actions on a schedule, etc.) rather
than remembering to run it by hand.

## What NOT to rely on

- Your local `backend/uploads/` folder (product images) is **not** covered by
  any of the above — it's just files on your computer. If you deploy this
  app anywhere, plan to move image storage to something like S3 or
  Cloudinary, which have their own durability guarantees.
- Don't treat "the app hasn't broken yet" as a backup strategy.
