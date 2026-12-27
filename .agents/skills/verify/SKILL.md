---
name: verify
description: Check that a change to WC26 Pick'ems really works by using it the way a person would, and fix what it broke. Run it without asking after a change to how anything here behaves, before telling Ali it works, and before a commit when that hasn't been done. Also run it when Ali asks to verify, test, or try something. Not for a change that can't affect behaviour, like docs or a comment, or for whether an animation feels right.
argument-hint: "[what to check, like a change, a feature, or everything]"
---

# Verify WC26 Pick'ems

Show that the change works by using the real thing the way a person would. Passing tests and a clean build are part of that, and never enough alone. How you check is up to you, and what earlier sessions learned about this project is below.

- **Match the effort to the change.** This runs before every commit that changes how something behaves, so stop at once when nothing could have broken or it's already verified. Check a risky change or a release from start to finish, along with the ways it could go wrong.
- **Keep it safe.** Use a local copy, a staging address, or test data. Never send, buy, publish, deploy, or change live data to test something, and never enter Ali's passwords. Follow Ali's rule on costs before a check that calls a paid service many times.
- **Fix what this change broke.** Tell Ali about anything that was broken before, and leave it alone. When Ali asked for the check by name, show what failed before fixing it.
- **Leave looks and words to their reviews.** Verify first, then run `review-design` or `review-writing` when Ali's guides call for it. If the session doesn't have them, tell Ali they're still to do.
- **Be straight about the result.** Say something works only when you saw it work, and say what you couldn't check.

## Keep this skill current

**Last checked:** 2026-12-27.

Update what's below in the same change that makes it wrong. When the date is over a month old, compare it with the project before relying on it. Save what the next session would otherwise have to work out again, only after seeing it work, and keep private details, passwords, and keys out.

## What we know about checking this project

**There's one database, and it's live.** The local app reads it too. Looking is safe, but saving a pick, choosing a handle, entering a result on `/admin`, or running a seed script changes the real site, so don't do those to test something.

### Checks

1. **Code:** `npm run typecheck`, `npm run lint`, and `npm test` don't depend on each other, so run them together. The deploy doesn't run the lint or the tests, so nothing else catches a failure.
2. **Access rules:** `.agents/skills/verify/check-access.sh` tries what a logged-out visitor can and can't read. Every line should start with `ok`. Run it after any change to the database or to `src/hooks/queries.ts`.
3. **Pages:** start the app with `npm run dev`, or the `dev` entry in `.claude/launch.json`, and open these logged out, with the browser's error console empty:
   - `/`: Spain fills the champions banner, the podium shows three players with points, the Hall of fame has three awards, and match cards follow.
   - `/`, scrolled so By day and All matches are near the top: switching between them, the stage filters, and the days keeps the page where it is, on the first switch after a load too.
   - `/leaderboard`: the title is "Final standings", and clicking a row opens that player's page.
   - A player's page: the rank and totals match their leaderboard row, and the All, Outcome, Exact, and Miss filters change the list.
   - `/tournament`: Groups and Bracket both open, and the bracket ends with Spain 1–0 Argentina.
   - `/me` and `/admin`: both send a logged-out visitor to sign in.
   - `/?error=server_error&error_description=Sign-ups+are+closed`: a "Sign-ups are closed" message appears and the address goes back to `/`. This stands in for a stranger trying Google sign-in.
4. **After a deploy:** open the same pages on https://wc26.alisalem.ca. A made-up address there also answers 200, because every unknown path gets the app, so a 200 alone proves nothing.

For a change to the look, check a phone width and dark mode too.

### False alarms

- **The flag tests fail, or the page is blank with "Can't resolve" errors.** The installed packages are older than `package-lock.json`. Run `npm ci` and try again before looking for a bug.
- **An empty podium or half-faded cards in a browser an agent drives.** The built-in browser can hold animations at their first frame. Run `document.getAnimations().forEach(a => { try { a.finish() } catch {} })` in the page, then take the screenshot again.
- **Leaderboard rows aren't ordinary links,** so look for `[role=link]`, not `a[href]`.
- **The build warns about a chunk over 500 kB.** That's expected.

### Only Ali can check

- Signing in with Google, and the signed-in pages behind it: `/me`, `/welcome`, and `/admin`.
