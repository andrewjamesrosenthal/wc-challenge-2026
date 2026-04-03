"use client";
/**
 * GuestPicksFlow — two-step interactive picks for unauthenticated users.
 * Step 1: Rank all 12 groups via drag-and-drop.
 * Step 2: March Madness-style bracket — click to advance teams round by round.
 * Picks auto-save to localStorage. Sign-in is only required to save officially.
 */
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor,
  useSensor, useSensors, DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates,
  useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Trophy, ChevronRight, Flame, Check, GripVertical, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEMO_GROUPS, getTeamById, type DemoTeam } from "@/lib/demo-teams";

// ── State ──────────────────────────────────────────────────────────────────────

const STORAGE_KEY = "wcc-2026-picks-v4";

interface GuestState {
  groups: Record<string, string[]>; // groupName → ordered teamIds [1st,2nd,3rd,4th]
  bracket: Record<string, string>;  // "r32-0", "r16-3", "qf-1", "sf-0", "final-0" → teamId
}

const EMPTY: GuestState = { groups: {}, bracket: {} };

// Official 2026 WC Round of 32 matchups (M73–M88 in order)
// "1X"=1st group X, "2X"=2nd group X, "3rd"=best 3rd-place (TBD after group stage)
const R32_SLOTS: [string, string][] = [
  ["2A", "2B"],  // M73
  ["1E", "3rd"], // M74
  ["1F", "2C"],  // M75
  ["1C", "2F"],  // M76
  ["1I", "3rd"], // M77
  ["2E", "2I"],  // M78
  ["1A", "3rd"], // M79
  ["1L", "3rd"], // M80
  ["1D", "3rd"], // M81
  ["1G", "3rd"], // M82
  ["2K", "2L"],  // M83
  ["1H", "2J"],  // M84
  ["1B", "3rd"], // M85
  ["1J", "2H"],  // M86
  ["1K", "3rd"], // M87
  ["2D", "2G"],  // M88
];

const ROUNDS = [
  { key: "r32",   label: "Round of 32",   count: 16 },
  { key: "r16",   label: "Round of 16",   count: 8  },
  { key: "qf",    label: "Quarterfinals", count: 4  },
  { key: "sf",    label: "Semifinals",    count: 2  },
  { key: "final", label: "Final",         count: 1  },
];

const PREV_ROUND: Record<string, string> = {
  r16: "r32", qf: "r16", sf: "qf", final: "sf",
};
const NEXT_ROUND: Record<string, string> = {
  r32: "r16", r16: "qf", qf: "sf", sf: "final",
};

// ── Helpers ────────────────────────────────────────────────────────────────────

function slotToTeam(slot: string, groups: Record<string, string[]>): DemoTeam | null {
  if (slot === "3rd") return null;
  const m = slot.match(/^([12])([A-L])$/);
  if (!m) return null;
  const pos = parseInt(m[1]) - 1;
  const ids = groups[m[2]] ?? [];
  return ids[pos] ? (getTeamById(ids[pos]) ?? null) : null;
}

function getMatchTeams(
  roundKey: string,
  matchIdx: number,
  state: GuestState,
): [DemoTeam | null, DemoTeam | null] {
  if (roundKey === "r32") {
    const [h, a] = R32_SLOTS[matchIdx];
    // "3rd" slots are unknown until group stage resolves — return null
    return [h === "3rd" ? null : slotToTeam(h, state.groups), a === "3rd" ? null : slotToTeam(a, state.groups)];
  }
  const prev = PREV_ROUND[roundKey];
  const homeId = state.bracket[`${prev}-${matchIdx * 2}`];
  const awayId = state.bracket[`${prev}-${matchIdx * 2 + 1}`];
  return [
    homeId ? (getTeamById(homeId) ?? null) : null,
    awayId ? (getTeamById(awayId) ?? null) : null,
  ];
}

// ── LocalStorage state ─────────────────────────────────────────────────────────

