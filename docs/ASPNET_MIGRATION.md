# LRP Revenue Intelligence — Project Assessment & ASP.NET Core Blueprint

> **Implementation status:** The ASP.NET Core solution lives in [`aspnet/`](../aspnet/README.md) and builds successfully (`dotnet build`). It implements API contract parity with stub/demo providers matching Nest (LLM, SMS, reporting executor, EBS). Next production steps: real SQL reporting templates, EBS ingest, SMS/LLM/WhatsApp outbound adapters.

This document assesses the current NestJS API and defines a feature-complete ASP.NET Core equivalent. Keep the public API contract (`API_CONTRACT.md` / `openapi.yaml`) stable so existing clients can swap backends.

**Source stack:** NestJS 11 · TypeORM · SQL Server · Redis/BullMQ · Passport JWT · Swagger  
**Target stack:** ASP.NET Core 8/9 · EF Core · SQL Server · Hangfire (or Azure Queue) · JwtBearer · Swashbuckle

---

## 1. What this system is

LRP Revenue Intelligence is a **stateless backend API** for authenticated revenue dashboards, geographic authorization, controlled natural-language analytics over an **allowlisted** metric catalog, forecast/anomaly worker jobs, and a WhatsApp chatbot channel.

It is **not** a free-form BI SQL tool. Every analytics path must:

1. Authenticate the user  
2. Enforce agency + geography on the server  
3. Map NL → catalog IDs only (LLM never gets DB credentials or authz power)  
4. Execute parameterized, allowlisted queries  
5. Return explanation, source attribution, freshness, and disclosure caveats  

---

## 2. Assessment summary

| Area | Maturity | Notes |
| --- | --- | --- |
| Auth (register → OTP → login → refresh rotation) | **Production-shaped** | OTP delivery is stubbed (logged, not SMS) |
| Internal PAYE profile IDs | **Real provisional** | Not an official tax ID; `IPayeIssuer` port for later |
| JWT + active-user checks | **Real** | Access JWT; opaque hashed refresh tokens |
| Role policies on endpoints | **Incomplete** | Roles exist; `@Roles()` never applied on controllers |
| Geography authorization | **Real** | LGA → Ward → Street; descendant expansion |
| Dashboard KPIs | **Demo** | Hardcoded / random values |
| NL analytics pipeline shell | **Real structure** | Stub LLM + demo query rows |
| Reporting DB wiring | **Partial** | Optional second connection registered but unused |
| Forecast / anomaly APIs | **Demo** | Placeholder worker; **no job enqueue producer** |
| WhatsApp verify + HMAC + idempotency | **Real ingest** | Outbound Graph API missing; link OTP incomplete |
| EBS / SMS / AWS secrets / real LLM | **Stub** | Ports exist; defaults are stubs |
| Audit + health | **Real** | Append-only audit; DB health ping |
| Agency / admin onboarding APIs | **Missing** | Seed-only |

**Verdict:** Strong domain skeleton and security model; several data paths intentionally demo/stub until LRP decides providers and catalogs. An ASP.NET port should preserve the **ports, authz rules, and API contract**, then replace demo layers with real adapters.

---

## 3. Runtime topology (keep this)

```
Web / Mobile / WhatsApp
          │
          ▼
   ASP.NET API (stateless replicas)     ←── Meta webhooks
          │
    ┌─────┼──────────────┐
    ▼     ▼              ▼
 App DB  Reporting DB   Redis / Hangfire
 (RW)    (read-only)    (forecast / anomaly / import)
                         │
                         ▼
                   Worker host
```

| NestJS | ASP.NET Core |
| --- | --- |
| Nest modules | Feature folders / Clean Architecture projects |
| TypeORM entities + migrations | EF Core `DbContext` + migrations |
| Passport JWT + guards | `JwtBearer` + authorization policies |
| BullMQ | Hangfire (SQL) or Azure Service Bus + worker |
| class-validator DTOs | DataAnnotations / FluentValidation |
| Throttler | `AddRateLimiter` |
| Swagger `/docs` | Swashbuckle `/docs` or `/swagger` |
| Ports (`*Port` symbols) | Interfaces + DI registration |
| `QUEUE_ENABLED` dual process | Separate `Lrp.Api` and `Lrp.Worker` hosts |

---

## 4. Suggested .NET solution layout

```
LrpRevenueIntelligence/
  src/
    Lrp.Api/                 # Controllers, middleware, Swagger, rate limits
    Lrp.Application/         # Use cases, DTOs, ports (interfaces)
    Lrp.Domain/              # Entities, enums, domain rules
    Lrp.Infrastructure/      # EF Core, providers, reporting SQL, Hangfire
    Lrp.Worker/              # Background job host
  tests/
    Lrp.UnitTests/
    Lrp.IntegrationTests/
```

