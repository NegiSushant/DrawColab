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
| Select | `V` | Click a shape, or drag a marquee. Drag a shape to move it |
| Hand | `H` | Drag to pan. Space and drag does the same from any tool |
| Pen | `P` | Freehand, pressure-simulated |
| Rectangle | `R` | Drag to size |
| Ellipse | `O` | Drag to size |
| Line | `L` | Straight segment |
| Arrow | `A` | Straight, curved or elbow, with an optional head |
| Text | `T` | Click to place, double-click existing text to edit |
| Eraser | `E` | Click or drag across a shape |

Text commits on `Enter` or when you click away, and `Escape` discards the edit. Clearing a text box deletes the shape.

## Shape properties

Selecting any shape tool opens the properties panel on the left. It edits the style of the next shape you draw, and, when something is selected with the Select tool, the style of that selection too.

The panel shows only the sections that can affect the active tool. A pen has no corners to round and an arrow has no background to fill, so those controls are hidden rather than shown doing nothing.

| Tool | Sections |
| --- | --- |
| Pen | Stroke, background, stroke width, pressure, opacity |
| Rectangle | Stroke, background, stroke width, stroke style, sloppiness, edges, opacity, layers |
| Ellipse | Stroke, background, stroke width, stroke style, sloppiness, opacity, layers |
| Line | Stroke, background, stroke width, stroke style, sloppiness, edges, opacity, layers |
| Arrow | Stroke, stroke width, stroke style, sloppiness, arrow type, arrowheads, opacity, layers |
| Text | Stroke, font family, font size, text align, opacity, layers |

| Section | Values |
| --- | --- |
| Stroke | Five colours. For text this is the glyph colour |
| Background | No fill plus four colours |
| Stroke width | 1, 2, 4 |
| Stroke style | Solid, dashed, dotted |
| Sloppiness | Architect, artist, cartoonist |
| Edges | Sharp, round |
| Pressure | Constant width, simulated pressure |
| Arrow type | Straight, curved, elbow |
| Arrowheads | None, at end |
| Font family | Hand-drawn, normal, code, serif |
| Font size | S, M, L, XL (16, 20, 28, 36 px) |
| Text align | Left, centre, right |
| Opacity | 0 to 100 |
| Layers | Send to back, send backward, bring forward, bring to front |

