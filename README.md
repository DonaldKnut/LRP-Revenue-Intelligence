# LRP Revenue Intelligence

NestJS + TypeScript backend for the LRP Revenue Intelligence platform: authenticated revenue dashboards, geographic intelligence, controlled natural-language analytics over approved data, forecasting and anomaly detection workers, and a WhatsApp chatbot.

**Repository:** https://github.com/DonaldKnut/LRP-Revenue-Intelligence

---

## Assumptions (implementation baseline)

| Assumption | Detail |
| --- | --- |
| Databases | App DB (auth, audit, geo) is separate from an optional read-only reporting/operational SQL Server source |
| Geography | Hierarchy is LGA → Ward → Street with stable UUIDs and parent-child links |
| PAYE IDs | Provisional format `LRP-PAYE-YYYY-XXXXXXXX` until an authorized issuer exists |
| Default locale | Phone normalization defaults to Nigeria (`NG`) for local input; E.164 stored |
| Queues | Redis + BullMQ; disabled by default for simple local API boot (`QUEUE_ENABLED=false`) |
| LLM / SMS | Behind ports; default providers are stubs safe for local development |
| Secrets | `env` locally; `aws` (or extend port) in production |

### Needs an external LRP decision

- Official PAYE ID format and issuing system
- Meaning of “EBS” and production adapter credentials
- Final approved metrics/dimensions catalog and disclosure thresholds
- SMS provider, LLM provider (or private hosting) and PII policy
- WhatsApp Business Account / Meta app details
- Agency onboarding and how `platform_admin` is elevated

---

## Why TypeORM (not Prisma)

- Native NestJS multi-connection support (app DB + optional read-only reporting DB).
- Better fit for an **allowlisted analytics access layer** that executes parameterized plans rather than free-form SQL.
- Mature SQL Server migration story for operational control.

Prisma is excellent for single-database CRUD. This platform needs dual connections, controlled query plans, and replaceable reporting adapters — TypeORM is the better fit here.

---

## Architecture (scalable)

```
Web / Mobile / WhatsApp
          │
          ▼
   NestJS API (stateless replicas)
          │
    ┌─────┼──────────────┐
    ▼     ▼              ▼
 App DB  Reporting DB   Redis
 (RW)    (read-only)    BullMQ
                         │
                         ▼
                   Worker replicas
              (forecast / anomaly / import)
```

**Design principles**

1. **Stateless API** — scale horizontally behind a load balancer; no sticky sessions.
2. **Workers for heavy work** — forecasts, anomalies, and imports run on BullMQ (`analytics-jobs`).
3. **Ports for providers** — swap LLM, SMS, secrets, EBS, and PAYE issuer without rewriting domain code.
4. **Authz in depth** — JWT + roles on every endpoint; agency + geography enforced again on every data query.
5. **No arbitrary SQL** — NL questions map to an approved metric catalog; only parameterized allowlisted execution.

Deep dive: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · Ops: [`docs/OPERATIONS.md`](docs/OPERATIONS.md) · ASP.NET rewrite: [`docs/ASPNET_MIGRATION.md`](docs/ASPNET_MIGRATION.md) · Implemented .NET API: [`aspnet/README.md`](aspnet/README.md)

### Project layout

```
src/
  common/           # guards, decorators, filters, utils
  config/           # env-backed configuration
  database/         # entities, migrations, seeds
  modules/
    auth/           # register, OTP, JWT, PAYE issuance
    users/
    geography/      # hierarchy + permission checks
    dashboard/
    analytics/      # NL pipeline, metric catalog, query executor
    forecasting/    # worker + forecast/anomaly APIs
    whatsapp/       # Meta webhooks + secure linking
    integrations/   # EBS port, reporting connection
    secrets/ audit/ notifications/ health/ queue/
docs/
  API_CONTRACT.md   # frontend-facing contract
  openapi.yaml
  ARCHITECTURE.md
  OPERATIONS.md
```

---

## Feature coverage

| Area | Implementation |
| --- | --- |
| Registration + phone verify | E.164 normalize, hashed OTP, expiry, attempt limits, resend cooldown, rate limits |
| PAYE profile ID | Server-only generation, DB uniqueness + collision retry, immutable, audited, **not** claimed as official tax ID; `PayeIssuerPort` for future issuer |
| AuthZ | Access + rotating/revocable refresh tokens; roles `platform_admin`, `agency_admin`, `agency_user`; geo permissions; platform admin access audited |
| Revenue data | Optional read-only reporting DB; allowlisted metrics; `EbsPort` adapter; freshness + source attribution |
| NL analytics | Controlled pipeline (auth → perms → map → allowlist → execute → explain); clarification/unsupported responses; PII stripped unless `LLM_ALLOW_PII=true` |
| Geography | Street / ward / LGA; parent-child; service + query enforcement; `GEO_MIN_AGGREGATION_COUNT` |
| Forecast / anomaly | Separate worker module; method, period, confidence/severity, caveats; model/version metadata; never presented as observed facts |
| WhatsApp | Webhook verify + `X-Hub-Signature-256`; idempotent events; prompt ACK; secure link flow; same query controls; minimized replies |
| Security / ops | Validation, throttling, redacted logs, audit trail, health checks, migrations, dev-only seed, `.env.example` placeholders |

---

