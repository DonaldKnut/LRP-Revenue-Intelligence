# Operations notes

## Secrets

- Local/dev: environment variables (see `.env.example`).
- Production: set `SECRETS_PROVIDER=aws` (or extend `SecretsPort` for Azure Key Vault).
- Never commit real secrets. Meta WhatsApp tokens, DB passwords, JWT secrets, and LLM keys belong in the secrets manager.

## Encryption

- TLS terminates at the load balancer / ingress; force HTTPS in production.
- SQL Server connections use `encrypt=true`.
- Password and OTP material are stored as hashes only (`bcrypt` / `sha256`).
- Refresh tokens are stored hashed; access tokens are short-lived JWTs.

## Backup and restore (SQL Server)

1. **Full backup** (scheduled daily + before releases):

```sql
BACKUP DATABASE [lrp_revenue]
TO DISK = N'/var/opt/mssql/backup/lrp_revenue_full.bak'
WITH INIT, COMPRESSION, STATS = 10;
```

2. **Restore** (staging verification):

```sql
RESTORE DATABASE [lrp_revenue]
FROM DISK = N'/var/opt/mssql/backup/lrp_revenue_full.bak'
WITH REPLACE, RECOVERY;
```

3. Keep transaction log backups for point-in-time recovery on production.
4. After restore, rotate JWT secrets if the backup may have been exposed, and revoke refresh tokens if needed (`UPDATE refresh_tokens SET revokedAt = SYSUTCDATETIME()`).

## Migrations

```bash
npm run migration:run
```

## Queues

- Enable with `QUEUE_ENABLED=true` and a reachable Redis instance.
- Analytics forecast/anomaly jobs run on queue `analytics-jobs`.

## Logging and audit

- HTTP logs redact passwords, OTPs, tokens, and secrets.
- Security-relevant actions are written to `audit_logs`.
- Platform admin endpoint access is explicitly audited.