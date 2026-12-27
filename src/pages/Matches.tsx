import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import {
  useAllScoredPredictions,
  useLeaderboard,
  useMatches,
  useMyPredictions,
  useUpsertPrediction,
} from "@/hooks/queries"
import { ChampionBanner, LeaguePodium } from "@/components/ChampionBanner"
import { LeagueAwards } from "@/components/LeagueAwards"
import { MatchCard } from "@/components/MatchCard"
import { PenaltyNote } from "@/components/PenaltyNote"
import { StageMultiplierNote } from "@/components/StageMultiplierNote"
import { PredictReminder } from "@/components/PredictReminder"
import { DayHeader } from "@/components/DayHeader"
import { EmptyState } from "@/components/EmptyState"
import { ListSkeleton } from "@/components/ListSkeleton"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { dayHeading, dayKey, isPredictionLocked, shortDate } from "@/lib/format"
import { resolveKnockoutTeams, tournamentChampion } from "@/lib/bracket"
import { STAGE_MULTIPLIER } from "@/lib/scoring"
import { switchEntrance, type Entrance } from "@/lib/entrance"
import type { MatchRow, MatchStage } from "@/lib/types"

const FILTERS: { value: string; label: string; stages: MatchStage[] }[] = [
  { value: "ALL", label: "All", stages: [] },
  { value: "GROUP", label: "Groups", stages: ["GROUP"] },
  { value: "R32", label: "R32", stages: ["R32"] },
  { value: "R16", label: "R16", stages: ["R16"] },
  { value: "QF", label: "QF", stages: ["QF"] },
  { value: "SF", label: "SF", stages: ["SF"] },
  { value: "FINAL", label: "Final", stages: ["THIRD", "FINAL"] },
]

/** Each match stage → the FILTERS tab that surfaces it. THIRD and FINAL both live
 *  under the "Final" tab. */
const STAGE_TO_FILTER: Record<MatchStage, string> = {
  GROUP: "GROUP",
  R32: "R32",
  R16: "R16",
  QF: "QF",
  SF: "SF",
  THIRD: "FINAL",
  FINAL: "FINAL",
}

/** The stage the tournament is currently in: the stage of the earliest match
 *  not yet finished — i.e. the one being played or up next. Null before any
 *  fixtures load; "FINAL" once every match is done. */
function currentStage(matches: MatchRow[] | undefined): MatchStage | null {
  if (!matches || matches.length === 0) return null
  let next: MatchRow | null = null
  for (const m of matches) {
    if (m.status === "FINISHED" || m.status === "CANCELLED") continue
    if (!next || m.kickoff < next.kickoff) next = m
  }
  return next?.stage ?? "FINAL"
}

/** Filter tab for the stage the tournament is currently in. Defaults to "ALL"
 *  before any fixtures load and to the last stage ("Final") once every match is
 *  done. */
function currentStageFilter(matches: MatchRow[] | undefined): string {
  const stage = currentStage(matches)
  return stage ? STAGE_TO_FILTER[stage] : "ALL"
}

type View = "day" | "all"

/** The vertical band the floating chrome leaves visible: from the bottom of
 *  the top bar (plus a pinned day strip) to the top of the phone tab bar, or
 *  the viewport bottom where the tab bar is hidden. Measured from the DOM, so
 *  it tracks the bars' real sizes and the safe areas. */
function visibleBand() {
  const header = document.querySelector("[data-app-header]")
  const strip = document.querySelector("[data-day-strip]")
  const tabBar = document.querySelector("[data-tab-bar]")
  const top =
    (header?.getBoundingClientRect().bottom ?? 0) +
    (strip?.getBoundingClientRect().height ?? 0)
  const bar = tabBar?.getBoundingClientRect()
  const bottom = bar && bar.height > 0 ? bar.top : window.innerHeight
  return { top, bottom }
}

/** Centered category label with hairline rules either side — used inside a day
 *  to mark where the not-yet-played matches start. */
function SectionDivider({ label }: { label: string }) {
  return (
    <div className="col-span-full flex items-center gap-3 py-2">
      <div className="h-px flex-1 bg-input" />
      <span className="text-sm font-semibold text-muted-foreground">
        {label}
      </span>
      <div className="h-px flex-1 bg-input" />
    </div>
  )
}

