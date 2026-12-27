# WC26 Pick'ems design

A football game first: flat, turf green on warm paper. This file holds the look and the motion rules, and it's the direction to build on.

## Look

**Design direction: Signage**, the transit-sign variant of Ali's *Playful tech*
direction, in the **Pitch** palette: turf green on warm paper.
Don't re-ask which direction applies; build on this one. It replaced the earlier
"polished neo-brutalist" look (outlines + offset shadows + Space Grotesk), which
is still in `docs/screenshot-original.png`.

Theme tokens live in `src/index.css` (`:root` light, `@media (prefers-color-scheme: dark)`
dark — no manual toggle). The rules of the look:
- **Flat panels, no outlines, no shadows.** White cards (`rounded-xl`) sit on the
  warm paper ground (`--background`) and separate by tone alone; dark mode is a
  near-black ground with green-graphite panels. `--border` is only a hairline for
  row dividers and the header edge. Don't bring back `border-ink` card outlines or
  offset shadows.
- **One bold colour, `--signal` (turf green), used sparingly**: the logo's pitch
  mark, the champion hero, the Exact badge, the leader's rank bullet and podium
  bar, the Final stage tag, "Today", and the Final's bracket ring. Its pale tint `--win` (a `color-mix` of
  the signal into the card) marks the quieter "correct" states: the Outcome badge,
  W form pills, the viewer's own leaderboard row, and a qualifying third. Red
  (`--destructive`) is live/loss/error only. Keep green from meaning two things.
- **Neutrals carry the paper's warmth** (no cold grey). `--muted-foreground` is
  secondary body text; `--quiet` is the second line of a two-tone heading and the
  loser's name (large or bold text only); `--track` is a control's well on the
  ground (tabs, segmented control); `--sunk` is an inset block inside a white panel
  (podium plinths).
- **Ink is the action colour.** `primary` is near-black (inverted to near-white in
  dark mode): primary buttons, the active tab/nav pill, day arrows, the reminder
  panel. Buttons, tabs, badges, and the segmented control are pills
  (`rounded-full`).
- **Type is Inter** with its optical-size axis (`@fontsource-variable/inter/opsz.css`,
  `--font-sans`, `font-optical-sizing: auto`), so large text gets Inter's tighter
  Display cut on its own. Keep manual tracking gentle (Ali found Inter Tight plus
  heavy negative tracking too tight): `--tracking-tight` is -0.011em, `h1`–`h3`
  are -0.017em, scores and the hero word use `tracking-display` (-0.025em), and
  body text keeps Inter's own spacing. Every changing number is `tabular-nums`,
  body text is antialiased (`@layer base`), and copy is sentence case everywhere,
  with no all-caps labels.
- **Focus rings are neutral** (`--ring` is the ink colour, 2px), never green.
- **The logo is a pitch mark beside the two-tone wordmark** (`PitchMark` and
  `Wordmark` in `Layout.tsx`): a turf-green rounded rectangle with the halfway
  line, centre circle, and penalty boxes in `--signal-foreground`, picked by Ali
  on 2026-10-23. The favicon (`favicon.svg`, `favicon.ico`) and the app icons in
  `public/` redraw it as a square tile, with the light theme's signal colours
  baked in as hex (`#2eb45c` ground, `#0c1a0f` lines). The maskable and Apple
  icons run full bleed, since the OS rounds them. Redraw all of them if the mark
  changes.

**Pressed states are a uniform convention: every interactive element settles on a
subtle background tint while held (`:active`) — no scale or translate — and the
tint matches the element.** Three tiers:
- **Filled buttons** deepen their own fill: `default` → `active:bg-primary/75`,
  `signal` → `active:bg-signal/75`, `destructive` → `active:bg-destructive/80`.
- **Accent buttons** (`outline`/`secondary`/`ghost`, whose hover is `--accent`)
  deepen to `--accent-pressed` (the `bg-accent-pressed` utility — one step past
  `--accent`, darker in light / lighter in dark so press reads distinct from hover).
- **Neutral chrome** (tabs, segmented control, nav items, text links) presses to
  the adaptive `active:bg-foreground/10` — a hueless ink tint.

