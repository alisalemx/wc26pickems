# 🏆 2026 World Soccer Tournament Prediction League

A friends-league prediction game for the 2026 World Soccer Tournament. Predict the exact
score of all **104 matches** and compete on a shared leaderboard. During the
tournament, results synced in automatically from
[football-data.org](https://www.football-data.org) and ESPN.

Built with **Vite + React 19 + TypeScript**, **Tailwind CSS v4**, **shadcn/ui**,
**Supabase** (Google auth + Postgres + RLS), hosted on **Cloudflare Workers**.

![The home page after the final, with Spain as world champions, the league's podium and Hall of fame, and the last day's matches](docs/screenshot.png)

## How it works

- **Predict** exact scores. Each match locks at kickoff, enforced in the
  database, not just the UI, so nobody can sneak a late pick.
- **Privacy until lock:** you can't see another player's pick for a match until
  it kicks off. (You *can* see the crowd's most-popular scorelines as anonymous
  aggregate counts, never tied to a name.)
- **Scoring** (computed live in SQL, never stored, so corrections are instant):
  exact score **3 pts**, correct outcome (W/D/L) **1 pt**, multiplied by stage
  (R16/QF/3rd ×2, SF ×3, Final ×4). Knockouts are judged on the
  **90'+extra-time** score; penalty shootouts are shown but never scored.
  Leaderboard ties break on most exact scores, then most correct outcomes,
  then fewest misses; players still level after all that share a rank.
- **See how everyone's doing:** each leaderboard row links to a player page of
  their revealed picks (another player's pick is visible only once its match
  has kicked off).
- **A proper finale:** once the final is decided, the app wraps the season — a
  champions banner with a player podium for the league's top 3, a "Hall of
  fame" awards card (most exact scores, best single call, most predictions
  scored), and the leaderboard settles into the final standings.
