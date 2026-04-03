# World Cup Challenge 2026

A production-ready full-stack bracket prediction app for the 2026 FIFA World Cup. Users predict group standings, rank third-place teams, and fill out a March Madness-style knockout bracket — no sign-in required to play, auth only needed to save picks and join pools.

## What this is

48 teams. 12 groups. 104 matches. Built specifically for the expanded 2026 format where the best 8 of 12 third-place teams advance to a 32-team knockout bracket.

**Key features:**
- Guest picks flow on the landing page — fully interactive, no account needed
- Groups auto-ranked by FIFA ranking on first load, fully drag-to-reorder
- Third-place team ranker with top-8 / bottom-4 divider
- March Madness-style click-to-pick bracket (R32 → R16 → QF → SF → Final)
- Smart bracket invalidation — changing a group only resets picks directly affected by teams that moved
- Private pools with invite codes, leaderboards, and custom scoring
- Live scoring as official results come in
- Admin panel for entering match results

## Tech stack

- **Framework:** Next.js 16.2 App Router (TypeScript), Turbopack
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** NextAuth v5 (credentials + Google OAuth, JWT strategy)
- **UI:** Tailwind CSS (loaded via CDN — required workaround for Turbopack/PostCSS sandbox restriction), shadcn/ui components
- **Drag-and-drop:** @dnd-kit/core + @dnd-kit/sortable
- **Guest state:** localStorage, no server calls needed for the picks flow

## Tournament logic

The official 2026 format:
- 12 groups (A–L), 4 teams each
- Top 2 from each group + best 8 of 12 third-place teams = 32 teams in knockout
- Round of 32 matchups follow official FIFA M73–M88 draw structure
- Third-place team slots: M74, M77, M79, M80, M81, M82, M85, M87

See `lib/tournament-logic.ts` for bracket generation, third-place ranking, and scoring config.
See `lib/demo-teams.ts` for the official 2026 draw teams (all 12 groups).

## Running locally

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in DATABASE_URL, NEXTAUTH_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET

# Run database migrations and seed
npx prisma migrate dev
npx prisma db seed

# Start dev server
npm run dev
```

The guest picks flow works without a database — all team data is hard-coded in `lib/demo-teams.ts`.

> **Note:** Tailwind is loaded via CDN script tag (`app/layout.tsx`) rather than PostCSS. `postcss.config.mjs` has been renamed to `.disabled` to prevent Turbopack from spawning node workers for PostCSS transforms (which fails in the sandbox environment). If you need custom Tailwind config, switch back to PostCSS and remove the CDN script.

## Project structure

```
app/
  page.tsx              # Landing page with guest picks flow
  dashboard/            # User dashboard (entries, pools)
  entry/                # Create/edit bracket entries
  pool/                 # Browse and join pools
  admin/                # Admin panel for entering results
  api/                  # API routes (auth, entries, pools, results)

components/
  picks/
    GuestPicksFlow.tsx  # 3-tab guest picks UI (Groups → 3rd Place → Bracket)
  layout/
    Navbar.tsx
  ui/                   # shadcn/ui components

lib/
  tournament-logic.ts   # Bracket structure, scoring, invalidation logic
  demo-teams.ts         # Official 2026 WC teams (48 teams, 12 groups)
  prisma.ts             # Prisma client singleton

prisma/
  schema.prisma         # Full database schema (20 models)
  seed.ts               # Seeds all 48 teams, groups, and matches
```

## Scoring defaults

| Event | Points |
|---|---|
| Correct group winner | 8 |
| Correct group runner-up | 6 |
| Correct group third | 4 |
| Exact group order (all 4) | +10 bonus |
| Correct third-place qualifier | 6 |
| Correct R32 pick | 10 |
| Correct R16 pick | 20 |
| Correct quarterfinal pick | 40 |
| Correct semifinal pick | 80 |
| Correct third-place match | 40 |
| Correct final pick | 120 |
| Champion bonus | +100 |

Scoring is configurable per pool.

## Notes for AI agents

- This is Next.js **16.2** — APIs and conventions differ from older versions. Read `node_modules/next/dist/docs/` before modifying anything.
- Tailwind loads via CDN, **not** PostCSS. Don't re-enable PostCSS or add `@tailwind` directives to CSS files.
- The `Write` tool creates new inodes — use `Edit` for file modifications while the dev server is running, or restart the server after a `Write`.
- Guest picks use `localStorage` key `wcc-2026-picks-v5`. Bump the version suffix when changing the state shape.
- Smart bracket invalidation is in `smartInvalidate()` / `cascadeDelete()` in `GuestPicksFlow.tsx`. Preserve this — a naive "reset all picks on group change" would be a regression.