The **`Switch`** is the one outlier: it darkens via `active:brightness-95` so the
press doesn't paint over its on/off state colour. Tinted text links pad the
highlight with `rounded-sm -mx-1 px-1` so it doesn't hug the glyphs; the
podium's player links put that same tint on the name (`group-active:`), since
phones get no hover and the tap would otherwise show nothing. All are CSS
`transition`s, so the global `prefers-reduced-motion` backstop neutralizes their
timing automatically (no per-element gating needed).

Shared, restyle-once UI atoms live in `src/components/` (not `ui/`). Prefer these
over re-inlining the pattern so a design change lands everywhere:
- `SignHeading`: the **two-tone heading** (ink line over a `--quiet` line, same
  size and weight). Page titles, card titles, the day strip, the hero.
- `Bullet`: the **line bullet**, a number or letter in a flat colour disc, like a
  subway route sign. Ranks, group positions, W/D/L, numbered lists.
- `Flag`: a team's flag as a **round SVG badge** (from `flag-icons`, bundled per
  team via the brace glob in `src/lib/flags.ts`; `flags.test.ts` fails if a team's
  file is missing). Never use flag emoji: Windows renders them as two letters.
- `TeamDisplay`, `StageBadge`, `DayHeader`, `SegmentedControl`, `EmptyState`,
  `ListSkeleton`, `AuthShell`, and `PlayerSummary` (`RankSummary`, `PickRow`,
  `SettledList`, shared by `/me` and the player pages; the filter list is in
  `src/lib/filters.ts`).

`StageBadge` renders a match's stage as **one flat `secondary` tag for every
round** (with the `×N` multiplier appended for knockout stages); the **Final
alone** is set apart, in the flat `signal` badge. If you reintroduce a per-stage
colour distinction, keep the Final the only special one.

**Layout:** the shell is `max-w-6xl`. Navigation **floats**: a frosted pill
top bar (inset from the edges, lined up with the content width) holds the
logo, the nav on desktop (`md`+), and sign-in; on phones the tabs sit in a
matching frosted pill floating above the home indicator, and the sticky day
strip is a third floating pill that parks under the top bar. No shadows and no
borders: the pills use `--bar`, a frosted fill halfway between the sand ground and the
white cards (lighter than both in dark mode), so they read as a soft step on the
ground and over a card alike. Keep it translucent (~72%) with the backdrop blur:
the frosted glass is the point, and a near-opaque fill hides it.
Pages use the width: match cards in two columns from `lg`, Podium and Hall of fame
side by side, the Leaderboard beside the Hall of fame, `/me` and player pages with
a sticky summary column, group tables in a 2–3 column grid, and the bracket showing
**every round as full cards** once five columns fit (`WIDE_MIN` in `Bracket.tsx`;
narrower screens keep the focus-a-round selector). Wrap page grids in
`grid-cols-1` so a wide child (a nowrap segmented control) can't push the page
past the viewport. A "Made by Fluffy Pixel" sign-off (linking to fluffypixel.ca)
closes every page; keep it.

## Motion

The rules here are enough to add or change an animation. If the session also has
the `web-animation-design` skill, load it first, and follow this file where they
disagree. Don't reach for ad-hoc durations or easings.

Two layers, both honoring `prefers-reduced-motion`:
- **CSS / `tw-animate-css`** (`animate-in fade-in-0 slide-in-from-bottom-*`,
  `zoom-in-95`, etc.) for entrances, exits, and the dialog transitions —
  the default for one-shot reveals.
