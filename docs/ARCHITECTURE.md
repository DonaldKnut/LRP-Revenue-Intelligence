# Architecture — scalable design

## Goals

- Keep request latency low by pushing heavy work (imports, forecasts, anomalies) to workers.
- Isolate trust boundaries: authz in services, metrics allowlist, read-only reporting DB.
- Replace providers (LLM, SMS, secrets, EBS, PAYE issuer) without rewriting domain modules.
- Scale horizontally: API pods are stateless; shared state lives in SQL Server + Redis.

## Logical topology

```
                   ┌─────────────────┐
   Web / Mobile ──►│  API (NestJS)   │◄── WhatsApp webhooks (Meta)
                   └────────┬────────┘
                            │
          ┌─────────────────┼─────────────────┐
          ▼                 ▼                 ▼
   App SQL Server     Reporting SQL      Redis / BullMQ
   (auth, audit,      (read-only           (imports,
    geo perms)         metrics)             forecasts)
                            │
                            ▼
                     Worker processes
                  (same codebase, queue
                   consumers enabled)
```

## Module boundaries

| Module | Responsibility | Scale notes |
| --- | --- | --- |
| `auth` / `users` | Registration, OTP, JWT, PAYE issuance | Stateless JWT; refresh tokens in DB |
| `geography` | Hierarchy + authorization | Cacheable permission sets per user |
| `dashboard` | KPI / geo summaries | Read path; use reporting layer |
| `analytics` | NL → allowlisted plan → execute | CPU-light; LLM behind port |
| `forecasting` | Forecast/anomaly jobs + metadata | Queue workers; scale independently |
| `whatsapp` | Verify, signature, idempotent ingest | Fast ACK; async process |
| `integrations/ebs` | Replaceable ingestion adapter | Pull via workers |
| `secrets` | Env or cloud secrets manager | No secrets in images/clients |
| `audit` | Security event trail | Append-only; index by actor/action |

## Ports (swap points)

- `PayeIssuerPort` — internal ID today; authorized issuer later
- `LlmPort` — stub / OpenAI-compatible / private model
- `SmsPort` — OTP delivery
- `SecretsPort` — env | AWS Secrets Manager (extend for Azure Key Vault)
- `EbsPort` — configurable external source; meaning undefined until LRP decides

## Request path for NL analytics (controlled)

1. Authenticate JWT; reject inactive accounts  
2. Load agency + geographic permissions (server-side)  
3. Map question → approved metric/filter IDs via `LlmPort` (no credentials, no authz)  
4. Validate plan against catalog allowlist  
5. Execute parameterized read-only query  
6. Return rows + explanation + source + time range + freshness  

## Horizontal scaling checklist

- Run multiple API replicas behind a load balancer (sticky sessions not required).
- Enable `QUEUE_ENABLED=true` and run dedicated worker replicas for `analytics-jobs`.
- Point `REPORTING_DB_*` at a read replica / reporting warehouse when available.
- Keep JWT secrets and Meta tokens in the secrets manager; rotate without redeploying code.
- Use SQL Server connection pooling defaults; add read replicas for reporting before sharding.
- Throttle auth and WhatsApp endpoints separately from general API traffic.

## Deployment shape (recommended)

1. **api** — Nest process, `QUEUE_ENABLED=false` (or true only if co-located workers are intentional)
2. **worker** — same image, `QUEUE_ENABLED=true`, no public HTTP (or health-only)
3. **sqlserver** — app DB + optional reporting DB/credentials
4. **redis** — BullMQ broker

Container entrypoints can share one image:

```bash
# API
node dist/main

# Worker (same build; queue consumers register when QUEUE_ENABLED=true)
QUEUE_ENABLED=true node dist/main
```

## Security architecture

- Least privilege roles; `platform_admin` access audited on every privileged hit
- Geography enforced in service + query layers (never frontend-only)
- Aggregation threshold (`GEO_MIN_AGGREGATION_COUNT`) reduces small-cell disclosure
- OTPs hashed; refresh tokens hashed; redacted structured logs
- No arbitrary SQL from users or models against operational databases

## Assumptions & open LRP decisions

See README. Critical open items: official PAYE issuer, EBS definition, production metric catalog, SMS/LLM/WhatsApp providers, agency onboarding.