Sloppiness and edges are drawn with [rough.js](https://roughjs.com), so a shape's wobble is generated rather than stored. The seed is hashed from the shape's id, which keeps a shape looking identical across repaints instead of shimmering while you pan or drag it.

Layers are the paint order. It is persisted in `Chat.zIndex`, so a reordered board looks the same after a refresh and to everyone else in the room.

Every style field lives in `ShapeStyle` and is stored on the shape, so a board reopened later keeps its colours, fonts and arrow shapes. Shapes saved before a field existed fall back to the default through `resolveStyle`.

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
| `update` | `message` (JSON string containing `shape`) | Edit an existing shape, or restyle it |
| `erase` | `shapeIds` | Delete shapes and broadcast the removal |
| `reorder` | `shapeIds` | Rewrite the paint order for the room |

The server also pushes `presence` messages carrying the number of people on the board.

## How the canvas works

The drawing engine lives in `apps/web/draw/`. Each tool owns its own module so a new one can be added without touching the others:

| File | Responsibility |
| --- | --- |
| `index.ts` | The `Draw` class: event handling, rendering, socket traffic |
| `types.ts` | The `Shape` union |
| `viewport.ts` | The camera: world/screen conversion, panning, zooming |
| `selection.ts` | Selection geometry, hit testing, moving, chrome |
| `rectangle.ts` | Rectangle creation, hit testing, painting |
| `ellipse.ts` | Ellipse creation, hit testing, painting |
| `line.ts` | Line creation, hit testing, painting |
| `pencil.ts` | Freehand stroke creation, hit testing, painting |
| `arrow.ts` | Arrow geometry, hit testing, painting |
| `eraser.ts` | Hit testing and path-based erasing |
| `text.ts` | Measurement, layout, hit testing, painting |
| `style.ts` | The `ShapeStyle` type, the palettes, and the helpers that read them |
| `styleStore.ts` | The current style, held outside React so the canvas never reads a stale closure |
| `rough.ts` | The rough.js adapter: options per sloppiness preset, stable seeds |
| `http.ts` | Loads a room's shape history |

Every shape module follows the same shape, so a new tool is a copy of an existing one:

| Export | Purpose |
| --- | --- |
| `createX(id, fromX, fromY, toX, toY)` | Builds the shape from two corners, normalised |
| `isPointInX(x, y, shape, tolerance)` | Hit test, shared by the eraser and the selection tool |
| `drawX(ctx, shape)` | Paints the shape from its own style |
| `X_STROKE_WIDTH`, `X_HIT_TOLERANCE` | Tunable constants |

`index.ts` never draws a shape itself. It converts the pointer to world coordinates, calls `createX` on mouseup, and calls `drawX` from `clearCanvas`. The preview while dragging goes through the same `createX` + `drawX` pair, so what you see mid-drag is exactly what gets committed.

**A `drawX` reads the style off the shape it is given.** It does not rely on the caller having set `strokeStyle` or `fillStyle` first, and it wraps its work in `ctx.save()`/`ctx.restore()` so it cannot leak state into the next shape.

**`style` is optional on every shape.** Shapes persisted before the style model existed come back without one, so always read it through `resolveStyle(shape.style)` rather than reaching for `shape.style.stroke`.

Two things are worth knowing before you extend it:

**The eraser has an explicit switch over shape types.** `isPointInShape` in `eraser.ts` ends in `default: return false`, so a new shape type is invisible to the eraser until you add a case for it. Miss this and the shape can be drawn but never removed. `selection.ts` delegates to the same function, so the shape also becomes un-selectable. Text needs the canvas context passed in, because it has to be measured to know its bounds.

**`selection.ts` also switches over shape types**, in `getShapeBounds` and `translateShape`. A new shape needs a case in both, or it cannot be box-selected or moved.

**The properties panel is gated per tool.** `ShapePanel.tsx` holds a `SECTIONS_BY_TOOL` map from tool to the list of sections to render, and `Canvas.tsx` passes the active tool down. A new style field needs an entry in that map for every tool it applies to, plus a case in the panel's `render` switch. Tools missing from the map fall back to the full section list, which is what the Select tool needs when it has a selection.

**Shapes are stored as one JSON blob per row.** The `Chat` table holds a `message` column containing `{"shape": {...}}`, and the shape's own `id` doubles as the row's primary key. That is what lets `update` and `erase` address a shape directly. The row's `zIndex` column carries the paint order, and `/api/room/chat/:roomId` returns rows sorted by it.

## Theming

Colours are defined once in `apps/web/app/globals.css`. The ink ramp is **semantic**: `ink-950` always means the page background and `ink-50` always means the strongest text. Light mode inverts the whole ramp under `:root[data-theme="light"]`, so components never branch on the active theme.

Any new colour must be added to both the `@theme` block and the light override, or it will not respond to the toggle.

The board itself stays dark in both themes, because every drawing tool strokes white.

## Notes

- `apps/web/draw/Game.ts` is dead code kept for reference. It has a pre-existing type error and is excluded in `apps/web/tsconfig.json`. Deleting it would let you drop that exclusion.
- The JWT lives in `localStorage` under the key `authorization`. There is no server-side session, so signing out is purely client-side.
- `apps/web/config.ts` hardcodes the backend URLs. Point it at your deployed hosts before shipping.
- After changing `packages/db/prisma/schema.prisma`, run `npx prisma generate` **and** `npx tsc -b --force` in `packages/db`. The generated client is TypeScript that the package compiles to JavaScript, and a plain `tsc -b` will not re-emit it, which leaves the backends failing at runtime with `ERR_MODULE_NOT_FOUND`.
