# DrawColab

A collaborative whiteboard. Open a room, share the link, and everyone in it sees each stroke as it is drawn. Shapes, text and arrows are saved to Postgres, so a board survives a refresh and a closed tab.

## Stack

| Layer | Technology |
| --- | --- |
| Monorepo | Turborepo + pnpm workspaces |
| Frontend | Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4 |
| HTTP API | Express, JWT auth, bcrypt |
| Realtime | `ws` WebSocket server |
| Database | PostgreSQL 16 via Prisma 7 |
| Drawing | HTML canvas, `perfect-freehand` for the pen tool |

## Layout

```
apps/
  web/            Next.js frontend, canvas engine, UI
  http-backend/   Express REST API (port 3003)
  ws-backend/     WebSocket server (port 8080)
packages/
  db/             Prisma schema and client
  common/         Zod schemas shared by the API
  backend-common/ JWT secret config
  ui/             Shared React components
  eslint-config/  Shared ESLint config
  typescript-config/ Shared tsconfig bases
```

## Getting started

### 1. Prerequisites

- Node.js 18 or newer
- pnpm 9 (`corepack enable` will pick up the pinned version)
- Docker, for the database

### 2. Install

```sh
pnpm install
```

### 3. Start the database

```sh
docker compose up -d
```

This starts Postgres 16 on port 5432 with a named volume, so data survives a restart. Check it is healthy with `docker compose ps`.

### 4. Configure the environment

Copy the example file and adjust it if you changed the compose credentials:

```sh
cp packages/db/.env.example packages/db/.env
```

| Variable | Default | Used by |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://postgres:mysecretpassword@localhost:5432/postgres` | Prisma |
| `JWT_SECRET` | `123456789` | Both backends |

`JWT_SECRET` falls back to a hardcoded development value. Set a real one before deploying anywhere public.

### 5. Apply the schema

```sh
pnpm --filter @repo/db exec prisma migrate dev
```

### 6. Run everything

```sh
pnpm run dev
```

| Service | URL |
| --- | --- |
| Web | http://localhost:3000 |
| HTTP API | http://localhost:3003 |
| WebSocket | ws://localhost:8080 |

Both backends run `tsc -b` before starting, so a backend edit needs a restart. The web app hot-reloads.

## Scripts

Run from the repository root:

| Command | Effect |
| --- | --- |
| `pnpm run dev` | Start all apps in watch mode |
| `pnpm run build` | Build all apps and packages |
| `pnpm run lint` | Lint every workspace |
| `pnpm run check-types` | Type-check every workspace |
| `pnpm run format` | Format with Prettier |

Scope any of them with a Turbo filter, for example `pnpm exec turbo build --filter=web`.

## Using the board

| Tool | Shortcut | Notes |
| --- | --- | --- |
| Pen | `P` | Freehand, pressure-simulated |
| Rectangle | `R` | Drag to size |
| Ellipse | `O` | Drag to size |
| Line | `L` | Straight segment |
| Arrow | `A` | Straight segment with a filled head |
| Text | `T` | Click to place, double-click existing text to edit |
| Eraser | `E` | Click or drag across a shape |

Text commits on `Enter` or when you click away, and `Escape` discards the edit. Clearing a text box deletes the shape.

## API

All routes are mounted under `/api`. Everything except sign-up, sign-in and the chat history requires an `Authorization` header carrying the JWT.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/user/signUp` | Create an account |
| `POST` | `/api/user/signIn` | Exchange credentials for a JWT |
| `POST` | `/api/room/create` | Create a room |
| `GET` | `/api/room/room` | List the signed-in user's rooms |
| `GET` | `/api/room/:slug` | Look up a room by slug |
| `GET` | `/api/room/chat/:roomId` | Full shape history for a room |

### WebSocket protocol

Connect to `ws://localhost:8080?token=<jwt>`, then send JSON messages:

| Type | Payload | Effect |
| --- | --- | --- |
| `join_room` | `roomId` | Subscribe to a room's broadcasts |
| `chat` | `message` (JSON string containing `shape`) | Persist and broadcast a new shape |
| `update` | `message` (JSON string containing `shape.id` and `shape.text`) | Edit an existing shape |
| `erase` | `shapeIds` | Delete shapes and broadcast the removal |

The server also pushes `presence` messages carrying the number of people on the board.

## How the canvas works

The drawing engine lives in `apps/web/draw/`. Each tool owns its own module so a new one can be added without touching the others:

| File | Responsibility |
| --- | --- |
| `index.ts` | The `Draw` class: event handling, rendering, socket traffic |
| `types.ts` | The `Shape` union |
| `arrow.ts` | Arrow geometry, hit testing, painting |
| `eraser.ts` | Hit testing and path-based erasing |
| `text.ts` | Measurement, layout, hit testing, painting |
| `http.ts` | Loads a room's shape history |

Two things are worth knowing before you extend it:

**The eraser has an explicit switch over shape types.** `isPointInShape` in `eraser.ts` ends in `default: return false`, so a new shape type is invisible to the eraser until you add a case for it. Miss this and the shape can be drawn but never removed. Text needs the canvas context passed in, because it has to be measured to know its bounds.

**Shapes are stored as one JSON blob per row.** The `Chat` table holds a `message` column containing `{"shape": {...}}`, and the shape's own `id` doubles as the row's primary key. That is what lets `update` and `erase` address a shape directly.

## Theming

Colours are defined once in `apps/web/app/globals.css`. The ink ramp is **semantic**: `ink-950` always means the page background and `ink-50` always means the strongest text. Light mode inverts the whole ramp under `:root[data-theme="light"]`, so components never branch on the active theme.

Any new colour must be added to both the `@theme` block and the light override, or it will not respond to the toggle.

The board itself stays dark in both themes, because every drawing tool strokes white.

## Notes

- `apps/web/draw/Game.ts` is dead code kept for reference. It has a pre-existing type error and is excluded in `apps/web/tsconfig.json`. Deleting it would let you drop that exclusion.
- The JWT lives in `localStorage` under the key `authorization`. There is no server-side session, so signing out is purely client-side.
- `apps/web/config.ts` hardcodes the backend URLs. Point it at your deployed hosts before shipping.
