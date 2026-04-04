"use client";
/**
 * ThirdPlaceRanker — allows users to rank all 12 third-place teams 1-12.
 * Top 8 advance to the Round of 32.
 * Uses drag-and-drop with clear visual divider at position 8.
 */
import React, { useState } from "react";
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
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface ThirdPlaceTeam {
  teamId: string;
  teamName: string;
  shortName: string;
  flagEmoji?: string | null;
  groupName: string;
}

interface ThirdPlaceRankerProps {
  teams: ThirdPlaceTeam[];
  rankings?: Array<{ teamId: string; rank: number }>;
  locked?: boolean;
  onChange: (rankings: Array<{ teamId: string; rank: number }>) => void;
}

function SortableThirdRow({
  team,
  rank,
  advances,
  locked,
}: {
  team: ThirdPlaceTeam;
  rank: number;
  advances: boolean;
  locked: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: team.teamId, disabled: locked });

  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg border transition-all",
        isDragging ? "shadow-lg border-emerald-300 bg-emerald-50" : "",
        advances
          ? "border-emerald-200 bg-emerald-50/30"
          : "border-slate-200 bg-white opacity-60",
      )}
    >
      {!locked && (
        <button
          {...attributes}
          {...listeners}
          className="text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0",
          advances ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500",
        )}
      >
        {rank}
      </div>

      <div className="flex items-center gap-2 flex-1 min-w-0">
        {team.flagEmoji && <span className="text-xl leading-none">{team.flagEmoji}</span>}
        <div>
          <p className="font-semibold text-slate-900 text-sm">{team.teamName}</p>
          <p className="text-xs text-slate-500">Group {team.groupName} - 3rd place</p>
        </div>
      </div>

      {advances && <Badge variant="default" className="text-xs">Advances</Badge>}
      {!advances && <Badge variant="secondary" className="text-xs">Eliminated</Badge>}
    </div>
  );
}

export function ThirdPlaceRanker({
  teams,
  rankings,
  locked = false,
  onChange,
}: ThirdPlaceRankerProps) {
  const getInitialOrder = () => {
    if (rankings && rankings.length === teams.length) {
      const sorted = [...rankings].sort((a, b) => a.rank - b.rank);
      return sorted
        .map((r) => teams.find((t) => t.teamId === r.teamId))
        .filter(Boolean) as ThirdPlaceTeam[];
    }
    return [...teams].sort((a, b) => a.groupName.localeCompare(b.groupName));
  };

  const [orderedTeams, setOrderedTeams] = useState<ThirdPlaceTeam[]>(getInitialOrder);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = orderedTeams.findIndex((t) => t.teamId === active.id);
      const newIndex = orderedTeams.findIndex((t) => t.teamId === over.id);
      const newOrder = arrayMove(orderedTeams, oldIndex, newIndex);
      setOrderedTeams(newOrder);
      onChange(newOrder.map((t, i) => ({ teamId: t.teamId, rank: i + 1 })));
    }
  }

  const items = orderedTeams.map((t, i) => ({
    team: t,
    rank: i + 1,
    advances: i < 8,
  }));

  return (
    <div className="space-y-1">
      <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
        <strong>Rank all 12 third-place teams.</strong> The top 8 advance to the Round of 32.
        Drag to reorder.
      </div>

      {locked ? (
        <div className="space-y-1">
          {items.map(({ team, rank, advances }) => (
            <React.Fragment key={team.teamId}>
              {rank === 9 && (
                <div className="flex items-center gap-2 py-2">
                  <div className="flex-1 h-px bg-red-300" />
                  <span className="text-xs font-semibold text-red-500 uppercase tracking-wide">Cutoff - eliminated below</span>
                  <div className="flex-1 h-px bg-red-300" />
                </div>
              )}
              <SortableTeamRow team={team} rank={rank} advances={advances} locked={true} />
            </React.Fragment>
          ))}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={orderedTeams.map((t) => t.teamId)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-1">
              {items.map(({ team, rank, advances }) => (
                <React.Fragment key={team.teamId}>
                  {rank === 9 && (
                    <div className="flex items-center gap-2 py-2">
                      <div className="flex-1 h-px bg-red-300" />
                      <span className="text-xs font-semibold text-red-500 uppercase tracking-wide">
                        Cutoff - eliminated below
                      </span>
                      <div className="flex-1 h-px bg-red-300" />
                    </div>
                  )}
                  <SortableThirdRow
                    team={team}
                    rank={rank}
                    advances={advances}
                    locked={false}
                  />
                </React.Fragment>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

// Fix naming: was SortableTeamRow above but should be SortableThirdRow
function SortableTeamRow(props: Parameters<typeof SortableThirdRow>[0]) {
  return <SortableThirdRow {...props} />;
}