- **Results synced** every 2 minutes during the tournament — group results and
  official standings from football-data.org, **knockout** results from ESPN
  (whose feed reports the clean 90'+extra-time score and the shootout separately,
  which football-data's free tier mangles for penalty-decided matches). The sync
  was retired after the final; it's in the git history. An **admin** page can
  enter or correct any result manually.

## Quick start

```bash
npm install
cp .env.example .env   # then fill in the five values (see "Setup" below)
npm run dev            # http://localhost:5173
```

The app won't do much until you've created a Supabase project and seeded the
schedule, so if this is a first run, follow the full **Setup** below.

Validate changes with `npm run typecheck`, `npm run lint`, and `npm test`.

## Setup

You need accounts on three services, all free for this project's needs:
[**Supabase**](https://supabase.com) (database + auth), the
[**Google Cloud Console**](https://console.cloud.google.com) (Google sign-in),
and [**football-data.org**](https://www.football-data.org) (the official
schedule). [**Cloudflare**](https://cloudflare.com) is a fourth, but only for
deploying; you can run everything locally without it.

By the end you'll have filled in all five variables in `.env`:

| Variable | From | Exposed to browser? |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase → Project Settings → Data API | ✅ public |
| `VITE_SUPABASE_ANON_KEY` | Supabase → Project Settings → API Keys | ✅ public (safe) |
| `SUPABASE_URL` | same value as `VITE_SUPABASE_URL` | ❌ server only |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys | ❌ **secret** |
| `FOOTBALL_DATA_TOKEN` | football-data.org account page | ❌ server only |

> The `VITE_`-prefixed vars are bundled into the client and are meant to be
> public. The unprefixed ones (especially the **service role key**) bypass all
> security rules: never prefix them with `VITE_`, never commit real values, and
> only ever use them in the seed scripts.

### 1. Supabase: database, auth, and three keys

1. Create a free project at [supabase.com](https://supabase.com/dashboard)
   (pick a region near you; save the database password somewhere, since Supabase
   asks for it at creation, though this app never needs it).
2. **Run the schema.** Open **SQL Editor** in the dashboard and run each file in
   [`supabase/migrations/`](supabase/migrations/) **in filename order**
   (`0001…`, `0002…`, …). Paste-and-run each one, or if you have the
   [Supabase CLI](https://supabase.com/docs/guides/cli) linked to the project,
   `supabase db push`. This creates the tables, RLS anti-cheat policies, and the
   live-scoring views.
3. **Get your keys.** Go to **Project Settings**:
   - **Data API** → copy the **Project URL** → this is both `VITE_SUPABASE_URL`
     and `SUPABASE_URL` (same value).
   - **API Keys** → copy the **`anon` / `public`** key → `VITE_SUPABASE_ANON_KEY`.
   - **API Keys** → reveal and copy the **`service_role`** key →
     `SUPABASE_SERVICE_ROLE_KEY`. **Treat this like a password.**

### 2. Google sign-in: OAuth client

Sign-in is Google-only, so you need a Google OAuth client and have to tell
Supabase about it.

1. In the [Google Cloud Console](https://console.cloud.google.com), create (or
   pick) a project, then go to **APIs & Services → OAuth consent screen** and
   configure it (External user type is fine; add yourself as a test user).
2. **APIs & Services → Credentials → Create credentials → OAuth client ID →
   Web application.**
3. Under **Authorized redirect URIs**, add the callback URL from your Supabase
   dashboard: **Authentication → Sign In / Providers → Google** shows it, and it
   looks like `https://YOUR-PROJECT.supabase.co/auth/v1/callback`.
4. Copy the generated **Client ID** and **Client secret**, then back in Supabase
   under **Authentication → Sign In / Providers → Google**, enable the provider
   and paste both in. Save.

> These Google values live in the Supabase dashboard, **not** in `.env`; the
> app never sees them directly.

### 3. football-data.org: schedule API token

1. Register for a free account at
   [football-data.org/client/register](https://www.football-data.org/client/register).
2. Your **API token** is shown on your account page; copy it into
   `FOOTBALL_DATA_TOKEN`.

The free tier covers the World Cup competition and is enough here.

### 4. Seed the schedule

With `.env` filled in, load all 104 fixtures into the `matches` table:

```bash
npm run seed                  # from the committed static schedule (offline)
SEED_SOURCE=api npm run seed  # or fetch the official schedule live (recommended)
```

The committed `scripts/data/matches-2026.json` is an illustrative seed; the
API seed loads the official team names and kickoff times instead.

You can now run `npm run dev` and sign in with Google.

### 5. Make yourself admin

After signing in once, find your user id in Supabase
(**Authentication → Users**) and run this in the SQL Editor:

```sql
update public.profiles set is_admin = true where id = '<your-auth-user-id>';
```

Then open `/admin` to enter or correct results. It isn't in the menu.

### 6. Deploy to Cloudflare Workers (optional)

Local dev needs no Cloudflare account; this step is only for hosting. The
frontend is a static Vite SPA that reads Supabase directly, and
[`wrangler.jsonc`](wrangler.jsonc) serves `dist/` as static assets.

1. Add four repository secrets in GitHub (**Settings → Secrets and variables →
   Actions**): `CLOUDFLARE_API_TOKEN` (with **Workers Scripts: Edit**),
   `CLOUDFLARE_ACCOUNT_ID`, and the public `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`.
2. Push to `main`. The
   [`deploy-cloudflare.yml`](.github/workflows/deploy-cloudflare.yml) Action
   builds `dist/` and runs `wrangler deploy`. `npx wrangler deploy` works locally
   too.
3. The Worker ([`worker/index.ts`](worker/index.ts)) also runs an **hourly
   keep-alive**: one tiny read of `matches`, so Supabase's free tier never pauses
   the project. The Action stores the Supabase URL and anon key as Worker
   secrets for it; no server-only key is needed.
4. Client-side routes resolve via `assets.not_found_handling:
   "single-page-application"` in `wrangler.jsonc`. Don't add a `_redirects` file:
   Cloudflare's asset validator rejects a `/* /index.html 200` self-loop.
5. Point a custom subdomain at the Worker (**Settings → Domains & Routes → Add →
   Custom domain**, e.g. `wc26.alisalem.ca`, a subdomain, never the bare apex).
6. **Make Google sign-in work on the domain.** The app requests
   `redirectTo: ${window.location.origin}` plus a path like `/me`, but Supabase only honors that if the
   URL matches its allowlist; otherwise it falls back to the **Site URL**. In
   **Supabase → Authentication → URL Configuration**, set the **Site URL** to
   your domain and add `https://wc26.alisalem.ca/**` to **Redirect URLs** (the
   `/**` wildcard is required). Then add `https://wc26.alisalem.ca` to
   **Authorized JavaScript origins** on the Google OAuth client.

## Project structure

```
src/
  components/       MatchCard, Layout, shared atoms, ui/ (shadcn)
  hooks/            useAuth, TanStack Query data hooks
  lib/              supabase client, scoring, formatting, types (+ unit tests)
  pages/            Login, Welcome, Matches, Leaderboard, Tournament, MyPredictions, PlayerPage, Admin
worker/             index.ts (Cloudflare Worker: serves dist/, hourly Supabase keep-alive)
scripts/            generate-schedule.ts, seed scripts, fd-shared.ts, teams.ts, data/
supabase/migrations/  schema + RLS + scoring views
```

> How it works underneath (scoring, anti-cheat, sign-in) is in
> [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), and the design system is in
> [`docs/DESIGN.md`](docs/DESIGN.md).

## Data & credits

Match fixtures, kickoff times, group results, and official standings come from
[football-data.org](https://www.football-data.org), fetched via their free-tier
API (a `FOOTBALL_DATA_TOKEN` is required; register for one
[here](https://www.football-data.org/client/register)). **Knockout-stage
results** come from [ESPN](https://www.espn.com)'s public scoreboard feed
instead, because football-data's free tier reports a corrupted score for
penalty/extra-time matches (the shootout baked into — and inconsistent with —
the full-time score). A scheduled sync polled these every 2 minutes during the
tournament to keep results current.

This is an unofficial, non-commercial project and is not affiliated with or
endorsed by FIFA, football-data.org, or ESPN.

## Original design

The app ran through the tournament in its first design, with outlined cards,
offset shadows, and Space Grotesk type. It was redesigned on October 23, 2026,
in the flat, turf-green style shown at the top of this page.

![The original design, showing the match list on June 18, 2026](docs/screenshot-original.png)
