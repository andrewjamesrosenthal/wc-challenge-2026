"use client";
import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp } from "lucide-react";

interface LeaderboardRow {
  rank: number;
  userId: string;
  userName: string;
  userImage?: string | null;
  entryId: string;
  entryName: string;
  totalScore: number;
  correctPicks: number;
  maxPossible: number;
  championPickName?: string | null;
  championPickFlag?: string | null;
}

interface LeaderboardTableProps {
  rows: LeaderboardRow[];
  currentUserId?: string;
  showPoolScore?: boolean;
  entryLinkPrefix?: string;
}

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <span className="text-2xl">🥇</span>;
  if (rank === 2) return <span className="text-2xl">🥈</span>;
  if (rank === 3) return <span className="text-2xl">🥉</span>;
  return (
    <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-600">
      {rank}
    </span>
  );
}

export function LeaderboardTable({
  rows,
  currentUserId,
  entryLinkPrefix = "/entry",
}: LeaderboardTableProps) {
  if (rows.length === 0) {
    return (
      <div className="text-center py-16 text-slate-500">
        <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">No entries yet</p>
        <p className="text-sm">Be the first to submit your picks!</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      {/* Header */}
      <div className="grid grid-cols-[auto_1fr_auto_auto_auto_auto] gap-4 px-4 py-2 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wide">
        <span>Rank</span>
        <span>Entry</span>
        <span className="text-right">Score</span>
        <span className="text-right hidden sm:block">Correct</span>
        <span className="text-right hidden md:block">Max Left</span>
        <span className="text-right hidden lg:block">Champion Pick</span>
      </div>

      {/* Rows */}
      <div className="divide-y divide-slate-100">
        {rows.map((row) => {
          const isCurrentUser = row.userId === currentUserId;
          return (
            <div
              key={row.entryId}
              className={cn(
                "grid grid-cols-[auto_1fr_auto_auto_auto_auto] gap-4 px-4 py-3 items-center transition-colors hover:bg-slate-50",
                isCurrentUser && "bg-emerald-50 hover:bg-emerald-100",
              )}
            >
              {/* Rank */}
              <div className="flex items-center justify-center w-10">
                <RankBadge rank={row.rank} />
              </div>

              {/* Entry name & user */}
              <div className="min-w-0">
                <Link
                  href={`${entryLinkPrefix}/${row.entryId}`}
                  className="font-semibold text-slate-900 hover:text-emerald-700 truncate block"
                >
                  {row.entryName}
                  {isCurrentUser && (
                    <Badge variant="default" className="ml-2 text-xs">You</Badge>
                  )}
                </Link>
                <p className="text-xs text-slate-500 truncate">{row.userName}</p>
              </div>

              {/* Score */}
              <div className="text-right">
                <p className="font-bold text-slate-900 text-lg">{row.totalScore}</p>
                <p className="text-xs text-slate-500">pts</p>
              </div>

              {/* Correct picks */}
              <div className="text-right hidden sm:block">
                <p className="font-semibold text-slate-700">{row.correctPicks}</p>
                <p className="text-xs text-slate-500">correct</p>
              </div>

              {/* Max possible */}
              <div className="text-right hidden md:block">
                <p className="font-semibold text-slate-700">{row.maxPossible}</p>
                <p className="text-xs text-slate-500">possible</p>
              </div>

              {/* Champion pick */}
              <div className="text-right hidden lg:block">
                {row.championPickName ? (
                  <div className="flex items-center gap-1 justify-end">
                    {row.championPickFlag && (
                      <span className="text-lg">{row.championPickFlag}</span>
                    )}
                    <span className="text-sm font-medium text-slate-700">
                      {row.championPickName}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">-</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
