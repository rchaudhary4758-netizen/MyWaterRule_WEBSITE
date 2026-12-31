# my_waterRule

Production-oriented **modular monolith** monorepo for **my_waterRule**.

## Technology Stack

- **Frontend (`apps/web`)**: Next.js (App Router), TypeScript, Tailwind CSS
- **Backend (`apps/api`)**: Node.js, Express.js, TypeScript
- **Shared (`packages/shared`)**: Shared TypeScript types and schemas
- **Database (planned)**: MongoDB with Mongoose (not yet implemented)
- **Package Manager**: pnpm workspaces

## Folder Structure

```text
.
├── apps/
│   ├── api/                        # Express.js API (TypeScript)
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   ├── database.ts     # Mongoose MongoDB connection lifecycle
│   │   │   │   └── environment.ts  # Environment variable validation
│   │   │   ├── middlewares/
│   │   │   │   └── errorHandler.ts # Centralized error & 404 handlers
│   │   │   ├── modules/
│   │   │   │   └── health/         # Health check module
│   │   │   │       ├── health.controller.ts
│   │   │   │       └── health.routes.ts
│   │   │   ├── utils/
│   │   │   │   └── appError.ts     # Typed operational error class
│   │   │   ├── app.ts              # Express app factory (Helmet, CORS, parsers)
│   │   │   └── server.ts           # HTTP server bootstrap & graceful shutdown
│   │   ├── .env.example            # Required environment variables template
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/                        # Next.js App Router app (TypeScript + Tailwind CSS)
│       ├── src/
│       │   └── app/
│       │       ├── globals.css     # Tailwind CSS entry
│       │       ├── layout.tsx      # Root layout
│       │       └── page.tsx        # Minimal placeholder page
│       ├── next.config.ts
│       ├── package.json
│       ├── postcss.config.mjs
│       └── tsconfig.json
├── packages/
│   └── shared/                     # Shared contracts & types
│       ├── src/
│       │   ├── types/
│       │   │   └── api.types.ts
│       │   └── index.ts
│       ├── package.json
│       └── tsconfig.json
├── .editorconfig
├── .gitignore
├── .prettierrc.json
├── eslint.config.mjs
├── package.json
├── pnpm-workspace.yaml
├── README.md
└── tsconfig.base.json
```

## Prerequisites

- Node.js `>= 20`
- pnpm `>= 9`

## Installation

```bash
pnpm install
```

## Running Both Applications

Run the shared build and start both `web` and `api` in parallel:

```bash
pnpm dev
```

- Web app: `http://localhost:3000`
- API server: `http://localhost:4000` (health check: `GET /api/v1/health`)

## Running Independently

### Frontend (`apps/web`)

From root:

```bash
pnpm dev:web
```

Or directly inside `apps/web` (after building `packages/shared` at least once):

```bash
cd apps/web
pnpm dev
```

### Backend (`apps/api`)

From root:

```bash
pnpm dev:api
```

Or directly inside `apps/api` (after building `packages/shared` at least once):

```bash
cd apps/api
pnpm dev
```

Required environment variables for `apps/api` (copy `apps/api/.env.example` to `apps/api/.env`):

- `NODE_ENV` (optional, default: `development`)
- `PORT` (required, default in example: `4000`)
- `MONGODB_URI` (required, `mongodb://` or `mongodb+srv://`)
- `CLIENT_URL` (required, valid `http://` or `https://` origin for CORS)
- `JWT_ACCESS_SECRET` (required, non-empty secret string)
- `JWT_ACCESS_EXPIRES_IN` (required, e.g., `15m`)

## Build & Production Start

```bash
# Build shared, api, and web
pnpm build

# Build individually
pnpm build:shared
pnpm build:api
pnpm build:web

# Start built applications
pnpm start:api
pnpm start:web
```

## Quality Checks

```bash
pnpm typecheck
pnpm lint
pnpm lint:fix
pnpm format
pnpm format:check
```

## Conventions

- Use `camelCase` for variables, functions, database fields, and API payloads.
- Organize backend features as isolated domain modules under `apps/api/src/modules/<feature>/`.
- Place cross-app types and schemas inside `packages/shared/src/`.
