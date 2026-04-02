"use client";
/**
 * GroupPicker — drag-and-drop or select-based group standings predictor.
 * Users rank 4 teams 1-4 within each group.
 * Prevents duplicate placement.
 */
import React, { useState, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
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
import { GripVertical, Trophy, Medal, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface Team {
  id: string;
  name: string;
  shortName: string;
  flagEmoji?: string | null;
  fifaRanking?: number | null;
}

interface GroupPickerProps {
  groupId: string;
  groupName: string;
  teams: Team[];
  prediction?: {
    position1TeamId?: string | null;
    position2TeamId?: string | null;
    position3TeamId?: string | null;
    position4TeamId?: string | null;
  };
  locked?: boolean;
  onChange: (groupId: string, orderedTeamIds: string[]) => void;
}

function SortableTeamRow({
  team,
  position,
  locked,
}: {
  team: Team;
  position: number;
  locked: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: team.id, disabled: locked });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const positionConfig = [
    { label: "1st", className: "text-yellow-600 bg-yellow-50", icon: <Trophy className="w-3 h-3" /> },
    { label: "2nd", className: "text-slate-500 bg-slate-50", icon: <Medal className="w-3 h-3" /> },
    { label: "3rd", className: "text-amber-600 bg-amber-50", icon: <ChevronRight className="w-3 h-3" /> },
    { label: "4th", className: "text-red-500 bg-red-50", icon: null },
  ];

  const pos = positionConfig[position - 1] ?? positionConfig[3];
  const advances = position <= 2;
  const mayAdvance = position === 3;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg border transition-all",
        isDragging
          ? "shadow-lg border-emerald-300 bg-emerald-50 opacity-90"
          : advances
            ? "border-emerald-200 bg-emerald-50/30"
            : mayAdvance
              ? "border-amber-200 bg-amber-50/30"
              : "border-slate-200 bg-white",
      )}
    >
      {/* Drag handle */}
      {!locked && (
        <button
          {...attributes}
          {...listeners}
          className="text-slate-400 hover:text-slate-600 cursor-grab active:cursor-grabbing touch-none"
          aria-label="Drag to reorder"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      {/* Position badge */}
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0",
          pos.className,
        )}
      >
        {position}
      </div>

      {/* Flag & name */}
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {team.flagEmoji && (
          <span className="text-xl leading-none flex-shrink-0">{team.flagEmoji}</span>
        )}
        <div className="min-w-0">
          <p className="font-semibold text-slate-900 truncate">{team.name}</p>
          {team.fifaRanking && (
            <p className="text-xs text-slate-500">FIFA #{team.fifaRanking}</p>
          )}
        </div>
      </div>

      {/* Advance status */}
      {advances && (
        <Badge variant="default" className="text-xs flex-shrink-0">Advances</Badge>
      )}
      {mayAdvance && (
        <Badge variant="warning" className="text-xs flex-shrink-0">3rd</Badge>
      )}
    </div>
  );
}

export function GroupPicker({
  groupId,
  groupName,
  teams,
  prediction,
  locked = false,
  onChange,
}: GroupPickerProps) {
  // Initialize order from prediction or original team order
  const getInitialOrder = useCallback(() => {
    const ids = [
      prediction?.position1TeamId,
      prediction?.position2TeamId,
      prediction?.position3TeamId,
      prediction?.position4TeamId,
    ].filter(Boolean) as string[];

    if (ids.length === 4) {
      // Map back to team objects in predicted order
      return ids
        .map((id) => teams.find((t) => t.id === id))
        .filter(Boolean) as Team[];
    }
    return [...teams];
  }, [teams, prediction]);

  const [orderedTeams, setOrderedTeams] = useState<Team[]>(getInitialOrder);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = orderedTeams.findIndex((t) => t.id === active.id);
      const newIndex = orderedTeams.findIndex((t) => t.id === over.id);
      const newOrder = arrayMove(orderedTeams, oldIndex, newIndex);
      setOrderedTeams(newOrder);
      onChange(groupId, newOrder.map((t) => t.id));
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      {/* Group header */}
      <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center font-bold text-sm">
            {groupName}
          </span>
          <span className="font-semibold">Group {groupName}</span>
        </div>
        {locked && (
          <Badge variant="locked" className="text-xs">Locked</Badge>
        )}
      </div>

      {/* Teams */}
      <div className="p-3 space-y-2">
        {locked ? (
          orderedTeams.map((team, idx) => (
            <SortableTeamRow
              key={team.id}
              team={team}
              position={idx + 1}
              locked={true}
            />
          ))
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={orderedTeams.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              {orderedTeams.map((team, idx) => (
                <SortableTeamRow
                  key={team.id}
                  team={team}
                  position={idx + 1}
                  locked={false}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* Legend */}
      <div className="px-4 pb-3 flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> 1st &amp; 2nd: Advance
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-amber-400" /> 3rd: May advance
        </span>
      </div>
    </div>
  );
}
