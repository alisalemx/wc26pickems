# WC26 Pick'ems

**Visibility:** the GitHub repo `alisalemx/wc26pickems` is public, so anyone can read its files, commit messages, and history.

An unofficial prediction game for the 2026 World Soccer Tournament. Players predicted the exact score of all 104 matches and competed on a shared leaderboard. The tournament is over, and the site at [wc26.alisalem.ca](https://wc26.alisalem.ca) is now a read-only portfolio piece.

It's a Vite and React 19 single-page app that reads straight from Supabase (Postgres, Google sign-in, and row-level security), hosted on Cloudflare Workers. **The database is the source of truth for scoring and anti-cheat, not the client.**

## Where things live

| File or folder | What it holds |
|---|---|
| [docs/PRODUCT.md](docs/PRODUCT.md) | Who it's for, what's in scope, and the product principles. Read it before deciding what to build. |
| [docs/DESIGN.md](docs/DESIGN.md) | How it looks and moves, and why. Read it before changing anything people see, animations included. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How scoring, access rules, data, sign-in, routing, and hosting work. Read the section for the part you're changing. |
| [docs/SECURITY.md](docs/SECURITY.md) | What needs protecting and how. Read it before a choice about access, data, keys, or publishing. The risks are kept privately, so ask Ali before a choice that depends on one. |
| [README.md](README.md) | What the project is, for visitors, and how to set up a copy from nothing. |
| `src/` | The app. `@/` points here. shadcn/ui components are in `src/components/ui/`, and Tailwind v4 is set up in `src/index.css`. |
| `worker/`, `scripts/`, `supabase/migrations/` | The Cloudflare Worker, the seed scripts and their data, and the database schema. |
| `.agents/skills/` | The project's own skills. Use `verify` to check that a change works. `.claude/skills` links here for Claude Code. |

## Run it

```bash
npm run dev          # Vite dev server
npm run build        # tsc -b (typecheck) + vite build → dist/
npm run typecheck    # tsc -b only
npm run lint         # eslint .
npm test             # vitest run (unit tests for the pure helpers)
npm run seed         # load 104 fixtures into Supabase matches table (needs SUPABASE_* env)
npm run seed-team-form      # load static pre-tournament form into team_form (needs SUPABASE_* env)
npm run seed-h2h            # load static past meetings into head_to_head (needs SUPABASE_* env)
npm run generate-schedule   # regenerate scripts/data/matches-2026.json
```

The seed scripts write to the live database, because there's only one. Ask Ali before running one.

Env vars live in `.env` (copy from `.env.example`). `VITE_*` are public/client; `SUPABASE_SERVICE_ROLE_KEY` and `FOOTBALL_DATA_TOKEN` are server-only (seed scripts).

**A push to `main` deploys to the live site** through `.github/workflows/deploy-cloudflare.yml`. That Action builds the app but doesn't run the lint or the tests, so run them before pushing.

## Supabase keep-alive

Don't remove or thin out the hourly cron in `wrangler.jsonc` and `worker/index.ts` while Supabase is on the free plan. Supabase pauses a free project that doesn't get "a few user requests to the database each day" over 7 days ([docs](https://supabase.com/docs/guides/platform/free-project-pausing)), and nothing else reads this database regularly. A once-a-day read still drew a pause warning.

The cron does one tiny `matches` read with the public anon key. It needs the `SUPABASE_URL` and `SUPABASE_ANON_KEY` Worker secrets, which the deploy Action sets from the `VITE_*` repo secrets. A failed run shows as an error in the Worker's cron events in the Cloudflare dashboard. This is the only Supabase project on the account. If another appears, ping it from this same trigger.

## Tasks

Tasks and open questions go in [GitHub Issues](https://github.com/alisalemx/wc26pickems/issues), so Ali can follow them from a phone. Don't keep a second list in the repo. Keep private details, passwords, and keys out, and never open one about an unfixed weakness, because anyone can read them. Tell Ali instead.

## Rules

- **Verify before calling it done.** After a change to how something behaves, run the `verify` skill in `.agents/skills/verify/` before telling Ali it works or committing.
- **Keep the skill current.** When a change alters how the project runs, its main parts, or what a check should show, update `verify` in the same change.
- **Commit straight to `main`** when Ali asks for a commit, with no feature branch, because this is a solo project.
- **Ask before each push.** One yes doesn't cover the next change, because every push goes live.
- **Never put a `Claude-Session:` line, or any `https://claude.ai/code/session_…` link, in a commit message.** Those links are private to the session that wrote them.
- **Read [DESIGN.md](docs/DESIGN.md) before designing anything.** When Ali reacts to a design, write it there as a rule.
- **Write a decision in one place,** with its reason in a clause, and link to it from anywhere else.
- **Keep instructions in `AGENTS.md`** and don't add a `CLAUDE.md`, because Claude Code would stop reading this file.

## Gotchas

- **Keep `src/lib/scoring.ts` and the SQL scoring functions in sync** when changing point values or rules — they are duplicated by design (DB authoritative, client for display).
- **Keep the knockout `FEEDERS` bracket map in sync across `src/lib/bracket.ts` and `fill_ready_knockout_slots()` (`0016`)** — same duplication-by-design as scoring (DB fills the slot / lifts the prediction lock; client fills for display). A wrong feeder pairing sends the wrong team into the next round. See "Knockout unlock" in `docs/ARCHITECTURE.md`.
- **`USERNAME_RE` in `src/pages/Welcome.tsx` mirrors the `username_format` SQL check** (in both `username_format` and `set_username`) — keep them identical if you change the allowed username shape.
- **Keep the pre-match status list in sync across `isPredictionLocked` (`src/lib/format.ts`) and the predictions RLS policies (`0018`)** — the DB rejects the write, the client hides the Save button; if they disagree, players see a Save that bounces.
- **Don't number knockout matches by kickoff time.** `matches.id` is FIFA's official match number, and a wrong one sends the wrong winners into the next round. See "Data gotchas" in `docs/ARCHITECTURE.md` before touching match ids or team codes.
- Schema changes go in a Supabase migration under `supabase/migrations/`; remember RLS implications for any new table/column.
- **Revoking a function's EXECUTE needs `from public, anon, authenticated`, not just `from public`.** Supabase's default privileges grant EXECUTE on every new `public` function to `anon` and `authenticated` explicitly, so a bare `revoke ... from public` leaves it callable through `/rest/v1/rpc` (this left `fill_ready_knockout_slots()` open to logged-out visitors until `0018`). The same default grants SELECT on new views to `anon`. Run the Supabase security advisor after any migration that adds a function or view.
- **The Cloudflare deploy Action pins `wranglerVersion: "4"` on purpose.** `cloudflare/wrangler-action@v3` bundles wrangler 3.90.0, which is too old for this `wrangler.jsonc`; `wrangler@^4` is also a devDependency so local `npx wrangler deploy` matches CI. Don't unpin it.
