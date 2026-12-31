# Deployment Guide — my_waterRule

## 1. Prerequisites

- Node.js `>= 20`
- pnpm `>= 9`
- MongoDB Atlas or self-hosted MongoDB replica set (recommended for future multi-document transactions on unified checkout)

## 2. Environment Variables

### Backend (`apps/api/.env`)

Copy `apps/api/.env.example` to `apps/api/.env` and supply production values:

```env
NODE_ENV=production
PORT=4000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/my_waterRule?retryWrites=true&w=majority
CLIENT_URL=https://app.example.com
JWT_ACCESS_SECRET=<minimum-32-character-random-secret>
JWT_ACCESS_EXPIRES_IN=15m
```

Generate a strong `JWT_ACCESS_SECRET`:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

> In `production`, `apps/api` fails fast on startup if `JWT_ACCESS_SECRET` is shorter than 32 characters or any mandatory variable is missing/invalid.

### Frontend (`apps/web/.env.production`)

```env
NEXT_PUBLIC_API_URL=https://api.example.com/api/v1
```

## 3. Production Build & Start Commands

From the repository root:

```bash
# Install dependencies (frozen lockfile in CI/CD)
pnpm install --frozen-lockfile

# Build shared package, API, and Next.js frontend
pnpm build

# Or build independently
pnpm build:api
pnpm build:web

# Start production servers
pnpm start:api
pnpm start:web
```

## 4. Health & Monitoring Probes

- **Liveness:** `GET /api/v1/health/live` → `200` when the Node.js process is responsive.
- **Readiness:** `GET /api/v1/health/ready` → `200` when MongoDB `readyState === 1`, else `503`.
- **Full status:** `GET /api/v1/health` → includes service name, environment, database state, and timestamp.
- Health routes are excluded from `apiRateLimiter`.

## 5. Logging & Request Tracing

- Logs are emitted as single-line structured JSON (`timestamp`, `level`, `service`, `message`, `meta`).
- Every HTTP response includes an `X-Request-Id` header matching the request log entry.
- Sensitive keys (`password`, `passwordHash`, `authorization`, `cookie`, `jwtAccessSecret`, `mongodbUri`, `token`, `secret`) are automatically redacted.

## 6. Reverse Proxy, HTTPS & Cookies

- `apps/api` enables `trust proxy = 1` in `production` so rate limiters identify the client IP behind a reverse proxy.
- Auth cookies use `HttpOnly`, `Secure` (in `production`), and `SameSite=Lax`.
- **Cross-site deployment note:** if `apps/web` and `apps/api` are deployed on different registrable domains (e.g. `web.vercel.app` and `api.render.com`), configure a shared custom domain/subdomain (`app.yourdomain.com` + `api.yourdomain.com`) or update cookie `sameSite` to `'none'` over HTTPS.

## 7. MongoDB Production Notes

- `autoIndex` is disabled when `NODE_ENV=production`. Sync schema indexes intentionally during releases before serving traffic.
- Never commit `.env` files or credentials; verify `.gitignore` excludes them in CI.
- Take scheduled MongoDB backups and test restore procedures before launch.
