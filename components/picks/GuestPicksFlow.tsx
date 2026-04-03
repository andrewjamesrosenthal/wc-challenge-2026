"use client";
/**
 * GuestPicksFlow — three-step interactive picks for unauthenticated users.
 * Step 1: Rank all 12 groups (drag-and-drop).
 * Step 2: Rank the 12 third-place teams — top 8 advance to bracket.
 * Step 3: March Madness-style bracket (click to advance).
 *
 * Smart invalidation: changing a group only resets bracket picks that
 * are directly affected by the teams that changed positions.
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
import { Trophy, ChevronRight, Flame, Check, GripVertical, Star, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEMO_GROUPS, getTeamById, type DemoTeam } from "@/lib/demo-teams";

// ─── State ────────────────────────────────────────────────────────────────────

const STORAGE_KEY = "wcc-2026-picks-v5";

interface GuestState {
  groups: Record<string, string[]>; // groupName → [1st,2nd,3rd,4th] teamIds
  thirdRank: string[];              // 12 3rd-place team IDs ranked 1–12; top 8 advance
  bracket: Record<string, string>; // "r32-0" ... "final-0" → teamId
}

const EMPTY: GuestState = { groups: {}, thirdRank: [], bracket: {} };

/** Default state: every group sorted by FIFA ranking, 3rd-place teams also ranked by FIFA ranking */
function autoRankedState(): GuestState {
  const groups: Record<string, string[]> = {};
  for (const g of DEMO_GROUPS) {
    groups[g.name] = [...g.teams]
      .sort((a, b) => a.fifaRanking - b.fifaRanking)
      .map((t) => t.id);
  }
  // 3rd-place team from each group (index 2 after sorting), ranked by fifaRanking
  const thirds = DEMO_GROUPS.map((g) => {
    const sorted = [...g.teams].sort((a, b) => a.fifaRanking - b.fifaRanking);
    return sorted[2];
  }).sort((a, b) => a.fifaRanking - b.fifaRanking).map((t) => t.id);
  return { groups, thirdRank: thirds, bracket: {} };
}

// ─── Bracket structure ────────────────────────────────────────────────────────

// Official R32 matchups M73–M88 (index 0–15)
const R32_SLOTS: [string, string][] = [
  ["2A",  "2B"],   // M73
  ["1E",  "3rd"],  // M74 — 3rd slot #1
  ["1F",  "2C"],   // M75
  ["1C",  "2F"],   // M76
  ["1I",  "3rd"],  // M77 — 3rd slot #2
  ["2E",  "2I"],   // M78
  ["1A",  "3rd"],  // M79 — 3rd slot #3
  ["1L",  "3rd"],  // M80 — 3rd slot #4
  ["1D",  "3rd"],  // M81 — 3rd slot #5
  ["1G",  "3rd"],  // M82 — 3rd slot #6
  ["2K",  "2L"],   // M83
  ["1H",  "2J"],   // M84
  ["1B",  "3rd"],  // M85 — 3rd slot #7
  ["1J",  "2H"],   // M86
  ["1K",  "3rd"],  // M87 — 3rd slot #8
  ["2D",  "2G"],   // M88
];

// Which R32 match indices have a 3rd-place slot (in order they appear)
const THIRD_R32_INDICES = [1, 4, 6, 7, 8, 9, 12, 14]; // M74,77,79,80,81,82,85,87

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

// ─── Bracket logic helpers ────────────────────────────────────────────────────

function resolveGroupSlot(slot: string, groups: Record<string, string[]>): string | null {
  const m = slot.match(/^([12])([A-L])$/);
  if (!m) return null;
  const pos = parseInt(m[1]) - 1;
  return groups[m[2]]?.[pos] ?? null;
}

function get3rdTeamIdForR32Match(
  matchIdx: number,
  thirdRank: string[],
): string | null {
  const slotPos = THIRD_R32_INDICES.indexOf(matchIdx);
  if (slotPos === -1) return null;
  return thirdRank[slotPos] ?? null;
}

function getR32TeamIds(
  matchIdx: number,
  groups: Record<string, string[]>,
  thirdRank: string[],
): [string | null, string | null] {
  const [h, a] = R32_SLOTS[matchIdx];
  const resolve = (slot: string) =>
    slot === "3rd" ? get3rdTeamIdForR32Match(matchIdx, thirdRank) : resolveGroupSlot(slot, groups);
  return [resolve(h), resolve(a)];
}

