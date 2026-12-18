# Backups and recovery

## What is backed up where

| Part | Where it lives | Backup |
| --- | --- | --- |
| Code | GitHub (`main`) | Every commit. Download with Code → Download ZIP. |
| Running site | Vercel | Every deployment is kept. Deployments → pick a good one → Instant Rollback. |
| Database | Supabase | `.github/workflows/db-backup.yml`, weekly, encrypted, kept 90 days. |
| Secrets | Vercel env vars | Keep a copy in a password manager. Never commit them. |

## One-time setup for the database backup

Add two repository secrets in GitHub → Settings → Secrets and variables → Actions:

- `SUPABASE_DB_URL`: Supabase dashboard → Connect → Session pooler connection string, with the database password filled in.
- `BACKUP_PASSPHRASE`: a long password you make up. Keep it in your password manager. Without it the backup cannot be opened.

Then Actions → "Weekly database backup" → Run workflow, to test it once.

The backup file is encrypted because workflow artifacts can be downloaded by others when the repository is public.

## Restoring

1. Download the latest artifact from Actions → Weekly database backup.
2. Decrypt and unpack:
   ```sh
   gpg -d next-digital-db-YYYY-MM-DD.tar.gz.gpg > db.tar.gz && tar -xzf db.tar.gz
   ```
3. Restore into a new Supabase project:
   ```sh
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file roles.sql --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql --dbname "<new project connection string>"
   ```
4. Point Vercel's Supabase env vars at the new project and redeploy.

Reference: https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore
