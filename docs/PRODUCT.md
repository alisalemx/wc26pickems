# WC26 Pick'ems

## Who it's for

It was built for Ali's friends, who competed to predict every match of the 2026 World Cup. Now it's for people looking at Ali's portfolio, who browse the finished league without signing in.

## In scope

- Four public pages: Matches, Tournament (group tables and bracket), Leaderboard, and a page for each player's picks.
- Signed-in extras: a player's own page (`/me`), and an Admin page for correcting a result.
- Keeping the site online and accurate. The tournament is over, so no new game features are planned.

## Principles

- **Fair by design.** The database locks picks at kickoff and works out the points, so nobody can cheat from the browser.
- **Always right.** Points are worked out each time they're read, so a corrected result shows on the leaderboard straight away.
- **Visitors see the league, never who played.** Every handle is a made-up footballer pun.