## API contract (frontend)

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/verify-phone` | Public |
| POST | `/auth/resend-code` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/refresh` | Public |
| POST | `/auth/logout` | Public |
| GET | `/users/me` | Bearer |
| GET | `/dashboard/summary` | Bearer |
| GET | `/dashboard/geography` | Bearer |
| POST | `/analytics/query` | Bearer |
| POST | `/analytics/guest-query` | Public (throttled, demo scope) |
| GET | `/analytics/forecasts` | Bearer |
| GET | `/analytics/anomalies` | Bearer |
| GET/POST | `/whatsapp/webhook` | Public (Meta verify / signature) |
| POST | `/whatsapp/link` | Bearer |
| GET | `/health` | Public |

Full request/response schemas, authorization rules, and error cases:

- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md)
- [`docs/openapi.yaml`](docs/openapi.yaml)
- Live Swagger UI: `http://localhost:3000/docs` (when API is running)

Base path: `/api/v1`

---

## Local setup

### Prerequisites

- Node.js 20+ (22/26 OK)
- Docker (SQL Server 2019 + Redis)
- Git

### Steps

```bash
git clone https://github.com/DonaldKnut/LRP-Revenue-Intelligence.git
cd LRP-Revenue-Intelligence

cp .env.example .env
# Set DB_*, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET at minimum

docker compose up -d

# Create database `lrp_revenue` and app login matching .env, then:
npm install
npm run migration:run
npm run seed:dev
npm run start:dev
```

| URL | Purpose |
| --- | --- |
| http://localhost:3000/api/v1 | API |
| http://localhost:3000/docs | Swagger |
| http://localhost:3000/api/v1/health | Health |

**Dev seed only (synthetic):** phone `+2348000000001` · password `ChangeMe123!` · agency code `DEMO-AGENCY`

> Never run `seed:dev` against production. It refuses when `NODE_ENV=production`.

### Local dev without SQL Server (PostgreSQL)

The data layer is dialect-portable. Set `DB_TYPE=postgres` (plus `DB_HOST` / `DB_PORT` / `DB_USERNAME` / `DB_PASSWORD` / `DB_NAME`) to run against PostgreSQL; in development `synchronize` builds the schema and `npm run seed:dev` loads demo data — no migrations needed. `DB_TYPE=mssql` (default) keeps the SQL Server blueprint for production. Nullable dates use `src/database/column-types.ts` to pick `timestamp` (Postgres) vs `datetime2` (SQL Server).

### Tax + revenue assistant (LLM)

`POST /analytics/query` (auth) and `POST /analytics/guest-query` (public) return an enriched answer: `explanation`, `links`, `suggestions`, `requiresAuth`, `caveats`, plus the usual `metricId` / `timeRange` / `dataSource` / `result` when the question maps to an approved metric.

Set `LLM_PROVIDER=gemini` (native) or `openai|azure|private` (OpenAI-compatible `LLM_BASE_URL`) with `LLM_API_KEY`. Answers are synthesized over a curated Nigerian tax knowledge base plus authorized analytics, grounded so the model never invents figures. With no key it falls back to retrieval-grounded answers. A model/network failure degrades to the grounded fallback rather than erroring.

### WhatsApp chatbot (link-required)

The bot answers Nigerian-tax and authorized revenue questions **only for numbers linked to an account**; unlinked numbers receive a linking prompt.

- **Outbound provider:** `WHATSAPP_SENDER=auto|meta|stub` (auto uses Meta only when real creds are present; `stub` logs replies — good for local).
- **Linking:** `POST /whatsapp/link/request` (bearer) issues a code, then `POST /whatsapp/link` verifies it. For quick local testing, bind the seeded demo user: `npm run whatsapp:link -- +2348012345678`.
- **Local test (no Meta):** with the API running, `POST /api/v1/whatsapp/simulate` `{ "from": "+2348012345678", "text": "Show revenue by LGA for the last 30 days" }` → `{ status, reply }`.
- **Live:** set `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, expose the API (`ngrok http 3000`), and point the Meta webhook at `https://<tunnel>/api/v1/whatsapp/webhook` (subscribe to `messages`).

### Useful scripts

| Script | Purpose |
| --- | --- |
| `npm run start:dev` | API watch mode |
| `npm run build` | Compile to `dist/` |
| `npm run start:prod` | Run compiled API |
| `npm run migration:run` | Apply TypeORM migrations |
| `npm run migration:revert` | Revert last migration |
| `npm run seed:dev` | Development seed |
| `npm test` | Unit tests |

### Production-shaped scale-out

```bash
# API replicas
QUEUE_ENABLED=false node dist/main

# Worker replicas (same image)
QUEUE_ENABLED=true REPORTING_DB_ENABLED=true node dist/main
```

Set `SECRETS_PROVIDER=aws` (or extend `SecretsPort`) and keep Meta / DB / JWT material out of the image.

---

## Security guarantees

- OTPs stored as hashes only; never logged
- Refresh tokens stored hashed; rotation + revocation supported
- No user- or model-supplied arbitrary SQL against operational databases
- LLM never decides permissions and never receives DB credentials
- PII stripped before external LLM unless explicitly permitted
- WhatsApp credentials server-side only; webhook signatures validated
- Structured redacted HTTP logs + durable audit trail
- TLS and SQL encrypt flags for production traffic/data in transit

Backup / restore procedures: [`docs/OPERATIONS.md`](docs/OPERATIONS.md)

---

## Configuration

All runtime config is environment-driven. See [`.env.example`](.env.example) for placeholders only — no real secrets.

Key groups: `DB_*`, `REPORTING_DB_*`, `JWT_*`, `OTP_*`, `REDIS_*` / `QUEUE_*`, `LLM_*`, `WHATSAPP_*`, `SECRETS_*`, `GEO_MIN_AGGREGATION_COUNT`, `EBS_*`.

---

## License

UNLICENSED / private — LRP project use.