### Project responsibilities

| Project | Owns |
| --- | --- |
| `Lrp.Api` | HTTP surface matching `/api/v1/*`, exception envelope, CORS, Helmet equiv, WhatsApp raw-body for HMAC |
| `Lrp.Application` | Auth, Users, Geography, Dashboard, Analytics, Forecasting, WhatsApp, Audit orchestration |
| `Lrp.Domain` | Entities/enums; PAYE format helpers; metric catalog types |
| `Lrp.Infrastructure` | SQL Server, stubs + real adapters, secrets, SMS, LLM, EBS, reporting executor |
| `Lrp.Worker` | Forecast / anomaly / import consumers |

---

## 5. Data model (EF Core parity)

Reuse the existing SQL Server schema from `src/database/migrations/1733310000000-InitialSchema.ts`. Prefer generating EF models that map 1:1 so Nest and .NET can share one database during cutover.

| Table | Purpose |
| --- | --- |
| `agencies` | Tenant / agency |
| `users` | Phone-first identity, role, status, WhatsApp link |
| `paye_profiles` | Immutable internal profile ID per user |
| `phone_verifications` | Hashed OTP, attempts, cooldown fields |
| `refresh_tokens` | Hashed opaque tokens + rotation chain |
| `geographic_units` | LGA / ward / street hierarchy (`parentId`) |
| `user_geo_permissions` | User ↔ geo roots (`includeDescendants`) |
| `audit_logs` | Append-only security/analytics trail |
| `whatsapp_webhook_events` | Idempotent webhook ingest |
| `analytics_runs` | Forecast/anomaly/import run metadata |
| `data_freshness` | Dataset source attribution |

### Enums (store as strings to match Nest)

- **UserRole:** `platform_admin`, `agency_admin`, `agency_user`
- **UserStatus:** `pending_phone_verification`, `active`, `suspended`, `deactivated`
- **GeographicLevel:** `lga`, `ward`, `street`
- **AnalyticsResultKind:** `result`, `clarification`, `unsupported`
- **DataSourceKind:** `reporting`, `ebs`, `import`, `derived`

### Relationships

```
Agency 1──* User 1──1 PayeProfile
User 1──* UserGeoPermission *──1 GeographicUnit (self-referencing parent)
User 1──* PhoneVerification
User 1──* RefreshToken
AuditLog (nullable actor)
WhatsAppWebhookEvent (unique idempotencyKey)
AnalyticsRun / DataFreshness (platform metadata)
```

**Scale note:** Replace recursive ORM descendant walks with a closure table or materialized path before large geo trees.

---

## 6. Ports (must implement in .NET)

| Port | Nest file | .NET interface | Default for parity | Production |
| --- | --- | --- | --- | --- |
| PAYE issuer | `paye-issuer.port.ts` | `IPayeIssuer` | `InternalPayeIssuer` (`LRP-PAYE-YYYY-XXXXXXXX`) | Authorized issuer |
| LLM intent | `llm.port.ts` | `ILlmIntentMapper` | Keyword stub | OpenAI / Azure OpenAI / private |
| SMS | `sms.port.ts` | `ISmsSender` | Log stub | Twilio / local provider |
| Secrets | `secrets.port.ts` | `ISecretsProvider` | Env / `IConfiguration` | Azure Key Vault |
| EBS | `ebs.port.ts` | `IEbsClient` | Stub health | Real adapter when defined |
| Reporting execute | `reporting-query.executor.ts` | `IReportingQueryExecutor` | Demo rows (parity) then SQL templates | Read-only SQL Server |

**Hard rules for all ports**

- LLM never receives DB credentials, JWT secrets, or raw permission decisions.  
- Reporting executes **only** catalog `queryKey` templates with parameters.  
- OTPs and refresh tokens stored **hashed** (SHA-256); passwords via bcrypt or ASP.NET Identity hasher with migration plan.

---

## 7. Feature parity checklist (build in this order)

### Phase A — Platform shell

- [ ] ASP.NET Core host, `api/v1` prefix, CORS, rate limiting, structured logging with redaction  
- [ ] Global exception middleware → `{ statusCode, message, error, timestamp }`  
- [ ] EF Core app `DbContext` + migrate to existing schema  
- [ ] Health: `GET /health` (SQL ping)  
- [ ] Swagger at `/docs`  
- [ ] Config from env matching `.env.example` keys (or documented rename map)

### Phase B — Auth & users (must match contract)

