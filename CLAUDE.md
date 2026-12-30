# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with in this repository.

## Repository layout

Two independent packages in one repo (no workspace root):

- `client/` — React 19 + TypeScript + Vite + Tailwind CSS v4 SPA. Managed with **bun** (see `client/bun.lock`).
- `server/` — Express 5 + TypeScript API ("Perisan Colors"). Node >= 22.5, managed with npm. No test suite in either package.

## Commands

### Client (run from `client/`)

```bash
bun install
bun run dev          # vite dev server on http://localhost:5173, proxies /api -> http://127.0.0.1:8787
bun run build        # tsc --noEmit && vite build
bun run typecheck    # tsc --noEmit
bunx oxlint .        # lint
```

### Server (run from `server/`)

```bash
npm install
npm run dev          # tsx watch, listens on http://127.0.0.1:8787
npm run build        # compile to server/dist/
npm start            # production build; also serves ../client/dist statically
npm run typecheck
```

Configuration comes from `server/.env` (copy `server/.env.example`), loaded by `configs/config.ts` via `process.loadEnvFile`.

## Architecture

### Server

Request flow: `app.ts` (security headers → JSON parser → session middleware → write rate limit) → `routes/` → `controllers/` → `models/` (raw SQL).

- **Storage**: SQLite via the built-in `node:sqlite` (`DatabaseSync`) — no ORM, no external DB dependency. All queries go through `services/db.service.ts` helpers (`one`, `all`, `run`, `count`).
- **Database bootstrap**: on first run the DB is created and seeded automatically from `data/schema.sql` + `data/seed.json` at `../data/raangidb` (relative to repo root, override with `DATABASE_PATH`). The `oauth_accounts` table is created idempotently in `db.service.ts`, not in `schema.sql`.
- **Sessions**: cookie-based (`session` cookie, httpOnly, `sessions` table) via `middlewares/session.middleware.ts` and `services/session.service.ts`. No JWT. The client just uses `credentials: 'same-origin'` fetches.
- **Auth**: email/password (`utils/password.util.ts` hashing) plus OAuth sign-in for Google and GitHub (`controllers/oauth.controller.ts` + `services/oauth.service.ts`). OAuth flow: state cookie for CSRF → code exchange → find/link/create user by verified email → session cookie → redirect to client. Provider links live in the `oauth_accounts` table.
- **Errors**: controllers throw typed errors from `utils/`; `middlewares/error.middleware.ts` turns them into `{ error, field?, hex? }` JSON. `field` maps to a specific form input on the client.
- **Production mode** (`NODE_ENV=production`): `app.ts` serves `client/dist` and falls back to `index.html` for SPA routes.

### Client

- `src/lib/api.ts` is the single API layer — every backend call goes through it. Calls hit `/api*` (same origin); the Vite dev proxy forwards to the server. Server error JSON is normalized into `ApiError` (`.status`, `.field`, `.hex`).
- `src/context/AuthContext.tsx` hydrates from `GET /api/auth/me` and exposes login/register/logout/updateProfile/refresh. `src/lib/auth.ts` builds `/auth?mode=…&next=…` sign-in URLs; `next` must be a safe relative path (both client and server validate this).
- `src/pages/AuthPage.tsx` handles email sign-in, multi-step sign-up, and OAuth: "Continue with Google/GitHub" buttons do a full-page `window.location.assign('/api/auth/<provider>?next=…')`; failures come back as `?oauth_error=…` on `/auth`.
- Routing via `react-router-dom`: `/`, `/generator`, `/palettes`, `/colors`, `/auth`, `/u/:username`.
- Tailwind v4 via `@tailwindcss/vite` plugin (no `tailwind.config.js`); custom CSS in `src/index.css`.

## OAuth credentials (development)

Callback URLs to register with providers (defaults, overridable via `GOOGLE_CALLBACK_URL` / `GITHUB_CALLBACK_URL`):

- Google: `http://localhost:8787/api/auth/google/callback`
- GitHub: `http://localhost:8787/api/auth/github/callback`

`OAUTH_BASE_URL` (public API origin) and `CLIENT_URL` (frontend origin, `http://localhost:5173` in dev, empty/relative in prod) control redirect construction.