function useGuestState() {
  const [state, setState] = useState<GuestState>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setState(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  const save = (next: GuestState) => {
    setState(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  };

  const setGroupOrder = useCallback((groupName: string, ids: string[]) => {
    setState((prev) => {
      const next = { ...prev, groups: { ...prev.groups, [groupName]: ids }, bracket: {} };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const setBracketPick = useCallback((roundKey: string, matchIdx: number, teamId: string) => {
    setState((prev) => {
      const key = `${roundKey}-${matchIdx}`;
      const bracket = { ...prev.bracket, [key]: teamId };
      // Clear all downstream picks from this match
      const clearDown = (rk: string, mi: number) => {
        const nr = NEXT_ROUND[rk];
        if (!nr) return;
        const ni = Math.floor(mi / 2);
        const nk = `${nr}-${ni}`;
        if (bracket[nk]) { delete bracket[nk]; clearDown(nr, ni); }
      };
      clearDown(roundKey, matchIdx);
      const next = { ...prev, bracket };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const reset = useCallback(() => save(EMPTY), []);

  return { state, loaded, setGroupOrder, setBracketPick, reset };
}

// ── Group Stage ────────────────────────────────────────────────────────────────

function SortableTeamRow({ team, position }: { team: DemoTeam; position: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: team.id });

  const posColors = [
    "bg-yellow-400 text-yellow-900",
    "bg-slate-300 text-slate-800",
    "bg-amber-500 text-white",
    "bg-slate-700 text-slate-400",
  ];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 px-2.5 py-2 rounded-lg border select-none transition-all",
        isDragging ? "shadow-xl border-emerald-400 bg-slate-700 z-50 opacity-95" :
        position <= 2 ? "border-emerald-700/30 bg-emerald-950/30" :
        "border-slate-700/30 bg-slate-800/40",
      )}
    >
      <button
        {...attributes} {...listeners}
        className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <div className={cn(
        "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0",
        posColors[position - 1],
      )}>
        {position}
      </div>
      <span className="text-lg leading-none">{team.flagEmoji}</span>
      <span className={cn(
        "flex-1 text-xs font-bold truncate",
        position <= 2 ? "text-white" : "text-slate-500",
      )}>
        {team.shortName}
      </span>
      {position === 1 && <span className="text-[9px] font-black text-yellow-400 tracking-wide">1ST</span>}
      {position === 2 && <span className="text-[9px] font-black text-emerald-400 tracking-wide">ADV</span>}
      {position === 3 && <span className="text-[9px] font-black text-amber-400 tracking-wide">3RD</span>}
    </div>
  );
}

function GroupCard({ group, orderedIds, onReorder }: {
  group: typeof DEMO_GROUPS[0];
  orderedIds: string[];
  onReorder: (name: string, ids: string[]) => void;
}) {
  const teams = orderedIds.length === 4
    ? orderedIds.map((id) => group.teams.find((t) => t.id === id)).filter(Boolean) as DemoTeam[]
    : [...group.teams];
  const done = orderedIds.length === 4;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oi = teams.findIndex((t) => t.id === active.id);
    const ni = teams.findIndex((t) => t.id === over.id);
    onReorder(group.name, arrayMove(teams, oi, ni).map((t) => t.id));
  }

  return (
    <div className={cn(
      "rounded-xl border overflow-hidden transition-all",
      done ? "border-emerald-600/50" : "border-slate-700/40",
    )}>
      <div className={cn(
        "flex items-center justify-between px-3 py-2",
        done ? "bg-emerald-900/50" : "bg-slate-800",
      )}>
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black",
            done ? "bg-emerald-400 text-emerald-900" : "bg-slate-600 text-white",
          )}>
            {group.name}
          </div>
          <span className="text-white text-sm font-bold">Group {group.name}</span>
        </div>
        {done && <Check className="w-4 h-4 text-emerald-400" />}
      </div>
      <div className="p-2 bg-slate-900/80 space-y-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={teams.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            {teams.map((t, i) => (
              <SortableTeamRow key={t.id} team={t} position={i + 1} />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}

// ── Bracket ────────────────────────────────────────────────────────────────────

function BracketMatchCard({
  roundKey, matchIdx, state, onPick, cellHeight,
}: {
  roundKey: string;
  matchIdx: number;
  state: GuestState;
  onPick: (round: string, idx: number, teamId: string) => void;
  cellHeight: number;
}) {
  const slots = roundKey === "r32" ? R32_SLOTS[matchIdx] : null;
  const hasThirdSlot = slots ? slots.includes("3rd") : false;
  const [home, away] = getMatchTeams(roundKey, matchIdx, state);
  const pickedId = state.bracket[`${roundKey}-${matchIdx}`];

  // For R32 matches with a 3rd-place slot, determine which side is "3rd"
  const homeIs3rd = slots?.[0] === "3rd";
  const awayIs3rd = slots?.[1] === "3rd";

  const teams: Array<{ team: DemoTeam | null; is3rd: boolean }> = [
    { team: home, is3rd: homeIs3rd },
    { team: away, is3rd: awayIs3rd },
  ];

  return (
    <div
      className="flex items-center justify-center"
      style={{ height: cellHeight }}
    >
      <div className={cn(
        "w-44 rounded-lg border overflow-hidden transition-all",
        pickedId ? "border-emerald-600/50 shadow-lg shadow-emerald-900/20" : "border-slate-700/40",
        !home && !away && !hasThirdSlot ? "opacity-30" : "",
      )}>
        {teams.map(({ team, is3rd }, i) => {
          const isPicked = !!team && pickedId === team.id;
          const otherPicked = !!pickedId && !isPicked && !is3rd;
          return (
            <button
              key={i}
              disabled={is3rd || !team}
              onClick={() => team && !is3rd && onPick(roundKey, matchIdx, team.id)}
              className={cn(
                "w-full flex items-center gap-2 px-2.5 py-2.5 text-left transition-all",
                i === 0 ? "border-b border-slate-700/30" : "",
                isPicked
                  ? "bg-emerald-900/60"
                  : is3rd
                    ? "bg-slate-900/40 cursor-default"
                    : otherPicked
                      ? "bg-slate-900/60 opacity-30"
                      : team
                        ? "bg-slate-800/70 hover:bg-slate-700/70 cursor-pointer"
                        : "bg-slate-800/30 cursor-default",
              )}
            >
              <span className="text-base leading-none flex-shrink-0">
                {is3rd ? "❓" : (team?.flagEmoji ?? "🏳️")}
              </span>
              <span className={cn(
                "flex-1 text-[11px] font-bold truncate",
                isPicked ? "text-emerald-300" :
                is3rd ? "text-slate-600 italic" :
                team ? "text-slate-200" : "text-slate-600 italic",
              )}>
                {is3rd ? "Best 3rd" : (team?.shortName ?? "TBD")}
              </span>
              {isPicked && <Check className="w-3 h-3 text-emerald-400 flex-shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Save CTA ───────────────────────────────────────────────────────────────────

function SaveCTA({ groupsDone, champion }: { groupsDone: number; champion: string | null }) {
  const total = DEMO_GROUPS.length;
  const pct = Math.round((groupsDone / total) * 100);
  const ready = groupsDone === total && !!champion;
  const championTeam = champion ? getTeamById(champion) : null;

  return (
    <div className={cn(
      "rounded-2xl border p-6 text-center transition-all duration-500",
      ready
        ? "border-emerald-500/60 bg-gradient-to-b from-emerald-950/80 to-slate-900 shadow-2xl shadow-emerald-900/40"
        : "border-slate-700/40 bg-slate-900/40",
    )}>
      {ready ? (
        <>
          <div className="text-5xl mb-3">{championTeam?.flagEmoji ?? "🏆"}</div>
          <h3 className="text-2xl font-black text-white mb-1">Your picks are done!</h3>
          {championTeam && (
            <p className="text-emerald-400 font-bold mb-4">{championTeam.name} to win it all</p>
          )}
          <p className="text-slate-400 mb-6 text-sm max-w-sm mx-auto">
            Create a free account to lock them in, join pools, and track your score live as the tournament unfolds.
          </p>
          <Link href="/register?intent=save-picks">
            <button className="inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-lg px-10 py-4 rounded-xl transition-all shadow-lg shadow-emerald-900/50 hover:scale-[1.02] active:scale-[0.98]">
              <Trophy className="w-5 h-5" />
              Save My Picks — It&apos;s Free
              <ChevronRight className="w-5 h-5" />
            </button>
          </Link>
          <p className="text-slate-500 text-xs mt-3">No credit card · Takes 30 seconds</p>
        </>
      ) : (
        <>
          <div className="mb-3">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-slate-400">{groupsDone}/{total} groups ranked</span>
              <span className={cn("font-bold", pct === 100 ? "text-emerald-400" : "text-slate-300")}>{pct}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <p className="text-slate-500 text-sm">
            {groupsDone === 0 ? "Drag teams to rank each group, then build your bracket." :
             groupsDone < total ? `${total - groupsDone} more group${total - groupsDone > 1 ? "s" : ""} to rank, then move to the Bracket tab.` :
             !champion ? "Rank your groups done! Now head to the Bracket tab and pick your champion." :
             ""}
          </p>
        </>
      )}
    </div>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────────

export function GuestPicksFlow() {
  const { state, loaded, setGroupOrder, setBracketPick, reset } = useGuestState();
  const [tab, setTab] = useState<"groups" | "bracket">("groups");

  const groupsDone = DEMO_GROUPS.filter((g) => (state.groups[g.name]?.length ?? 0) === 4).length;
  const totalGroupsDone = groupsDone === DEMO_GROUPS.length;
  const champion = state.bracket["final-0"] ?? null;

  // Count bracket picks
  const totalBracketPicks = Object.keys(state.bracket).length;

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-orange-400" />
            Make Your Picks
          </h2>
          <p className="text-slate-400 text-sm mt-1">No sign-in needed · Your picks save automatically</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-800 rounded-full px-3 py-1.5 border border-slate-700/50">
            <Star className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-sm font-bold text-white">{groupsDone}/12</span>
            <span className="text-slate-400 text-sm">groups</span>
          </div>
          {totalBracketPicks > 0 && (
            <div className="flex items-center gap-1.5 bg-slate-800 rounded-full px-3 py-1.5 border border-slate-700/50">
              <Trophy className="w-3.5 h-3.5 text-yellow-400" />
              <span className="text-sm font-bold text-white">{totalBracketPicks}</span>
              <span className="text-slate-400 text-sm">picks</span>
            </div>
          )}
          {(groupsDone > 0 || totalBracketPicks > 0) && (
            <button onClick={reset} className="text-xs text-slate-500 hover:text-slate-300 underline">
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700/50">
        {[
          { key: "groups" as const, label: "① Group Stage", done: totalGroupsDone },
          { key: "bracket" as const, label: "② Bracket", done: !!champion },
        ].map(({ key, label, done }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "px-5 py-3 text-sm font-bold transition-all border-b-2 -mb-px flex items-center gap-2",
              tab === key
                ? "border-emerald-500 text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-300",
            )}
          >
            {label}
            {done && <Check className="w-3.5 h-3.5 text-emerald-400" />}
          </button>
        ))}
      </div>

      {/* ── Groups tab ── */}
      {tab === "groups" && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {DEMO_GROUPS.map((group) => (
              <GroupCard
                key={group.name}
                group={group}
                orderedIds={state.groups[group.name] ?? []}
                onReorder={setGroupOrder}
              />
            ))}
          </div>

          {/* Move to bracket CTA */}
          <div className="text-center pt-2">
            <button
              onClick={() => setTab("bracket")}
              className={cn(
                "inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm transition-all",
                totalGroupsDone
                  ? "bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:scale-[1.02]"
                  : "bg-slate-800 text-slate-400 border border-slate-700/50",
              )}
            >
              {totalGroupsDone ? "Build Your Bracket →" : `Rank all 12 groups to unlock the bracket (${groupsDone}/12)`}
            </button>
          </div>
        </div>
      )}

      {/* ── Bracket tab ── */}
      {tab === "bracket" && (
        <div className="space-y-6">
          {!totalGroupsDone && (
            <div className="rounded-xl border border-amber-700/40 bg-amber-900/20 px-4 py-3 text-sm text-amber-300 flex items-center gap-2">
              <span>⚠️</span>
              <span>Rank all 12 groups first to see your teams in the bracket. Groups done: {groupsDone}/12.</span>
              <button onClick={() => setTab("groups")} className="ml-auto underline font-bold whitespace-nowrap">Go to Groups →</button>
            </div>
          )}

          {/* Bracket — horizontal scroll */}
          <div className="overflow-x-auto -mx-4 px-4 pb-4">
            <div className="flex gap-3 min-w-max items-start">
              {ROUNDS.map(({ key, label, count }, roundIdx) => {
                // Cell height doubles each round so matches align properly
                const BASE_HEIGHT = 88;
                const cellHeight = BASE_HEIGHT * Math.pow(2, roundIdx);

                return (
                  <div key={key} className="flex flex-col flex-shrink-0">
                    {/* Round label */}
                    <div className="text-center mb-3">
                      <span className={cn(
                        "text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full",
                        key === "final"
                          ? "bg-yellow-900/60 text-yellow-300 border border-yellow-700/40"
                          : "text-slate-400",
                      )}>
                        {label}
                      </span>
                    </div>

                    {/* Match cards */}
                    <div>
                      {Array.from({ length: count }, (_, i) => (
                        <BracketMatchCard
                          key={i}
                          roundKey={key}
                          matchIdx={i}
                          state={state}
                          onPick={setBracketPick}
                          cellHeight={cellHeight}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Champion display */}
              {champion && (
                <div className="flex flex-col flex-shrink-0">
                  <div className="text-center mb-3">
                    <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700/40">
                      Champion
                    </span>
                  </div>
                  <div
                    className="flex items-center justify-center"
                    style={{ height: 88 * Math.pow(2, 5) }}
                  >
                    {(() => {
                      const team = getTeamById(champion);
                      return team ? (
                        <div className="flex flex-col items-center gap-3 p-6 rounded-2xl border border-yellow-500/50 bg-yellow-900/30 shadow-2xl shadow-yellow-900/30">
                          <div className="text-6xl">{team.flagEmoji}</div>
                          <Trophy className="w-8 h-8 text-yellow-400" />
                          <div className="font-black text-yellow-300 text-lg">{team.name}</div>
                          <div className="text-yellow-500/80 text-xs">Your Champion</div>
                        </div>
                      ) : null;
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="text-slate-500 text-xs text-center">
            Click a team to pick them as the match winner. Winners advance to the next round.
          </p>
        </div>
      )}

      {/* Save CTA */}
      <SaveCTA groupsDone={groupsDone} champion={champion} />

      <p className="text-center text-slate-500 text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-emerald-400 hover:text-emerald-300 underline">Sign in</Link>
      </p>
    </div>
  );
}