| Endpoint | Behavior to preserve |
| --- | --- |
| `POST /auth/register` | E.164 (default NG), active agency, bcrypt password, force `agency_user`, pending status, issue OTP |
| `POST /auth/verify-phone` | Attempt limits, expiry, activate, issue PAYE + disclaimer |
| `POST /auth/resend-code` | Anti-enumeration message; cooldown + hourly caps |
| `POST /auth/login` | Active only; access JWT + opaque refresh |
| `POST /auth/refresh` | Rotate: revoke old, link `replacedByTokenId`, issue new pair |
| `POST /auth/logout` | Revoke refresh by hash |
| `GET /users/me` | Profile, agency, PAYE + disclaimer, geo perms, WhatsApp link flag |

JWT claims parity: `sub`, `agencyId`, `role`, `status`, `phoneE164`.  
Access TTL / refresh TTL from config (`JWT_ACCESS_TTL_SECONDS`, `JWT_REFRESH_TTL_SECONDS`).

**Also implement (missing in Nest but needed for a real product):**

- [ ] Role authorization policies actually applied where needed  
- [ ] Platform/agency admin elevation path (today seed-only)  
- [ ] Geo permission grant/revoke admin APIs  

### Phase C — Geography

- [ ] `IGeographyAuthorizationService`  
  - `platform_admin` → all units  
  - others → permission roots ± descendants  
  - empty perms → no data access  
- [ ] Enforce on every dashboard/analytics/WhatsApp query  
- [ ] Honor `GEO_MIN_AGGREGATION_COUNT` (default 5) for small-cell suppression  

### Phase D — Dashboard

| Endpoint | Contract |
| --- | --- |
| `GET /dashboard/summary` | Agency-scoped KPIs, source label, `freshnessAsOf`, caveats; never treat forecasts as facts |
| `GET /dashboard/geography` | Authorized units + aggregates above disclosure threshold |

Ship demo numbers first for parity, then wire `IReportingQueryExecutor`.

### Phase E — Analytics (controlled NL)

| Endpoint | Contract |
| --- | --- |
| `POST /analytics/query` | `{ question, geographicUnitIds? }` → `result` \| `clarification` \| `unsupported` |
| `GET /analytics/forecasts` | Method, modelVersion, period, confidence, `isForecast: true`, caveats |
| `GET /analytics/anomalies` | Method, severity, expected range, caveats |

**Pipeline (do not skip steps):**

1. Auth + active user  
2. Optional PII strip unless `LLM_ALLOW_PII=true`  
3. `ILlmIntentMapper` → metric/filter IDs only  
4. Validate against catalog allowlist  
5. Intersect geography with authorized IDs  
6. Build parameterized plan → execute  
7. Audit + return rows, explanation, time range, source, freshness, disclosure flags  

**Approved metrics (catalog):**

| Metric ID | Allowed dimensions |
| --- | --- |
| `total_revenue` | period_month, lga, ward, street, agency |
| `revenue_by_lga` | period_month, lga |
| `revenue_by_ward` | period_month, lga, ward |
| `revenue_by_street` | period_month, lga, ward, street |
| `collection_count` | period_month, lga, ward, agency |
| `avg_payment` | period_month, lga, ward, agency |

### Phase F — Workers

- [ ] Hangfire/queue jobs: forecast, anomaly, import  
- [ ] Persist `analytics_runs` with model name/version/status/JSON summaries  
- [ ] **Job producers** (Nest currently has consumers but no enqueue path — fix in .NET)  
- [ ] Scope listed forecasts/anomalies by agency/geo when storing real runs  
- [ ] Separate worker host process  

### Phase G — WhatsApp

| Endpoint | Behavior |
| --- | --- |
| `GET /whatsapp/webhook` | Meta verify (`hub.mode`, `hub.verify_token`, `hub.challenge`) |
| `POST /whatsapp/webhook` | Validate `X-Hub-Signature-256` on **raw body**; idempotent store; fast ACK; process async |
| `POST /whatsapp/link` | Bearer; verify ownership OTP against `phone_verifications` (Nest is incomplete — fix here) |

- [ ] Reuse same analytics authz for inbound questions  
- [ ] Minimized outbound replies via Meta Graph API  
- [ ] Never put WhatsApp tokens in client apps  

### Phase H — Integrations & ops

- [ ] Optional read-only reporting `DbContext` / Dapper connection  
- [ ] `IEbsClient` + scheduled pull when EBS is defined  
- [ ] Azure Key Vault (or AWS) secrets provider  
- [ ] Real SMS + LLM provider selection from config (Nest ignores several env flags today — honor them in .NET)  
- [ ] Docker Compose: SQL Server + Redis; API + Worker images  
- [ ] Dev seed equivalent (`+2348000000001` / `ChangeMe123!` / `DEMO-AGENCY`) blocked in Production  

---

## 8. Cross-cutting security (non-negotiable)