export function Matches() {
  const { session } = useAuth()
  const userId = session?.user.id
  const { data: rawMatches, isLoading } = useMatches()
  // Fill knockout fixtures' TBD slots from their feeders' winners, client-side —
  // the same derivation the Bracket tab uses — so a R16+ card shows its teams
  // the moment the feeding matches finish, rather than waiting for football-data
  // to assign the slot upstream (which lags). Display-only: a stored assignment
  // always wins, so this only fills slots still null in our table.
  const matches = useMemo(
    () => (rawMatches ? resolveKnockoutTeams(rawMatches) : rawMatches),
    [rawMatches]
  )
  // Tournament over: the penalty-shootout reminder is moot once there's
  // nothing left to predict (same predicate as the banner/awards).
  const over = useMemo(
    () => tournamentChampion(matches ?? []) != null,
    [matches]
  )
  // The finale row (podium + Hall of fame) needs the leaderboard and every
  // scored pick. Fetch both with the page, alongside matches, rather than once
  // the matches show the tournament is over: that wait landed the row ~430ms
  // after the list had appeared, shoving it down (618px on a phone). The page
  // keeps its skeleton until all of it is in, then builds in one go. The
  // tournament is over for good, so the row is always shown.
  const finaleLeaderboard = useLeaderboard()
  const finaleScored = useAllScoredPredictions(true)
  const loading =
    isLoading ||
    (over && (finaleLeaderboard.isPending || finaleScored.isPending))
  // From the Round of 16 on (the first points-multiplied round), the reminder
  // above the list switches from the penalty note to a "this round is worth
  // more" note that tracks the stage the tournament has reached. GROUP and R32
  // are ×1, so they keep the penalty note (noteStage stays null).
  const noteStage = useMemo(() => {
    const stage = currentStage(matches)
    return stage && STAGE_MULTIPLIER[stage] > 1 ? stage : null
  }, [matches])
  const { data: predictions } = useMyPredictions(userId)
  const upsert = useUpsertPrediction(userId)
  const [view, setView] = useState<View>("day")
  // The stage filter defaults to whatever stage the tournament is currently in,
  // but a user's explicit pick (`chosenFilter`) wins. Derived rather than stored
  // so the default tracks the live matches query without an effect (same pattern
  // as the Tournament tabs).
  const [chosenFilter, setChosenFilter] = useState<string | null>(null)
  const stageFilter = useMemo(() => currentStageFilter(matches), [matches])
  const filter = chosenFilter ?? stageFilter

  const todayKey = dayKey(new Date().toISOString())

  // Sorted list of calendar days that have matches, plus each day's matches.
  const days = useMemo(() => {
    const byDay = new Map<string, MatchRow[]>()
    for (const m of matches ?? []) {
      const key = dayKey(m.kickoff)
      if (!byDay.has(key)) byDay.set(key, [])
      byDay.get(key)!.push(m)
    }
    return [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [matches])

  // Day-view selection: default to today, else the next upcoming match day.
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const defaultDay =
    days.find(([key]) => key >= todayKey)?.[0] ?? days[days.length - 1]?.[0]
  const dayIndex = days.findIndex(
    ([key]) => key === (selectedDay ?? defaultDay)
  )
  const current = dayIndex >= 0 ? days[dayIndex] : null

  // The day the "jump" button lands on: today when it has fixtures, otherwise
  // the next upcoming match day (the day strip only lists days that have
  // matches, so an off day like today is never a cell of its own). The label
  // reads "Jump to today" only when today truly is that day, otherwise it names
  // the next match's date ("Jump to Jul 9") — so it never promises "today" and
  // lands elsewhere.
  const jumpTarget = days.find(([key]) => key >= todayKey)
  const jumpTargetDay = jumpTarget?.[0]
  const jumpLabel =
    jumpTargetDay === todayKey
      ? "Jump to today"
      : jumpTarget
        ? `Jump to ${shortDate(jumpTarget[1][0].kickoff)}`
        : ""

  // Switching days should bring the day strip up to its pinned spot beneath the
  // floating top bar, rather than retaining the previous scroll position. The
  // strip (the day view's first child) parks at its sticky `top`, read from the
  // DOM so it tracks --sticky-top. Only do this when the strip is already
  // pinned (the user has scrolled past the segmented controls); if they're
  // still at the top with the controls visible, leave the scroll alone.
  const listRef = useRef<HTMLDivElement>(null)
  // A switch to a shorter list shrinks the document, and the browser then
  // clamps the scroll and drags the page down under the pointer. So a switch
  // made while scrolled first reserves enough height on the list to keep the
  // page where it is: a viewport, minus what sits above the list on screen and
  // below it on the page (main's padding and the footer). A list that's already
  // tall enough isn't affected, and with the page at the top nothing is held.
  // Set on the DOM node rather than through state: React removes the old list
  // before it adds the new one, and a layout in between would clamp the scroll
  // before a height from state had landed.
  function holdScroll(listTop?: number) {
    const el = listRef.current
    if (!el) return
    if (window.scrollY <= 0) {
      el.style.minHeight = ""
      return
    }
    const rect = el.getBoundingClientRect()
    const below =
      document.documentElement.scrollHeight - (window.scrollY + rect.bottom)
    // dvh, so the height tracks mobile Safari's toolbar as it collapses.
    el.style.minHeight = `calc(100dvh - ${(listTop ?? rect.top) + below}px)`
  }
  // How the list's cards arrive (src/lib/entrance.ts). Only the page's first
  // load cascades: switching days, views, or stage filters is repeated, so
  // later cards fade in, or appear at once when the arrow keys switched tabs.
  const [listEntrance, setListEntrance] = useState<Entrance>("cascade")
  function goToDay(key: string) {
    setSelectedDay(key)
    setListEntrance("fade")
    const el = listRef.current
    const strip = el?.querySelector("[data-day-strip]")
    if (!el || !strip) return
    const pinnedAt = parseFloat(getComputedStyle(strip).top) || 0
    const rect = el.getBoundingClientRect()
    if (rect.top > pinnedAt) {
      holdScroll()
      return
    }
    holdScroll(pinnedAt)
    window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - pinnedAt) })
  }

  // Jump-and-highlight for the reminder banner's "Predict next" CTA: switch
  // the view to where the target match lives (its day, or its stage tab), then
  // flash a one-shot gold ring on its card. The effect runs after commit, so
  // the target card exists by the time we scroll to it even when the day or
  // filter just changed.
  const [highlightId, setHighlightId] = useState<number | null>(null)
  function goToMatch(m: MatchRow) {
    if (view === "day") setSelectedDay(dayKey(m.kickoff))
    else setChosenFilter(STAGE_TO_FILTER[m.stage])
    setListEntrance("fade")
    setHighlightId(m.id)
  }
  useEffect(() => {
    if (highlightId == null) return
    const el = document.getElementById(`match-${highlightId}`)
    if (el) {
      // Not scrollIntoView: on iOS Safari a programmatic scrollIntoView can
      // shift the visual viewport and leave the fixed bottom nav floating
      // mid-page. window.scrollTo scrolls the layout viewport, which fixed
      // elements track, matching goToDay's approach above. Centre the card in
      // the band the floating chrome leaves visible.
      const { top: bandTop, bottom: bandBottom } = visibleBand()
      const rect = el.getBoundingClientRect()
      const top =
        window.scrollY +
        rect.top -
        bandTop -
        (bandBottom - bandTop - rect.height) / 2
      window.scrollTo({ top: Math.max(0, top) })
    }
    const t = setTimeout(() => setHighlightId(null), 2000)
    return () => clearTimeout(t)
  }, [highlightId])

  // Grouped list for the "all" view, with the stage filter applied.
  const grouped = useMemo(() => {
    const active = FILTERS.find((f) => f.value === filter)!
    if (active.stages.length === 0) return days
    return days
      .map(
        ([key, list]) =>
          [key, list.filter((m) => active.stages.includes(m.stage))] as const
      )
      .filter(([, list]) => list.length > 0)
  }, [days, filter])

  function handleSave(matchId: number, h: number, a: number) {
    const match = matches?.find((m) => m.id === matchId)
    upsert.mutate(
      { matchId, homePred: h, awayPred: a },
      {
        onSuccess: () =>
          toast.success("Prediction saved", {
            description: match
              ? `${match.home_team ?? "Home"} ${h}–${a} ${match.away_team ?? "Away"}`
              : `${h}–${a}`,
          }),
        onError: (err) =>
          toast.error(
            err instanceof Error ? err.message : "Could not save (match locked?)"
          ),
      }
    )
  }

  function renderCard(m: MatchRow, index: number) {
    return (
      <MatchCard
        key={m.id}
        match={m}
        index={index}
        entrance={listEntrance}
        prediction={predictions?.[m.id]}
        ownUserId={userId}
        highlighted={m.id === highlightId}
        saving={upsert.isPending && upsert.variables?.matchId === m.id}
        onSave={(h, a) => handleSave(m.id, h, a)}
      />
    )
  }

  // Within a day, order matches ended → locked (kicked off, no result yet) →
  // upcoming. Ended and locked sit unlabeled under the day header; a single
  // centered "Upcoming" divider marks where the not-yet-played ones begin —
  // shown only when something precedes them, so a fully-upcoming day stays
  // clean (the day header already labels it).
  function renderDayMatches(list: MatchRow[]) {
    const isEnded = (m: MatchRow) =>
      m.status === "FINISHED" && m.home_score != null
    const ended = list.filter(isEnded)
    const locked = list.filter((m) => !isEnded(m) && isPredictionLocked(m))
    const upcoming = list.filter((m) => !isEnded(m) && !isPredictionLocked(m))
    const played = [...ended, ...locked]
    let i = 0
    // Two columns of cards from lg up; the divider spans both.
    return (
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2 lg:gap-4">
        {played.map((m) => renderCard(m, i++))}
        {played.length > 0 && upcoming.length > 0 && (
          <SectionDivider label="Upcoming" />
        )}
        {upcoming.map((m) => renderCard(m, i++))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {!loading && <ChampionBanner matches={matches} />}
      {!loading && over && (
        <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
          <LeaguePodium matches={matches} />
          <LeagueAwards matches={matches} />
        </div>
      )}
      {!loading && (
        <Tabs
          value={view}
          onValueChange={(v, { keyboard }) => {
            holdScroll()
            setView(v as View)
            setListEntrance(switchEntrance(keyboard))
          }}
          className="mt-2"
        >
          <TabsList className="flex w-full md:w-80">
            <TabsTrigger value="day" className="flex-1">
              By day
            </TabsTrigger>
            <TabsTrigger value="all" className="flex-1">
              All matches
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      {loading && <ListSkeleton count={4} itemClassName="h-28 w-full" />}

      {!loading && days.length === 0 && (
        <EmptyState>No matches yet. Seed the schedule to get started.</EmptyState>
      )}

      {/* One wrapper for both views, so holdScroll's height outlives a switch. */}
      {!loading && days.length > 0 && (
        <div ref={listRef}>
          {/* Day-by-day view */}
          {view === "day" && current && (
            <div className="flex flex-col gap-3">
              <DayHeader
                heading={dayHeading(current[1][0].kickoff)}
                isToday={current[0] === todayKey}
                subtitle={`${current[1].length} match${current[1].length === 1 ? "" : "es"}`}
                onPrev={() => goToDay(days[dayIndex - 1][0])}
                onNext={() => goToDay(days[dayIndex + 1][0])}
                prevDisabled={dayIndex <= 0}
                nextDisabled={dayIndex >= days.length - 1}
              />
              {jumpTargetDay && current[0] !== jumpTargetDay && (
                <div className="text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => goToDay(jumpTargetDay)}
                  >
                    {jumpLabel}
                  </Button>
                </div>
              )}
              <PredictReminder
                matches={matches}
                predictions={predictions}
                signedIn={Boolean(userId)}
                onGoToNext={goToMatch}
              />
              {!over &&
                (noteStage ? (
                  <StageMultiplierNote stage={noteStage} />
                ) : (
                  <PenaltyNote />
                ))}
              {renderDayMatches(current[1])}
            </div>
          )}

          {/* All-matches view */}
          {view === "all" && (
            <div className="flex flex-col gap-4">
              <Tabs
                value={filter}
                onValueChange={(v, { keyboard }) => {
                  holdScroll()
                  setChosenFilter(v)
                  setListEntrance(switchEntrance(keyboard))
                }}
              >
                <TabsList className="flex w-full md:w-fit">
                  {FILTERS.map((f) => (
                    <TabsTrigger key={f.value} value={f.value} className="flex-1">
                      {f.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>

              {grouped.length === 0 && (
                <EmptyState>No matches in this stage.</EmptyState>
              )}

              <PredictReminder
                matches={matches}
                predictions={predictions}
                signedIn={Boolean(userId)}
                onGoToNext={goToMatch}
              />

              {!over &&
                (noteStage ? (
                  <StageMultiplierNote stage={noteStage} />
                ) : (
                  <PenaltyNote />
                ))}

              {grouped.map(([day, dayMatches]) => (
                <section
                  key={day}
                  id={day === todayKey ? "today" : undefined}
                  className="flex flex-col gap-1"
                >
                  <DayHeader
                    heading={dayHeading(dayMatches[0].kickoff)}
                    isToday={day === todayKey}
                  />
                  {renderDayMatches(dayMatches)}
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
