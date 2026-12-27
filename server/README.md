# Perisan Colors — Express + TypeScript API

Standalone Express 5 + TypeScript backend extracted from the existing API, separate from the Rust `backend/`.

## Layout

```
server/
  app.ts            Express app: middleware, routes, production static serving
  server.ts         HTTP listener
  logger.ts         Console + file logger (server/logs/)
  configs/          Environment configuration
  controllers/      Request handlers
  data/             SQLite schema and seed data
  middlewares/      Security headers, sessions, rate limiting, errors
  models/           SQLite queries and row mapping
  routes/           Route definitions
  services/         Database and session services
  utils/            Errors, validation, password hashing
```

## Run

```bash
cd server
npm install
npm run dev
```

Defaults to `http://127.0.0.1:8787`. Configure with `HOST`, `PORT`, `NODE_ENV`, `DATABASE_PATH` (env or `server/.env`).

## OAuth (Google + GitHub)

Copy `server/.env.example` to `server/.env` and fill in the provider credentials. Callback URLs registered with each provider:

- Google: `http://localhost:8787/api/auth/google/callback` (or `GOOGLE_CALLBACK_URL`)
- GitHub: `http://localhost:8787/api/auth/github/callback` (or `GITHUB_CALLBACK_URL`)

Set `OAUTH_BASE_URL` to the public API origin and `CLIENT_URL` to the frontend origin (defaults: `http://localhost:8787` and `http://localhost:5173` in development, relative in production).

Flow:

- `GET /api/auth/google` / `GET /api/auth/github` — redirect to the provider with a CSRF state cookie.
- `GET /api/auth/google/callback` / `GET /api/auth/github/callback` — verify state, exchange code, find/link/create the user by verified email, start the session cookie, redirect to the client.

Accounts are linked through the `oauth_accounts` table (`provider`, `provider_id`, `user_id`). OAuth sign-up creates a user with a unique username derived from the email; existing accounts with the same verified email are linked automatically.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Watch mode via `tsx` |
| `npm run build` | Compile to `server/dist/` |
| `npm start` | Run the compiled production build |
| `npm run typecheck` | Type-check only |

The database defaults to `../data/raangidb` relative to `server/` and is created and seeded automatically from `server/data/`.