- **`motion`** (Framer Motion's successor, imported from `motion/react`) for
  JS-driven *shared-layout* animation — the sliding `layoutId` pill in
  `SegmentedControl` and the tab strip, and the leaderboard. These
  bypass the CSS reduced-motion backstop, so each such component must gate its
  own motion with `useReducedMotion()`. A Motion tween needs an explicit
  `ease` (e.g. the ease-out-quint curve as `[0.23, 1, 0.32, 1]`): give it only a
  `duration` and Motion falls back to ease-in-out. A shared-layout pill sets its
  radius inline (`style={{ borderRadius: 9999 }}`), not with `rounded-full`:
  Motion only corrects a radius it can read from `style`, so a class radius
  squashes when the pill stretches between tabs of different widths.

Tokens (do not hardcode timings — use these):
- **Durations** live in `:root` as plain custom properties (so they're never
  tree-shaken): `--duration-fast` 130ms (micro: chip press, quick fades),
  `--duration-base` 240ms (entrances, collapse), `--duration-slow` 280ms
  (modals/drawers), `--duration-exit` 160ms. Keep UI motion under ~300ms and
  make exits ~20% faster than entrances (the dialog closes on `--duration-exit`).
  **Transitions** use `duration-[var(--duration-*)]`; **`animate-in`/`animate-out`
  entrances use `animation-duration-[var(--duration-*)]`**. Never put
  `duration-*` on an entrance: it also sets `transition-duration`, and with no
  `transition-property` declared the browser then animates *every* property
  for that long (it made the champion word visibly resize on every visit).
- **Easings** live in `@theme` (so Tailwind generates `ease-*` utilities from the
  `--ease-*` namespace): `ease-out-cubic` (general), `ease-out-quint` (livelier
  card entrance), `ease-out-quart` (an expand/collapse you just tapped, like a
  card's Picks panel: it moves at once), `ease-in-out-quart` (on-screen morph,
  and the dismissable notes' collapse). Hover and color transitions stay on
  plain `ease`.

**One entrance per container.** A panel that animates in brings its contents
with it; don't also cascade its children (the champion banner, Hall of fame,
and the bracket enter as one piece). A long list does the opposite: its panel
stays still and the rows cascade (the settled picks on `/me` and the player
pages, the match list). `ResultBadge` and tab panels have no entrance of their
own for the same reason.

**Only a first load cascades** (`src/lib/entrance.ts`). Switching what a list
shows is repeated, so after the first load: a switch made with a pointer
(another day, the By day / All matches view, a stage filter, the Tournament
tabs) fades the new content in over `--duration-fast` with no movement, and a
switch made with the arrow keys shows it at once, since keyboard actions don't
animate. `Tabs` reports which it was through its `onValueChange(value,
{ keyboard })`, and its pill snaps on arrow keys too. `MatchCard` reads its
`entrance` once, at mount, so a card that stays on screen through a switch
never replays it. Bracket cards fade only when a picked round expands them.

**Motion waits for its content.** A card that loads data renders once that
data is in, so its entrance plays with the real content (the podium and the
Hall of fame both wait for their queries). Content that would arrive after
the page below it is on screen must not push it down: the Matches page starts
the finale row's queries (leaderboard and every scored pick) alongside the
matches query, and keeps its skeleton until all of them are in, so the hero,
the finale row, and the list build in one go. Where content still arrives
after a panel opens, the panel's height follows it: a card's Picks panel
opens on "Loading picks…", then grows to the list with a Motion height
animation scaled to the distance (150 to 270ms, `ease-out-quart`) instead of
jumping.

Bespoke keyframes (all in `src/index.css`, each scoped to a single element class):
`countdown-pulse` (clock icon in the final minutes before kickoff), `rank-pop`
(the rank bullet's reveal on `/me` and the player pages, a scale-in with
overshoot), `podium-fill` (`.podium-bar`, the finale podium bars rising from the
floor as a `clip-path` reveal that keeps their rounded tops true), and `match-highlight` (the one-shot green flash on the card the "Predict
next" panel jumps to). Signage is flat, so there are no gradient sheens or
flowing-gradient CTAs; don't add them back.
Infinite/constant motion is used sparingly and only on one element at a time by
design. List entrances stagger via the `.stagger-in` utility: the caller sets the
row index inline as `--i`, and the cascade is capped (≤6 steps × 45ms) so long
lists don't lag. `backwards` fill-mode holds the start frame during the delay to
avoid a visible-then-snap flicker.

## Layout gotchas

- **The floating top bar's footprint is `--header-h` in `src/index.css`** (the `pt-3` gap plus the `h-14` pill in `Layout.tsx`), and sticky content parks at `--sticky-top` below it. If you change the header's height or gap, update `--header-h` to match. The Matches scroll helpers (`goToDay`, `visibleBand`) measure the bars from the DOM (`data-app-header`, `data-day-strip`, `data-tab-bar`), so keep those attributes.
- **Switching a tab, a stage filter, or a day on Matches never scrolls the page.** `holdScroll` in `Matches.tsx` reserves the list's height before the switch, because the page is briefly without a list while they swap and the browser would scroll it up.
- A `SegmentedControl` `layoutId` must be unique per mounted instance or the shared-layout pills will jump between controls.

## Copy

- Sentence case everywhere, and no em dashes in anything a player reads. Use a period, a comma, or a colon.
