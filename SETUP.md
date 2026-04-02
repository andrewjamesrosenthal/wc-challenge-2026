# World Cup Challenge 2026 — Setup Guide

A production-ready full-stack bracket challenge app for the 2026 FIFA World Cup.
48 teams · 12 groups · 104 matches · Pools · Live scoring · Admin dashboard.

---

## Tech Stack

- **Next.js 15** (App Router, TypeScript)
- **Tailwind CSS v4**
- **Prisma ORM + PostgreSQL**
- **NextAuth v5** (credentials + Google OAuth)
- **Zod** (validation)
- **@dnd-kit** (drag-and-drop group picker)
- **sonner** (toasts)

---

## Local Development

### Prerequisites

- Node.js 18+
- PostgreSQL (local or hosted)
- pnpm / npm / yarn

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Random secret: `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` | Optional — Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Optional — Google OAuth |

### 3. Set up the database

```bash
# Generate Prisma client
npm run db:generate

# Create tables (development)
npm run db:push

# OR run full migrations
npm run db:migrate
```

### 4. Seed the database

```bash
npm run db:seed
```

This creates:
- Full 2026 World Cup tournament (48 teams, 12 groups, 104 matches)
- Demo users: `admin@wcc2026.com` / `demo@wcc2026.com` (password: `password123`)
- A public demo pool: `world-cup-office-pool`
- Default scoring rules

### 5. Start the dev server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Database Schema Overview

```
Tournament → Groups → GroupTeams → Teams
         → Matches (104 total)

User → Entries → EntryGroupPrediction (12, one per group)
              → EntryThirdPlaceRanking (12 third-place teams ranked 1-12)
              → EntryKnockoutPick (one per knockout match)

Pool → PoolMembership (users)
     → PoolEntry (entry ↔ pool link)
     → ScoringRuleSet
     → PoolInvite
```

---

## Deployment (Vercel)

### 1. Push to GitHub

```bash
git add .
git commit -m "Initial World Cup Challenge 2026"
git push
```

### 2. Deploy to Vercel

1. Import project at [vercel.com/new](https://vercel.com/new)
2. Add all environment variables from `.env.example`
3. Set `DATABASE_URL` to your hosted Postgres URL
   - Recommended: [Neon](https://neon.tech) or [Supabase](https://supabase.com) (free tier)
   - Or use Vercel Postgres (built-in)

### 3. Run migrations on deploy

Add to your Vercel project settings → Build Command:

```
prisma generate && prisma migrate deploy && next build
```

### 4. Run seed on first deploy

After deploy, run in Vercel's CLI or a one-off function:

```bash
npx vercel env pull .env.production.local
DATABASE_URL=your-prod-url npm run db:seed
```

---

## PostgreSQL Setup (local)

```bash
# macOS with Homebrew
brew install postgresql@16
brew services start postgresql@16
createdb wcc2026

# Set DATABASE_URL
DATABASE_URL="postgresql://$(whoami)@localhost:5432/wcc2026"
```

---

## Admin Access

1. Log in as `admin@wcc2026.com` (password: `password123`)
2. Visit `/admin` to access the admin dashboard
3. Visit `/admin/results` to enter official match results

To grant admin to another user, run:

```sql
INSERT INTO "AdminUserRole" (id, "userId", role)
VALUES (gen_random_uuid(), 'user-id-here', 'SUPER_ADMIN');
```

---

## Scoring System (defaults)

| Event | Points |
|---|---|
| Correct group winner | +8 |
| Correct group runner-up | +6 |
| Correct third-place team | +4 |
| Exact full group order | +10 (bonus) |
| Correct 3rd-place qualifier | +6 |
| Round of 32 winner | +10 |
| Round of 16 winner | +20 |
| Quarterfinal winner | +40 |
| Semifinal winner | +80 |
| Third-place match winner | +40 |
| Final winner | +120 |
| Champion bonus | +100 |

---

## Plugging in Real FIFA Data

When the 2026 World Cup draw is officially announced:

1. Update teams in `prisma/seed.ts` with official group assignments
2. Re-run the seed: `npm run db:seed`
3. Update match schedules via the admin dashboard or a migration

When match results come in:
- Use `/admin/results` to enter official scores
- The app auto-rescores all entries and updates leaderboards

---

## Key Files

```
prisma/
  schema.prisma         — Full database schema
  seed.ts               — 48 teams, 12 groups, demo data

lib/
  tournament-logic.ts   — Group standings, bracket generation, third-place ranking
  scoring-engine.ts     — Entry scoring, pool rankings
  db.ts                 — Prisma client singleton
  utils.ts              — Utilities

auth.ts                 — NextAuth configuration
middleware.ts           — Route protection

app/
  page.tsx              — Landing page
  dashboard/            — User dashboard
  entry/                — Entry creation & editing
  pool/                 — Pool creation, joining, leaderboards
  tournament/[id]/      — Tournament overview & leaderboard
  admin/                — Admin dashboard & results management

components/
  group/GroupPicker.tsx       — Drag-and-drop group prediction UI
  group/ThirdPlaceRanker.tsx  — Third-place team ranking UI
  bracket/KnockoutBracket.tsx — Visual knockout bracket
  leaderboard/LeaderboardTable.tsx
  layout/Navbar.tsx
  ui/                         — shadcn-compatible UI primitives
```

---

## TODO / Future Enhancements

- [ ] Advanced Mode: per-match score predictions with auto-computed standings
- [ ] Email invites via Resend
- [ ] Cached leaderboards via Redis/Upstash
- [ ] Real-time score updates via SSE or WebSockets
- [ ] Mobile-optimized bracket view
- [ ] Entry duplication
- [ ] Per-match lock enforcement
- [ ] Compare entries side-by-side page
- [ ] Official FIFA API integration
- [ ] Social sharing of predictions
