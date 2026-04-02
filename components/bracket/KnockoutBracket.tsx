"use client";
/**
 * KnockoutBracket — visual bracket component for all knockout rounds.
 * Shows Round of 32 → Final in a scrollable bracket view.
 * Users click a team to pick the winner of each match.
 */
import React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { getRoundLabel } from "@/lib/utils";

interface Team {
  id: string;
  name: string;
  shortName: string;
  flagEmoji?: string | null;
}

interface KnockoutMatch {
  matchId: string;
  round: string;
  matchNumber: number;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  homeTeam?: Team | null;
  awayTeam?: Team | null;
  homeTeamSlot: string;
  awayTeamSlot: string;
  pickedTeamId?: string | null;
  isCorrect?: boolean | null;
  officialWinnerId?: string | null;
  status: string;
  locked?: boolean;
}

interface KnockoutBracketProps {
  matches: KnockoutMatch[];
  onPick?: (matchId: string, teamId: string) => void;
  readOnly?: boolean;
}

const ROUNDS_ORDER = [
  "ROUND_OF_32",
  "ROUND_OF_16",
  "QUARTERFINAL",
  "SEMIFINAL",
  "FINAL",
];

function MatchCard({
  match,
  onPick,
  readOnly,
}: {
  match: KnockoutMatch;
  onPick?: (matchId: string, teamId: string) => void;
  readOnly: boolean;
}) {
  const teams = [
    { team: match.homeTeam, teamId: match.homeTeamId, slot: match.homeTeamSlot },
    { team: match.awayTeam, teamId: match.awayTeamId, slot: match.awayTeamSlot },
  ];

  const isLocked = match.locked || match.status === "COMPLETED" || readOnly;

  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden w-48 flex-shrink-0">
      {/* Round label */}
      <div className="bg-slate-800 text-white text-xs font-semibold px-2 py-1 text-center">
        Match {match.matchNumber}
      </div>

      {/* Team rows */}
      {teams.map(({ team, teamId, slot }, idx) => {
        const isPicked = match.pickedTeamId === teamId;
        const isWinner = match.officialWinnerId === teamId;
        const hasResult = !!match.officialWinnerId;

        return (
          <button
            key={slot}
            disabled={!teamId || isLocked}
            onClick={() => teamId && onPick?.(match.matchId, teamId)}
            className={cn(
              "w-full flex items-center gap-2 px-3 py-2.5 text-left transition-colors border-b border-slate-100 last:border-b-0",
              // Picked state
              isPicked && !hasResult && "bg-emerald-50 ring-2 ring-inset ring-emerald-400",
              // Result states
              isPicked && hasResult && isWinner && "bg-emerald-50",
              isPicked && hasResult && !isWinner && "bg-red-50",
              // Hover state
              teamId && !isLocked && !isPicked && "hover:bg-slate-50 cursor-pointer",
              // No team yet
              !teamId && "text-slate-400 cursor-default",
            )}
          >
            <span className="text-base leading-none">
              {team?.flagEmoji ?? "🏳"}
            </span>
            <span className={cn("flex-1 text-xs font-medium truncate",
              !teamId && "text-slate-400 italic"
            )}>
              {team?.shortName ?? slot}
            </span>

            {/* Status indicators */}
            {isPicked && !hasResult && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            )}
            {isPicked && hasResult && isWinner && (
              <Badge variant="correct" className="text-[10px] px-1 py-0">✓</Badge>
            )}
            {isPicked && hasResult && !isWinner && (
              <Badge variant="incorrect" className="text-[10px] px-1 py-0">✗</Badge>
            )}
            {isWinner && !isPicked && (
              <Badge variant="secondary" className="text-[10px] px-1 py-0">W</Badge>
            )}
          </button>
        );
      })}
    </div>
  );
}

function RoundColumn({
  round,
  matches,
  onPick,
  readOnly,
}: {
  round: string;
  matches: KnockoutMatch[];
  onPick?: (matchId: string, teamId: string) => void;
  readOnly: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {/* Round header */}
      <div className="text-center text-xs font-bold text-slate-600 uppercase tracking-wide px-2">
        {getRoundLabel(round)}
      </div>
      <div
        className="flex flex-col gap-3"
        style={{ gap: round === "ROUND_OF_32" ? "0.5rem" : "2rem" }}
      >
        {matches.map((match) => (
          <MatchCard
            key={match.matchId}
            match={match}
            onPick={onPick}
            readOnly={readOnly}
          />
        ))}
      </div>
    </div>
  );
}

export function KnockoutBracket({
  matches,
  onPick,
  readOnly = false,
}: KnockoutBracketProps) {
  const matchesByRound = ROUNDS_ORDER.reduce(
    (acc, round) => {
      acc[round] = matches.filter((m) => m.round === round);
      return acc;
    },
    {} as Record<string, KnockoutMatch[]>,
  );

  // Separate third-place match
  const thirdPlaceMatch = matches.find((m) => m.round === "THIRD_PLACE");

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-6 min-w-max items-start pt-2">
        {ROUNDS_ORDER.map((round) => {
          const roundMatches = matchesByRound[round];
          if (!roundMatches || roundMatches.length === 0) return null;
          return (
            <RoundColumn
              key={round}
              round={round}
              matches={roundMatches}
              onPick={onPick}
              readOnly={readOnly}
            />
          );
        })}
      </div>

      {/* Third-place match */}
      {thirdPlaceMatch && (
        <div className="mt-6 pt-6 border-t border-slate-200">
          <p className="text-sm font-semibold text-slate-700 mb-3">Third Place Match</p>
          <MatchCard
            match={thirdPlaceMatch}
            onPick={onPick}
            readOnly={readOnly}
          />
        </div>
      )}
    </div>
  );
}