| Rule | Implementation hint |
| --- | --- |
| No arbitrary SQL from users or LLM | Catalog + parameterized templates only |
| Authz in depth | JWT + role policies + geo service on every data path |
| Hashed secrets at rest | OTP hash, refresh hash; never log raw codes/tokens |
| Redacted logs | Strip password, otp, token, authorization headers |
| Platform admin audit | Record when privileged endpoints are hit |
| Throttle auth harder | Separate limiter for register/login/OTP |
| TLS + SQL encrypt | Match `DB_ENCRYPT` / production flags |
| Forecast honesty | Always flag `isForecast` / caveats; never as observed facts |

---

## 9. Nest → .NET package map

| Nest / Node | ASP.NET |
| --- | --- |
| `@nestjs/jwt` + passport-jwt | `Microsoft.AspNetCore.Authentication.JwtBearer` |
| `bcryptjs` | BCrypt.Net-Next or Identity `PasswordHasher` |
| `libphonenumber-js` | libphonenumber-csharp |
| `class-validator` | FluentValidation |
| `@nestjs/typeorm` + `mssql` | EF Core SQL Server |
| `bullmq` + `ioredis` | Hangfire / Azure Queue |
| `@nestjs/swagger` | Swashbuckle.AspNetCore |
| `@nestjs/throttler` | Built-in rate limiting |
| `@nestjs/terminus` | AspNetCore.HealthChecks |
| `helmet` | security headers middleware |
| `nestjs-pino` | Serilog |
| HMAC WhatsApp | `HMACSHA256` on raw request body |

---

## 10. Configuration parity

Map these env keys (see `.env.example`) into `appsettings` + environment variables:

`NODE_ENV`→`ASPNETCORE_ENVIRONMENT`, `PORT`, `API_PREFIX`, `CORS_ORIGINS`,  
`DB_*`, `REPORTING_DB_*`, `JWT_*`, `OTP_*`, `PAYE_*`,  
`THROTTLE_*`, `QUEUE_ENABLED` / `REDIS_*`, `SECRETS_*`,  
`LLM_*`, `SMS_*`, `WHATSAPP_*`, `GEO_MIN_AGGREGATION_COUNT`, `EBS_*`

---

## 11. Open LRP decisions (block production, not scaffolding)

1. Official PAYE ID format and issuing authority  
2. Meaning of “EBS” and credentials  
3. Final approved metrics/dimensions + disclosure thresholds  
4. SMS, LLM, and WhatsApp Business production providers + PII policy  
5. Agency onboarding and how `platform_admin` is elevated  

Scaffold stubs behind interfaces so development can continue.

---

## 12. Acceptance criteria for “feature-complete” .NET API

A release is parity-complete when:

1. All endpoints in `docs/API_CONTRACT.md` behave as documented (status codes + envelopes).  
2. Auth refresh rotation and OTP attempt/cooldown rules match.  
3. Geography + agency enforcement cannot be bypassed via query body or LLM output.  
4. Analytics only executes allowlisted metric plans.  
5. WhatsApp signature verification and idempotency work; link requires real OTP verification.  
6. Workers can enqueue and complete forecast/anomaly runs with persisted metadata.  
7. Audit trail covers register, verify, login, analytics, dashboard, WhatsApp, PAYE.  
8. Health, migrations, and non-production seed work; production refuses seed.  
9. Demo/stub providers are clearly selectable via config and swappable without rewriting domain code.

---

## 13. Related docs

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — scalable design principles  
- [`API_CONTRACT.md`](API_CONTRACT.md) — frontend-facing contract  
- [`openapi.yaml`](openapi.yaml) — OpenAPI source of truth  
- [`OPERATIONS.md`](OPERATIONS.md) — ops / backup notes  
- [`.env.example`](../.env.example) — configuration surface  
- [`README.md`](../README.md) — NestJS local setup  

---

## 14. Recommended build sequence for the ASP.NET rewrite

1. **Solution + EF models** against existing SQL schema  
2. **Auth + Users + Audit + Health** (hardest security path first)  
3. **Geography service**  
4. **Dashboard** (demo → reporting)  
5. **Analytics pipeline + catalog + stub LLM/executor**  
6. **Worker host + forecast/anomaly** (include producers)  
7. **WhatsApp** (raw body HMAC + link OTP fix + outbound)  
8. **Real adapters** (reporting SQL, LLM, SMS, secrets, EBS)  
9. **Admin/onboarding** APIs and role policies  
10. **Contract tests** against `openapi.yaml` for Nest ↔ .NET parity  

When both backends share the same DB and contract, cut over with a reverse proxy or DNS switch; keep Nest as reference until .NET acceptance criteria pass.