function getMatchIds(
  roundKey: string,
  matchIdx: number,
  state: GuestState,
): [string | null, string | null] {
  if (roundKey === "r32") return getR32TeamIds(matchIdx, state.groups, state.thirdRank);
  const prev = PREV_ROUND[roundKey];
  return [
    state.bracket[`${prev}-${matchIdx * 2}`] ?? null,
    state.bracket[`${prev}-${matchIdx * 2 + 1}`] ?? null,
  ];
}

// ─── Smart bracket invalidation ───────────────────────────────────────────────

function cascadeDelete(result: Record<string, string>, roundKey: string, matchIdx: number) {
  const nr = NEXT_ROUND[roundKey];
  if (!nr) return;
  const ni = Math.floor(matchIdx / 2);
  const nk = `${nr}-${ni}`;
  if (result[nk]) { delete result[nk]; cascadeDelete(result, nr, ni); }
}

/**
 * For each R32 match index in `affectedR32`, check whether the currently-picked
 * team is still one of the two valid teams. If not, delete that pick and cascade.
 */
function smartInvalidate(
  bracket: Record<string, string>,
  affectedR32: Set<number>,
  groups: Record<string, string[]>,
  thirdRank: string[],
): Record<string, string> {
  const result = { ...bracket };
  for (const idx of affectedR32) {
    const pickedId = result[`r32-${idx}`];
    if (!pickedId) continue;
    const [hId, aId] = getR32TeamIds(idx, groups, thirdRank);
    if (pickedId !== hId && pickedId !== aId) {
      delete result[`r32-${idx}`];
      cascadeDelete(result, "r32", idx);
    }
  }
  return result;
}

// ─── Default third-place ranking (groups A→L order) ──────────────────────────

function defaultThirdRank(groups: Record<string, string[]>): string[] {
  return DEMO_GROUPS
    .map((g) => groups[g.name]?.[2])
    .filter(Boolean) as string[];
}

// ─── localStorage hook ────────────────────────────────────────────────────────

