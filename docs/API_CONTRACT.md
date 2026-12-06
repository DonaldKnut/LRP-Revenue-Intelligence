# LRP Revenue Intelligence — API Contract

Base path: `/api/v1`  
Auth header: `Authorization: Bearer <accessToken>`  
Interactive OpenAPI: `/docs`

## Error envelope

| Field | Type | Notes |
| --- | --- | --- |
| statusCode | number | HTTP status |
| message | string | Human-readable |
| error | string | Error name |
| timestamp | string | ISO-8601 |

Common statuses: `400` validation, `401` auth, `403` forbidden, `409` conflict, `429` throttled, `500` server.

---

## Auth

### `POST /auth/register`
**Auth:** public · **Throttle:** strict

Request:
```json
{
  "phone": "+2348012345678",
  "firstName": "Ada",
  "lastName": "Okafor",
  "email": "ada@example.com",
  "agencyId": "uuid",
  "password": "ChangeMe123!"
}
```

Response `201/200`:
```json
{
  "userId": "uuid",
  "phoneE164": "+2348012345678",
  "status": "pending_phone_verification",
  "message": "Registration successful. Verify phone with the one-time code."
}
```

Errors: `400` invalid phone/agency, `409` phone exists.

### `POST /auth/verify-phone`
**Auth:** public

Request: `{ "phone": "+234...", "code": "123456" }`

Response:
```json
{
  "userId": "uuid",
  "status": "active",
  "payeProfileId": "LRP-PAYE-2026-A1B2C3D4",
  "payeDisclaimer": "This identifier is system-issued for LRP Revenue Intelligence and is not an official tax identifier."
}
```

Errors: `400` expired/missing, `401` bad code, `403` attempt limit.

### `POST /auth/resend-code`
**Auth:** public · cooldown + hourly send limits

Request: `{ "phone": "+234..." }`  
Response: `{ "message": "If eligible, a new code has been sent." }`

### `POST /auth/login`
**Auth:** public

Request: `{ "phone": "+234...", "password": "..." }`

Response:
```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "user": { "id": "uuid", "role": "agency_user", "agencyId": "uuid", "phoneE164": "+234..." }
}
```

Errors: `401` invalid credentials, `403` inactive.

### `POST /auth/refresh`
**Auth:** public · rotates refresh token (old revoked)

Request: `{ "refreshToken": "..." }`  
Response: new `accessToken` + `refreshToken` pair.  
Errors: `401` invalid/revoked/expired.

### `POST /auth/logout`
**Auth:** public (revokes provided refresh token)

Request: `{ "refreshToken": "..." }`  
Response: `{ "message": "Logged out" }`

---

## Users

### `GET /users/me`
**Auth:** bearer · any active role

Returns profile, agency, PAYE profile (with disclaimer), geographic permissions, WhatsApp link status.

Errors: `401`, `403` inactive, `404`.

---

## Dashboard

### `GET /dashboard/summary`
**Auth:** bearer · agency-scoped

Returns KPIs for authorized geography, data source label, `freshnessAsOf`, caveats.  
Does not include forecasts as observed facts.

### `GET /dashboard/geography`
**Auth:** bearer · geography filtered server-side

Returns authorized LGA/ward/street units with aggregates when above disclosure threshold.

---

## Analytics

### `POST /analytics/query`
**Auth:** bearer

Request:
```json
{
  "question": "What was total revenue last month by LGA?",
  "geographicUnitIds": ["uuid"]
}
```

Response kinds:
- `result` — answer text in `explanation`; when the question maps to the approved metrics, also returns `metricId`, `timeRange`, `dataSource`, `disclosure`, and `result.rows`. May include `links[]`, `suggestions[]`, `requiresAuth`, and `caveats[]`.
- `clarification` — `clarificationQuestion`
- `unsupported` — `message`

This endpoint is the **tax + revenue assistant** and is shared with authenticated chat.

### `POST /analytics/guest-query`
**Auth:** public · **Throttle:** 20 req / 60s · demo agency scope

Request:
```json
{ "question": "Explain PAYE remittance duties and penalties" }
```

Same enriched response shape as `/analytics/query`. Guests get curated Nigerian tax guidance and demo-agency revenue metrics only; personal/record requests return `requiresAuth: true` so the UI can prompt sign-in. PII is stripped before any model call, and agency scope is enforced server-side.

Authorization and allowlist validation are enforced in the service layer; the LLM only proposes catalog IDs and never decides permissions.

### `GET /analytics/forecasts?metricId=`
**Auth:** bearer

Each item includes `method`, `modelVersion`, `period`, `confidenceInterval`, `isForecast: true`, and caveats.

### `GET /analytics/anomalies?metricId=`
**Auth:** bearer

Each item includes `method`, `severity`, expected range, caveats. Not presented as confirmed incidents.

---

## WhatsApp

### `GET /whatsapp/webhook`
**Auth:** public · Meta verification (`hub.mode`, `hub.verify_token`, `hub.challenge`)

Returns challenge string on success; `401` on failure.

### `POST /whatsapp/webhook`
**Auth:** public · requires valid `X-Hub-Signature-256` (skipped only for local dev when no app secret is set)

Acknowledges quickly (`accepted`) and processes idempotently (dedupe on WABA + message id). The bot answers text questions:
- **Linked, active numbers** → tax + authorized revenue answers via the assistant pipeline.
- **Unlinked numbers** → a linking prompt (link-required policy); no data is returned.
- **Inactive accounts** → a short "not active" notice.

Outbound replies are sent via the Meta WhatsApp Cloud API (`WHATSAPP_SENDER=meta`) or logged with the stub sender (`stub`).

### `POST /whatsapp/link/request`
**Auth:** bearer

Request: `{ "phone": "+234..." }` → issues a hashed OTP (purpose `whatsapp_link`) for the number. In development the response includes `debugCode`.

### `POST /whatsapp/link`
**Auth:** bearer

Request: `{ "phone": "+234...", "code": "123456" }`  
Verifies the latest linking OTP (hash, expiry, attempts) and only then binds the number to the account.

### `POST /whatsapp/simulate`
**Auth:** public (dev only; `403` in production) · throttled

Request: `{ "from": "+234...", "text": "..." }` → runs one message through the bot and returns `{ status, reply }`. Useful for local testing without Meta.

---

## Health

### `GET /health`
**Auth:** public · DB ping

---

## Roles

| Role | Scope |
| --- | --- |
| `platform_admin` | Explicit platform operations; access audited |
| `agency_admin` | Agency administration within agency |
| `agency_user` | Standard agency analytics access |

Every data query enforces agency + geographic permissions on the server.