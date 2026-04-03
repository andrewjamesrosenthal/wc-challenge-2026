"use client";
/**
 * GuestPicksFlow — fully interactive picks experience for unauthenticated users.
 * Group stage drag-to-rank + knockout click-to-pick, all stored in localStorage.
 * Shows a sign-in prompt when the user tries to save.
 */
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trophy, ChevronRight, Check, Star, Flame, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { DEMO_GROUPS, getTeamById, type DemoTeam } from "@/lib/demo-teams";

// ─── Types ────────────────────────────────────────────────────────────────────

interface GuestPicks {
  groups: Record<string, string[]>; // groupName → ordered team ids
  champion: string | null;           // team id
}

const STORAGE_KEY = "wcc-2026-guest-picks";
const EMPTY_PICKS: GuestPicks = { groups: {}, champion: null };

// ─── Round of 32 matchups (fixed slots) ───────────────────────────────────────
const R32_SLOTS: Array<[string, string]> = [
  ["1A", "2C"], ["1C", "2A"], ["1B", "2D"], ["1D", "2B"],
  ["1E", "2G"], ["1G", "2E"], ["1F", "2H"], ["1H", "2F"],
  ["1I", "2K"], ["1K", "2I"], ["1J", "2L"], ["1L", "2J"],
  ["3rd-ABCD", "3rd-EFGH"],
  ["3rd-IJKL", "3rd-ABCD"],
  ["3rd-EFGH", "3rd-IJKL"],
  ["1st-bye", "3rd-any"],
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function resolveSlot(slot: string, groups: Record<string, string[]>): DemoTeam | null {
  const m1 = slot.match(/^(\d)(st|nd|rd|th)-bye$/);
  if (m1) return null;

  const m2 = slot.match(/^(\d)(st|nd|rd|th)-([A-L])$/);
  if (m2) {
    const pos = parseInt(m2[1]) - 1;
    const g = groups[m2[3]];
    if (!g || !g[pos]) return null;
    return getTeamById(g[pos]) ?? null;
  }

  const m3 = slot.match(/^3rd-/);
  if (m3) return null; // simplified — don't resolve third-place slots

  return null;
}

function usePicks() {
  const [picks, setPicks] = useState<GuestPicks>(EMPTY_PICKS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setPicks(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  const savePicks = useCallback((next: GuestPicks) => {
    setPicks(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  }, []);

  const setGroupOrder = useCallback((groupName: string, orderedIds: string[]) => {
    setPicks((prev) => {
      const next = { ...prev, groups: { ...prev.groups, [groupName]: orderedIds } };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const setChampion = useCallback((teamId: string | null) => {
    setPicks((prev) => {
      const next = { ...prev, champion: teamId };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    savePicks(EMPTY_PICKS);
  }, [savePicks]);

  return { picks, loaded, setGroupOrder, setChampion, reset };
}

// ─── Group Card ───────────────────────────────────────────────────────────────

function SortableRow({ team, position }: { team: DemoTeam; position: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: team.id });

  const posColors = [
    "bg-yellow-400 text-yellow-900",
    "bg-slate-300 text-slate-800",
    "bg-amber-500 text-white",
    "bg-slate-700 text-white",
  ];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 p-2 rounded-lg border text-sm transition-all select-none",
        isDragging
          ? "shadow-xl border-emerald-400 bg-emerald-950 z-50 opacity-95"
          : position <= 2
            ? "border-emerald-800/60 bg-emerald-950/40"
            : "border-slate-700/50 bg-slate-800/30",
      )}
    >
      <button
        {...attributes}
        {...listeners}
        className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing touch-none flex-shrink-0"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      <div className={cn("w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0", posColors[position - 1])}>
        {position}
      </div>

      <span className="text-lg leading-none flex-shrink-0">{team.flagEmoji}</span>

      <span className={cn("flex-1 font-semibold truncate text-xs", position <= 2 ? "text-white" : "text-slate-400")}>
        {team.shortName}
      </span>

      {position <= 2 && (
        <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wide flex-shrink-0">
          ADV
        </span>
      )}
      {position === 3 && (
        <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wide flex-shrink-0">
          3RD
        </span>
      )}
    </div>
  );
}

function GroupCard({
  group,
  orderedIds,
  onReorder,
  isDone,
}: {
  group: (typeof DEMO_GROUPS)[0];
  orderedIds: string[];
  onReorder: (groupName: string, ids: string[]) => void;
  isDone: boolean;
}) {
  const teamOrder = orderedIds.length === 4
    ? orderedIds.map((id) => group.teams.find((t) => t.id === id)!).filter(Boolean)
    : [...group.teams];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = teamOrder.findIndex((t) => t.id === active.id);
    const newIdx = teamOrder.findIndex((t) => t.id === over.id);
    const next = arrayMove(teamOrder, oldIdx, newIdx);
    onReorder(group.name, next.map((t) => t.id));
  }

  return (
    <div className={cn(
      "rounded-xl border overflow-hidden transition-all duration-300",
      isDone ? "border-emerald-600/60 shadow-emerald-900/40 shadow-lg" : "border-slate-700/50",
    )}>
      {/* Header */}
      <div className={cn(
        "flex items-center justify-between px-3 py-2",
        isDone ? "bg-emerald-900/60" : "bg-slate-800",
      )}>
        <div className="flex items-center gap-2">
          <div className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center text-xs font-black",
            isDone ? "bg-emerald-400 text-emerald-900" : "bg-slate-600 text-slate-300",
          )}>
            {group.name}
          </div>
          <span className="text-white text-sm font-bold">Group {group.name}</span>
        </div>
        {isDone && <Check className="w-4 h-4 text-emerald-400" />}
      </div>

      {/* Teams */}
      <div className="p-2 bg-slate-900/80 space-y-1">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={teamOrder.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            {teamOrder.map((team, idx) => (
              <SortableRow key={team.id} team={team} position={idx + 1} />
            ))}
          </SortableContext>
        </DndContext>
      </div>
    </div>
  );
}

// ─── Champion Picker ──────────────────────────────────────────────────────────

function ChampionPicker({
  picks,
  onPick,
}: {
  picks: GuestPicks;
  onPick: (id: string | null) => void;
}) {
  const allTeams = DEMO_GROUPS.flatMap((g) => g.teams);
  const champion = picks.champion ? getTeamById(picks.champion) : null;

  return (
    <div className="rounded-xl border border-slate-700/50 overflow-hidden">
      <div className="bg-gradient-to-r from-yellow-900/60 to-amber-900/60 px-4 py-3 flex items-center gap-2 border-b border-yellow-700/30">
        <Trophy className="w-5 h-5 text-yellow-400" />
        <span className="text-white font-bold">Who wins it all?</span>
        {champion && (
          <span className="ml-auto text-lg">{champion.flagEmoji} <span className="text-yellow-300 font-bold text-sm">{champion.name}</span></span>
        )}
      </div>
      <div className="p-3 bg-slate-900/80">
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-1.5 max-h-64 overflow-y-auto">
          {allTeams.map((team) => {
            const picked = picks.champion === team.id;
            return (
              <button
                key={team.id}
                onClick={() => onPick(picked ? null : team.id)}
                className={cn(
                  "flex flex-col items-center gap-1 p-2 rounded-lg border text-center transition-all",
                  picked
                    ? "border-yellow-400 bg-yellow-900/40 shadow-yellow-900/50 shadow-lg scale-105"
                    : "border-slate-700/50 bg-slate-800/50 hover:border-slate-500 hover:bg-slate-800",
                )}
              >
                <span className="text-2xl leading-none">{team.flagEmoji}</span>
                <span className={cn("text-[10px] font-bold leading-tight", picked ? "text-yellow-300" : "text-slate-400")}>
                  {team.shortName}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Save CTA ─────────────────────────────────────────────────────────────────

function SaveCTA({ groupsDone, champion }: { groupsDone: number; champion: string | null }) {
  const total = DEMO_GROUPS.length;
  const pct = Math.round((groupsDone / total) * 100);
  const ready = groupsDone === total && !!champion;

  return (
    <div className={cn(
      "rounded-2xl border p-6 text-center transition-all duration-500",
      ready
        ? "border-emerald-500/60 bg-gradient-to-b from-emerald-950/80 to-slate-900 shadow-2xl shadow-emerald-900/40"
        : "border-slate-700/50 bg-slate-900/60",
    )}>
      {ready ? (
        <>
          <div className="text-5xl mb-3">🏆</div>
          <h3 className="text-2xl font-black text-white mb-2">Your picks are ready!</h3>
          <p className="text-slate-400 mb-6 text-sm">
            Create a free account to lock them in, join pools, and track your score live.
          </p>
          <Link href="/register?intent=save-picks">
            <button className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-black text-lg px-10 py-4 rounded-xl transition-all shadow-lg shadow-emerald-900/50 hover:shadow-emerald-700/50 hover:scale-[1.02] active:scale-[0.98]">
              <Trophy className="w-5 h-5" />
              Save My Picks — It&apos;s Free
              <ChevronRight className="w-5 h-5" />
            </button>
          </Link>
          <p className="text-slate-500 text-xs mt-3">No credit card. Takes 30 seconds.</p>
        </>
      ) : (
        <>
          <div className="mb-4">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-slate-400 font-medium">
                {groupsDone}/{total} groups ranked
                {!champion && groupsDone === total && " • Pick a champion ↑"}
              </span>
              <span className={cn("font-bold", pct === 100 ? "text-emerald-400" : "text-slate-300")}>
                {pct}%
              </span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 transition-all duration-500 rounded-full"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <p className="text-slate-500 text-sm">
            {groupsDone === 0
              ? "Drag teams to rank each group, then pick your champion."
              : groupsDone < total
                ? `Keep going! ${total - groupsDone} more group${total - groupsDone > 1 ? "s" : ""} to rank.`
                : "Almost there — pick your World Cup champion above!"}
          </p>
        </>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function GuestPicksFlow() {
  const { picks, loaded, setGroupOrder, setChampion, reset } = usePicks();

  const groupsDone = DEMO_GROUPS.filter((g) => (picks.groups[g.name]?.length ?? 0) === 4).length;

  if (!loaded) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Progress header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-orange-400" />
            Make Your Picks
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Drag to rank each group · No sign-in needed
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-800 rounded-full px-3 py-1.5 border border-slate-700/50">
            <Star className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-sm font-bold text-white">{groupsDone}</span>
            <span className="text-slate-400 text-sm">/ 12 groups</span>
          </div>
          {groupsDone > 0 && (
            <button
              onClick={reset}
              className="text-xs text-slate-500 hover:text-slate-300 underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 12 group cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {DEMO_GROUPS.map((group) => {
          const orderedIds = picks.groups[group.name] ?? [];
          const isDone = orderedIds.length === 4;
          return (
            <GroupCard
              key={group.name}
              group={group}
              orderedIds={orderedIds}
              onReorder={setGroupOrder}
              isDone={isDone}
            />
          );
        })}
      </div>

      {/* Champion */}
      <ChampionPicker picks={picks} onPick={setChampion} />

      {/* Save CTA */}
      <SaveCTA groupsDone={groupsDone} champion={picks.champion} />

      {/* Already have an account */}
      <p className="text-center text-slate-500 text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-emerald-400 hover:text-emerald-300 underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