function useGuestState() {
  const [state, setState] = useState<GuestState>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      setState(raw ? JSON.parse(raw) : autoRankedState());
    } catch {
      setState(autoRankedState());
    }
    setLoaded(true);
  }, []);

  const persist = (next: GuestState) => {
    setState(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  };

  const setGroupOrder = useCallback((groupName: string, newIds: string[]) => {
    setState((prev) => {
      const prevIds = prev.groups[groupName] ??
        DEMO_GROUPS.find((g) => g.name === groupName)!.teams.map((t) => t.id);

      const newGroups = { ...prev.groups, [groupName]: newIds };

      // Which R32 matches are affected by 1st/2nd place changes?
      const affectedR32 = new Set<number>();
      R32_SLOTS.forEach(([h, a], i) => {
        if (h === `1${groupName}` || h === `2${groupName}` ||
            a === `1${groupName}` || a === `2${groupName}`) {
          affectedR32.add(i);
        }
      });

      // Handle 3rd-place team swap in thirdRank
      const prevThird = prevIds[2] ?? null;
      const newThird = newIds[2] ?? null;
      let newThirdRank = [...prev.thirdRank];

      if (prevThird !== newThird) {
        if (prevThird && newThirdRank.includes(prevThird)) {
          // Replace old 3rd-place team with new one at same position
          newThirdRank = newThirdRank.map((id) => id === prevThird ? newThird! : id);
        } else if (newThird && !newThirdRank.includes(newThird)) {
          // New 3rd-place team not yet in rank — append it
          newThirdRank = [...newThirdRank.filter((id) => id !== prevThird), newThird];
        }
        // Re-check which 3rd-place R32 slots changed
        THIRD_R32_INDICES.forEach((matchIdx, slotPos) => {
          if (newThirdRank[slotPos] !== prev.thirdRank[slotPos]) {
            affectedR32.add(matchIdx);
          }
        });
      }

      const newBracket = smartInvalidate(prev.bracket, affectedR32, newGroups, newThirdRank);
      const next = { groups: newGroups, thirdRank: newThirdRank, bracket: newBracket };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const setThirdRank = useCallback((newRank: string[]) => {
    setState((prev) => {
      // Find which 3rd-place R32 slots changed
      const affectedR32 = new Set<number>();
      THIRD_R32_INDICES.forEach((matchIdx, slotPos) => {
        if (newRank[slotPos] !== prev.thirdRank[slotPos]) affectedR32.add(matchIdx);
      });
      const newBracket = smartInvalidate(prev.bracket, affectedR32, prev.groups, newRank);
      const next = { ...prev, thirdRank: newRank, bracket: newBracket };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const setBracketPick = useCallback((roundKey: string, matchIdx: number, teamId: string) => {
    setState((prev) => {
      const result = { ...prev.bracket, [`${roundKey}-${matchIdx}`]: teamId };
      // Clear downstream picks that depended on the previous pick in this slot
      cascadeDelete(result, roundKey, matchIdx);
      // Re-add the new pick (cascadeDelete may have removed it if same team picked again)
      result[`${roundKey}-${matchIdx}`] = teamId;
      const next = { ...prev, bracket: result };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    const next = autoRankedState();
    setState(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  }, []);

  return { state, loaded, setGroupOrder, setThirdRank, setBracketPick, reset };
}

// ─── Group Stage ──────────────────────────────────────────────────────────────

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
      <button {...attributes} {...listeners}
        className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing touch-none">
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <div className={cn(
        "w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0",
        posColors[position - 1],
      )}>{position}</div>
      <span className="text-lg leading-none">{team.flagEmoji}</span>
      <span className={cn("flex-1 text-xs font-bold truncate", position <= 2 ? "text-white" : "text-slate-500")}>
        {team.shortName}
      </span>
      {position === 1 && <span className="text-[9px] font-black text-yellow-400">1ST</span>}
      {position === 2 && <span className="text-[9px] font-black text-emerald-400">ADV</span>}
      {position === 3 && <span className="text-[9px] font-black text-amber-400">3RD</span>}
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
    onReorder(group.name, arrayMove(teams, teams.findIndex(t => t.id === active.id), teams.findIndex(t => t.id === over.id)).map(t => t.id));
  }

  return (
    <div className={cn(
      "rounded-xl border overflow-hidden transition-all",
      done ? "border-emerald-600/50" : "border-slate-700/40",
    )}>
      <div className={cn("flex items-center justify-between px-3 py-2", done ? "bg-emerald-900/50" : "bg-slate-800")}>
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black",
            done ? "bg-emerald-400 text-emerald-900" : "bg-slate-600 text-white",
          )}>{group.name}</div>
          <span className="text-white text-sm font-bold">Group {group.name}</span>
        </div>
        {done && <Check className="w-4 h-4 text-emerald-400" />}
      </div>
      <div className="p-2 bg-slate-900/80 space-y-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={teams.map(t => t.id)} strategy={verticalListSortingStrategy}>
            {teams.map((t, i) => <SortableTeamRow key={t.id} team={t} position={i + 1} />)}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}

// ─── Third Place Ranker ───────────────────────────────────────────────────────

function SortableThirdRow({ team, rank }: { team: DemoTeam; rank: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: team.id });

  const advances = rank <= 8;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-3 px-3 py-2.5 rounded-lg border select-none transition-all",
        isDragging ? "shadow-xl border-emerald-400 bg-slate-700 z-50" :
        advances ? "border-emerald-700/30 bg-emerald-950/30" : "border-slate-700/20 bg-slate-800/20 opacity-50",
      )}
    >
      <button {...attributes} {...listeners}
        className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing touch-none flex-shrink-0">
        <GripVertical className="w-3.5 h-3.5" />
      </button>
      <div className={cn(
        "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 border",
        advances
          ? rank <= 3 ? "bg-yellow-400 text-yellow-900 border-yellow-300" : "bg-emerald-700 text-emerald-100 border-emerald-500"
          : "bg-slate-800 text-slate-500 border-slate-700",
      )}>{rank}</div>
      <span className="text-xl leading-none flex-shrink-0">{team.flagEmoji}</span>
      <div className="flex-1 min-w-0">
        <p className={cn("text-sm font-bold truncate", advances ? "text-white" : "text-slate-600")}>{team.name}</p>
        <p className="text-[10px] text-slate-500">{team.shortName} · 3rd place</p>
      </div>
      {advances
        ? <span className="text-[10px] font-black text-emerald-400 bg-emerald-900/50 px-2 py-0.5 rounded-full flex-shrink-0">ADVANCES</span>
        : <span className="text-[10px] font-black text-slate-600 flex-shrink-0">OUT</span>
      }
    </div>
  );
}

function ThirdPlaceRanker({ thirdRank, onReorder }: {
  thirdRank: string[];
  onReorder: (newRank: string[]) => void;
}) {
  const teams = thirdRank.map(id => getTeamById(id)).filter(Boolean) as DemoTeam[];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oi = teams.findIndex(t => t.id === active.id);
    const ni = teams.findIndex(t => t.id === over.id);
    onReorder(arrayMove(teams, oi, ni).map(t => t.id));
  }

  return (
    <div className="rounded-xl border border-slate-700/40 overflow-hidden">
      <div className="bg-slate-800 px-4 py-3 border-b border-slate-700/40">
        <h3 className="text-white font-bold text-sm">Rank the 12 Third-Place Teams</h3>
        <p className="text-slate-400 text-xs mt-0.5">Drag to rank · Top 8 advance to the bracket</p>
      </div>

      <div className="bg-slate-900/80 divide-y divide-slate-700/20">
        {/* Advances zone */}
        <div className="p-3 space-y-1.5">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-px flex-1 bg-emerald-700/30" />
            <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest px-2">Top 8 Advance</span>
            <div className="h-px flex-1 bg-emerald-700/30" />
          </div>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={teams.map(t => t.id)} strategy={verticalListSortingStrategy}>
              {teams.slice(0, 8).map((t, i) => (
                <SortableThirdRow key={t.id} team={t} rank={i + 1} />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        {/* Divider */}
        <div className="px-4 py-2 bg-red-950/20">
          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-red-700/40" />
            <span className="text-[10px] font-black text-red-500 uppercase tracking-widest px-2">Eliminated — Bottom 4</span>
            <div className="h-px flex-1 bg-red-700/40" />
          </div>
        </div>

        {/* Eliminated zone */}
        <div className="p-3 space-y-1.5">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={teams.map(t => t.id)} strategy={verticalListSortingStrategy}>
              {teams.slice(8).map((t, i) => (
                <SortableThirdRow key={t.id} team={t} rank={i + 9} />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      </div>
    </div>
  );
}

// ─── Bracket ──────────────────────────────────────────────────────────────────

function BracketMatchCard({ roundKey, matchIdx, state, onPick, cellHeight }: {
  roundKey: string;
  matchIdx: number;
  state: GuestState;
  onPick: (round: string, idx: number, teamId: string) => void;
  cellHeight: number;
}) {
  const [homeId, awayId] = getMatchIds(roundKey, matchIdx, state);
  const homeTeam = homeId ? getTeamById(homeId) : null;
  const awayTeam = awayId ? getTeamById(awayId) : null;
  const pickedId = state.bracket[`${roundKey}-${matchIdx}`];

  // Determine if a slot is a 3rd-place TBD
  const slots = roundKey === "r32" ? R32_SLOTS[matchIdx] : null;
  const homeIs3rd = slots?.[0] === "3rd" && !homeId;
  const awayIs3rd = slots?.[1] === "3rd" && !awayId;

  const sides = [
    { team: homeTeam, id: homeId, is3rd: homeIs3rd },
    { team: awayTeam, id: awayId, is3rd: awayIs3rd },
  ];

  return (
    <div className="flex items-center justify-center" style={{ height: cellHeight }}>
      <div className={cn(
        "w-44 rounded-lg border overflow-hidden transition-all",
        pickedId ? "border-emerald-600/50 shadow-lg shadow-emerald-900/20" : "border-slate-700/40",
        !homeId && !awayId && !homeIs3rd && !awayIs3rd ? "opacity-25" : "",
      )}>
        {sides.map(({ team, id, is3rd }, i) => {
          const isPicked = !!id && pickedId === id;
          const otherPicked = !!pickedId && !isPicked;
          return (
            <button
              key={i}
              disabled={is3rd || !id}
              onClick={() => id && !is3rd && onPick(roundKey, matchIdx, id)}
              className={cn(
                "w-full flex items-center gap-2 px-2.5 py-2.5 text-left transition-all",
                i === 0 ? "border-b border-slate-700/30" : "",
                isPicked ? "bg-emerald-900/60" :
                is3rd ? "bg-slate-900/30 cursor-default" :
                otherPicked ? "bg-slate-900/60 opacity-25" :
                id ? "bg-slate-800/70 hover:bg-slate-700/70 cursor-pointer" :
                "bg-slate-800/30 cursor-default",
              )}
            >
              <span className="text-base leading-none flex-shrink-0">
                {is3rd ? "❓" : team?.flagEmoji ?? "🏳️"}
              </span>
              <span className={cn(
                "flex-1 text-[11px] font-bold truncate",
                isPicked ? "text-emerald-300" :
                is3rd ? "text-slate-600 italic" :
                id ? "text-slate-200" : "text-slate-600 italic",
              )}>
                {is3rd ? "Best 3rd" : team?.shortName ?? "TBD"}
              </span>
              {isPicked && <Check className="w-3 h-3 text-emerald-400 flex-shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Save CTA ─────────────────────────────────────────────────────────────────

function SaveCTA({ groupsDone, thirdRankDone, champion }: {
  groupsDone: number;
  thirdRankDone: boolean;
  champion: string | null;
}) {
  const total = DEMO_GROUPS.length;
  const steps = [groupsDone === total, thirdRankDone, !!champion];
  const doneCount = steps.filter(Boolean).length;
  const pct = Math.round((groupsDone / total) * 50 + (thirdRankDone ? 25 : 0) + (champion ? 25 : 0));
  const ready = doneCount === 3;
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
          {championTeam && <p className="text-emerald-400 font-bold mb-4">{championTeam.name} to win it all</p>}
          <p className="text-slate-400 mb-6 text-sm max-w-sm mx-auto">
            Create a free account to lock them in, join pools, and track your score live.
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
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-1.5">
              <span className="text-slate-400 text-sm">Overall progress</span>
              <span className={cn("font-bold", pct === 100 ? "text-emerald-400" : "text-slate-300")}>{pct}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="flex items-center justify-center gap-6 text-xs text-slate-500">
            <span className={cn("flex items-center gap-1", groupsDone === total && "text-emerald-400")}>
              {groupsDone === total ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 rounded-full border border-slate-600 inline-block" />}
              Groups ({groupsDone}/{total})
            </span>
            <span className={cn("flex items-center gap-1", thirdRankDone && "text-emerald-400")}>
              {thirdRankDone ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 rounded-full border border-slate-600 inline-block" />}
              3rd Place
            </span>
            <span className={cn("flex items-center gap-1", champion && "text-emerald-400")}>
              {champion ? <Check className="w-3 h-3" /> : <span className="w-3 h-3 rounded-full border border-slate-600 inline-block" />}
              Champion
            </span>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function GuestPicksFlow() {
  const { state, loaded, setGroupOrder, setThirdRank, setBracketPick, reset } = useGuestState();
  const [tab, setTab] = useState<"groups" | "third" | "bracket">("groups");

  const groupsDone = DEMO_GROUPS.filter((g) => (state.groups[g.name]?.length ?? 0) === 4).length;
  const allGroupsDone = groupsDone === DEMO_GROUPS.length;
  const thirdRankDone = state.thirdRank.length >= 12;
  const champion = state.bracket["final-0"] ?? null;
  const totalBracketPicks = Object.keys(state.bracket).length;

  // Auto-populate thirdRank with default order when all groups are ranked
  const prevAllGroupsDone = React.useRef(false);
  useEffect(() => {
    if (allGroupsDone && !prevAllGroupsDone.current && state.thirdRank.length === 0) {
      setThirdRank(defaultThirdRank(state.groups));
    }
    prevAllGroupsDone.current = allGroupsDone;
  }, [allGroupsDone, state.thirdRank.length, state.groups, setThirdRank]);

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const tabs = [
    { key: "groups" as const,  label: "① Groups",     done: allGroupsDone },
    { key: "third" as const,   label: "② 3rd Place",  done: thirdRankDone },
    { key: "bracket" as const, label: "③ Bracket",    done: !!champion },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-orange-400" />
            Make Your Picks
          </h2>
          <p className="text-slate-400 text-sm mt-1">No sign-in needed · Saves automatically</p>
        </div>
        <div className="flex items-center gap-2">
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
            <button onClick={reset} className="text-xs text-slate-500 hover:text-slate-300 underline">Reset</button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-700/50">
        {tabs.map(({ key, label, done }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              "px-4 py-3 text-sm font-bold transition-all border-b-2 -mb-px flex items-center gap-1.5",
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
        <div className="space-y-5">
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
          <div className="text-center pt-2">
            <button
              onClick={() => setTab("third")}
              className={cn(
                "inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm transition-all",
                allGroupsDone
                  ? "bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:scale-[1.02]"
                  : "bg-slate-800 text-slate-400 border border-slate-700/50 cursor-default",
              )}
            >
              {allGroupsDone
                ? "Rank Third-Place Teams →"
                : `Rank all 12 groups first (${groupsDone}/12)`}
            </button>
          </div>
        </div>
      )}

      {/* ── Third Place tab ── */}
      {tab === "third" && (
        <div className="space-y-5">
          {!allGroupsDone && (
            <div className="rounded-xl border border-amber-700/40 bg-amber-900/20 px-4 py-3 text-sm text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Rank all 12 groups first to see the third-place teams. ({groupsDone}/12 done)</span>
              <button onClick={() => setTab("groups")} className="ml-auto underline font-bold whitespace-nowrap">← Groups</button>
            </div>
          )}

          {allGroupsDone && state.thirdRank.length > 0 && (
            <ThirdPlaceRanker
              thirdRank={state.thirdRank}
              onReorder={setThirdRank}
            />
          )}

          <div className="text-center">
            <button
              onClick={() => setTab("bracket")}
              className={cn(
                "inline-flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold text-sm transition-all",
                thirdRankDone
                  ? "bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-900/40 hover:scale-[1.02]"
                  : "bg-slate-800 text-slate-400 border border-slate-700/50 cursor-default",
              )}
            >
              {thirdRankDone ? "Build Your Bracket →" : "Rank all 12 groups first"}
            </button>
          </div>
        </div>
      )}

      {/* ── Bracket tab ── */}
      {tab === "bracket" && (
        <div className="space-y-5">
          {!allGroupsDone && (
            <div className="rounded-xl border border-amber-700/40 bg-amber-900/20 px-4 py-3 text-sm text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Complete the Group Stage first to unlock the bracket.</span>
              <button onClick={() => setTab("groups")} className="ml-auto underline font-bold">← Groups</button>
            </div>
          )}

          {!thirdRankDone && allGroupsDone && (
            <div className="rounded-xl border border-amber-700/40 bg-amber-900/20 px-4 py-3 text-sm text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Rank the third-place teams to fill the bracket&apos;s 3rd-place slots.</span>
              <button onClick={() => setTab("third")} className="ml-auto underline font-bold">← 3rd Place</button>
            </div>
          )}

          {/* Bracket — horizontal scroll */}
          <div className="overflow-x-auto -mx-4 px-4 pb-4">
            <div className="flex gap-3 min-w-max items-start">
              {ROUNDS.map(({ key, label, count }, roundIdx) => {
                const BASE = 88;
                const cellHeight = BASE * Math.pow(2, roundIdx);
                return (
                  <div key={key} className="flex flex-col flex-shrink-0">
                    <div className="text-center mb-3">
                      <span className={cn(
                        "text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full",
                        key === "final"
                          ? "bg-yellow-900/60 text-yellow-300 border border-yellow-700/40"
                          : "text-slate-400",
                      )}>{label}</span>
                    </div>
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

              {/* Champion column */}
              {champion && (() => {
                const team = getTeamById(champion);
                return team ? (
                  <div className="flex flex-col flex-shrink-0">
                    <div className="text-center mb-3">
                      <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-900/60 text-emerald-300 border border-emerald-700/40">
                        Champion
                      </span>
                    </div>
                    <div className="flex items-center justify-center" style={{ height: 88 * Math.pow(2, 5) }}>
                      <div className="flex flex-col items-center gap-3 p-6 rounded-2xl border border-yellow-500/50 bg-yellow-900/20 shadow-2xl shadow-yellow-900/30">
                        <div className="text-6xl">{team.flagEmoji}</div>
                        <Trophy className="w-8 h-8 text-yellow-400" />
                        <div className="font-black text-yellow-300 text-lg text-center">{team.name}</div>
                        <div className="text-yellow-600 text-xs">World Champion</div>
                      </div>
                    </div>
                  </div>
                ) : null;
              })()}
            </div>
          </div>
          <p className="text-slate-500 text-xs text-center">
            Click a team to advance them · Winners cascade to the next round automatically
          </p>
        </div>
      )}

      <SaveCTA groupsDone={groupsDone} thirdRankDone={thirdRankDone} champion={champion} />

      <p className="text-center text-slate-500 text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-emerald-400 hover:text-emerald-300 underline">Sign in</Link>
      </p>
    </div>
  );
}
