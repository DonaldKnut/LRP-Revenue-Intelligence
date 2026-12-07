# LRP Revenue Intelligence — Frontend

React + TypeScript (Vite) UI for the NestJS Revenue Intelligence API.

## Assumptions

- Backend OpenAPI contract at `../docs/API_CONTRACT.md` / `../docs/openapi.yaml`
- Access token kept in memory; refresh token in `sessionStorage` (not `localStorage`)
- Frontend role checks are **presentation only** — API responses remain authoritative
- WhatsApp launcher opens a public handoff URL only (no Meta secrets in the browser)
- Geography “map” panel shows selected API units until LRP provides an approved basemap

### Needs LRP input

- Final brand assets / approved PAYE label wording
- Production WhatsApp `wa.me` / handoff destination
- Official GIS/basemap source for true map polygons
- Agency onboarding UX for collecting `agencyId` beyond the seed default

## Local setup

1. Start the NestJS API (LocalDB or SQL Server) on port 3000.
2. Configure frontend env:

```bash
cp .env.example .env
```

3. Install and run:

```bash
npm install
npm run dev
```

App: http://localhost:5173  
Swagger (backend): http://localhost:3000/docs

### Demo credentials (backend seed)

- Phone: `+2348000000001`
- Password: `ChangeMe123!`

### API connection

Point `VITE_API_BASE_URL` at the Nest API (`/api/v1`). All UI calls go through `src/api/lrpApi.ts` — backend engineer owns CORS, auth, and route implementations.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview build |

## Styling (Tailwind + dark theme)

- **Tailwind v4** is wired via `@tailwindcss/vite` (see `vite.config.ts`). Entry: `src/styles/tailwind.css` (`@theme` tokens, `dark:` variant bound to the app's `[data-theme='dark']` attribute). Preflight is intentionally disabled so the existing design system keeps working.
- Cascade layers: `src/styles/{global,app,glass,toast}.css` are wrapped in `@layer legacy` (declared first in `tailwind.css`) so Tailwind utilities override them. Converted components (shared `ui.tsx`, `WhatsAppLauncher`, `ToastViewport`) now use utility classes; the large `glass.css` chat stylesheet is being migrated incrementally.
- **Dark theme**: `src/styles/theme-refresh.css` re-skins the chat to a warm-stone palette with a single gold accent, hairline borders and flat surfaces (no green radial glow / gradient cards). Toggle light/dark from the chat **Settings** panel.

## Security notes

- No secrets, DB credentials, or model-provider keys in frontend code
- Do not log personal data or tokens to the console
- Hiding a nav item does not grant/deny access — the API enforces authorization
