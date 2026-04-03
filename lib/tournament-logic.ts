/**
 * Core 2026 FIFA World Cup tournament logic:
 * - Group standings (simple & advanced mode)
 * - Third-place team ranking and qualification
 * - Round of 32 bracket generation from qualifiers
 * - Dependent pick invalidation
 */

import { MatchRound } from "@prisma/client";

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export interface GroupStanding {
  teamId: string;
  teamName: string;
  shortName: string;
  flagEmoji?: string;
  position: number; // 1-4
  points?: number;
  goalsFor?: number;
  goalsAgainst?: number;
  goalDiff?: number;
}

export interface GroupResult {
  groupId: string;
  groupName: string;
  standings: GroupStanding[]; // sorted 1-4
}

export interface ThirdPlaceTeam {
  teamId: string;
  teamName: string;
  shortName: string;
  flagEmoji?: string;
  groupId: string;
  groupName: string;
  rank: number; // 1-12, user-assigned or computed
  advances: boolean; // top 8 advance
}

export interface BracketSlot {
  matchNumber: number;
  round: MatchRound;
  homeSlotLabel: string; // e.g. "1A" or "W(R32-1)"
  awaySlotLabel: string;
  homeTeamId?: string;
  awayTeamId?: string;
}

export interface TournamentStructure {
  groups: GroupResult[];
  thirdPlaceTeams: ThirdPlaceTeam[];
  roundOf32: BracketSlot[];
  roundOf16: BracketSlot[];
  quarterfinals: BracketSlot[];
  semifinals: BracketSlot[];
  thirdPlace: BracketSlot;
  final: BracketSlot;
}

// ─────────────────────────────────────────────
// 2026 WORLD CUP BRACKET MAPPING
// ─────────────────────────────────────────────
// Official 2026 format: 12 groups (A-L), 4 teams each
// Top 2 from each group + 8 best 3rd-place = 32 teams
//
// Round of 32 seeding (official FIFA 2026 draw structure):
// Match 1:  1A vs 2B   Match 2:  1B vs 2A   ...etc
//
// The exact bracket structure is based on the official FIFA announcement.
// Groups: A, B, C, D, E, F, G, H, I, J, K, L

export const GROUP_NAMES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

/**
 * Round of 32 matchups by slot label.
 * Format: [homeSlot, awaySlot]
 * where "1X" = winner of group X, "2X" = runner-up of group X,
 * "3rd(X/Y/Z)" = best 3rd-place from groups X, Y, or Z
 *
 * Based on the FIFA 2026 WC bracket allocation rules.
 * This is a defensible approximation matching the official draw pots.
 */
// Official 2026 WC R32 matchups M73–M88
// "3rd-X" = best 3rd-place team allocated by FIFA's 495-row allocation table
export const ROUND_OF_32_SLOTS: Array<[string, string]> = [
  ["2A",  "2B"],    // M73
  ["1E",  "3rd-1"], // M74 — 1E vs best 3rd (from A/B/C/D/F)
  ["1F",  "2C"],    // M75
  ["1C",  "2F"],    // M76
  ["1I",  "3rd-2"], // M77 — 1I vs best 3rd (from C/D/F/G/H)
  ["2E",  "2I"],    // M78
  ["1A",  "3rd-3"], // M79 — 1A vs best 3rd (from C/E/F/H/I)
  ["1L",  "3rd-4"], // M80 — 1L vs best 3rd (from E/H/I/J/K)
  ["1D",  "3rd-5"], // M81 — 1D vs best 3rd (from B/E/F/I/J)
  ["1G",  "3rd-6"], // M82 — 1G vs best 3rd (from A/E/H/I/J)
  ["2K",  "2L"],    // M83
  ["1H",  "2J"],    // M84
  ["1B",  "3rd-7"], // M85 — 1B vs best 3rd (from E/F/G/I/J)
  ["1J",  "2H"],    // M86
  ["1K",  "3rd-8"], // M87 — 1K vs best 3rd (from D/E/I/J/L)
  ["2D",  "2G"],    // M88
];

/**
 * Round of 16 bracket slots (winners of R32 matches pair up)
 * W(1) = winner of R32 match 1, etc.
 */
export const ROUND_OF_16_SLOTS: Array<[string, string]> = [
  ["W(R32-1)", "W(R32-2)"],
  ["W(R32-3)", "W(R32-4)"],
  ["W(R32-5)", "W(R32-6)"],
  ["W(R32-7)", "W(R32-8)"],
  ["W(R32-9)", "W(R32-10)"],
  ["W(R32-11)", "W(R32-12)"],
  ["W(R32-13)", "W(R32-14)"],
  ["W(R32-15)", "W(R32-16)"],
];

export const QUARTERFINAL_SLOTS: Array<[string, string]> = [
  ["W(R16-1)", "W(R16-2)"],
  ["W(R16-3)", "W(R16-4)"],
  ["W(R16-5)", "W(R16-6)"],
  ["W(R16-7)", "W(R16-8)"],
];

export const SEMIFINAL_SLOTS: Array<[string, string]> = [
  ["W(QF-1)", "W(QF-2)"],
  ["W(QF-3)", "W(QF-4)"],
];

// ─────────────────────────────────────────────
// THIRD-PLACE RANKING
// ─────────────────────────────────────────────

/**
 * Given 12 third-place teams (one per group), rank them and return
 * the top 8 qualifiers. In Simple Mode the user provides explicit ranks;
 * this function validates and returns the resolved advancement status.
 */
export function resolveThirdPlaceQualifiers(
  teams: Array<{ teamId: string; rank: number }>,
): string[] {
  const sorted = [...teams].sort((a, b) => a.rank - b.rank);
  return sorted.slice(0, 8).map((t) => t.teamId);
}

/**
 * In Advanced Mode (future): rank third-place teams by:
 * 1. Points, 2. Goal difference, 3. Goals scored, 4. Group name (alphabetical)
 */
export function rankThirdPlaceByStats(
  teams: Array<{
    teamId: string;
    groupName: string;
    points: number;
    goalDiff: number;
    goalsFor: number;
  }>,
): string[] {
  const sorted = [...teams].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.groupName.localeCompare(b.groupName);
  });
  return sorted.slice(0, 8).map((t) => t.teamId);
}

// ─────────────────────────────────────────────
// BRACKET GENERATION
// ─────────────────────────────────────────────

/**
 * Build the initial bracket slots for a full tournament entry.
 * Returns match structures that the entry's knockout picks reference.
 */
export function buildBracketSlots(): BracketSlot[] {
  const slots: BracketSlot[] = [];
  let matchNumber = 37; // group stage = 48 matches (matches 1-36... actually 12 groups × 6 matches = 72 group matches)
  // Group stage: 12 groups × 6 matches = 72 matches (match numbers 1-72)
  // Knockout starts at match 73

  // Reset to actual structure: group matches 1-72, knockout 73-104
  matchNumber = 73;

  ROUND_OF_32_SLOTS.forEach(([home, away], i) => {
    slots.push({
      matchNumber: matchNumber++,
      round: MatchRound.ROUND_OF_32,
      homeSlotLabel: home,
      awaySlotLabel: away,
    });
  });

  ROUND_OF_16_SLOTS.forEach(([home, away]) => {
    slots.push({
      matchNumber: matchNumber++,
      round: MatchRound.ROUND_OF_16,
      homeSlotLabel: home,
      awaySlotLabel: away,
    });
  });

  QUARTERFINAL_SLOTS.forEach(([home, away]) => {
    slots.push({
      matchNumber: matchNumber++,
      round: MatchRound.QUARTERFINAL,
      homeSlotLabel: home,
      awaySlotLabel: away,
    });
  });

  SEMIFINAL_SLOTS.forEach(([home, away]) => {
    slots.push({
      matchNumber: matchNumber++,
      round: MatchRound.SEMIFINAL,
      homeSlotLabel: home,
      awaySlotLabel: away,
    });
  });

  // Third-place match
  slots.push({
    matchNumber: matchNumber++,
    round: MatchRound.THIRD_PLACE,
    homeSlotLabel: "L(SF-1)",
    awaySlotLabel: "L(SF-2)",
  });

  // Final
  slots.push({
    matchNumber: matchNumber++,
    round: MatchRound.FINAL,
    homeSlotLabel: "W(SF-1)",
    awaySlotLabel: "W(SF-2)",
  });

  return slots;
}

// ─────────────────────────────────────────────
// GROUP STANDINGS DERIVATION
// ─────────────────────────────────────────────

/**
 * From an entry's group predictions, extract the qualifying teams
 * for a given group (winner, runner-up, third-place, eliminated).
 */
export function deriveGroupQualifiers(prediction: {
  position1TeamId?: string | null;
  position2TeamId?: string | null;
  position3TeamId?: string | null;
  position4TeamId?: string | null;
}): {
  winner: string | null;
  runnerUp: string | null;
  third: string | null;
  fourth: string | null;
} {
  return {
    winner: prediction.position1TeamId ?? null,
    runnerUp: prediction.position2TeamId ?? null,
    third: prediction.position3TeamId ?? null,
    fourth: prediction.position4TeamId ?? null,
  };
}

/**
 * Given all group predictions for an entry, build the full qualifier map.
 * Returns a map of qualifier labels to team IDs.
 * e.g. { "1A": "team-id-1", "2A": "team-id-2", "3A": "team-id-3" }
 */
export function buildQualifierMap(
  groupPredictions: Array<{
    groupId: string;
    groupName: string;
    position1TeamId?: string | null;
    position2TeamId?: string | null;
    position3TeamId?: string | null;
    position4TeamId?: string | null;
  }>,
  thirdPlaceRankings: Array<{
    teamId: string;
    rank: number;
    groupName: string;
  }>,
): Record<string, string> {
  const map: Record<string, string> = {};

  for (const gp of groupPredictions) {
    const g = gp.groupName;
    if (gp.position1TeamId) map[`1${g}`] = gp.position1TeamId;
    if (gp.position2TeamId) map[`2${g}`] = gp.position2TeamId;
    if (gp.position3TeamId) map[`3${g}`] = gp.position3TeamId;
  }

  // Resolve 3rd-place qualifiers
  const qualifyingThirds = resolveThirdPlaceQualifiers(
    thirdPlaceRankings.map((t) => ({ teamId: t.teamId, rank: t.rank })),
  );

  qualifyingThirds.forEach((teamId, idx) => {
    map[`3rd-${idx + 1}`] = teamId;
  });

  return map;
}

// ─────────────────────────────────────────────
// DEPENDENT PICK INVALIDATION
// ─────────────────────────────────────────────

/**
 * When a user changes group standings, some knockout picks may reference
 * teams that are no longer in the bracket. This function returns the
 * set of match IDs whose picks should be cleared.
 *
 * Simple approach: if the picked team is no longer in the qualifier map,
 * the pick should be cleared. The caller clears those picks from the DB.
 */
export function findInvalidatedPicks(
  knockoutPicks: Array<{ matchId: string; pickedTeamId: string | null }>,
  validTeamIds: Set<string>,
): string[] {
  return knockoutPicks
    .filter(
      (pick) => pick.pickedTeamId && !validTeamIds.has(pick.pickedTeamId),
    )
    .map((pick) => pick.matchId);
}

// ─────────────────────────────────────────────
// SCORING ROUND POINTS MAP
// ─────────────────────────────────────────────

export const DEFAULT_SCORING = {
  correctGroupWinner: 8,
  correctGroupRunnerUp: 6,
  correctGroupThird: 4,
  exactGroupOrder: 10,
  correctThirdQualifier: 6,
  correctRoundOf32: 10,
  correctRoundOf16: 20,
  correctQuarterfinal: 40,
  correctSemifinal: 80,
  correctThirdPlace: 40,
  correctFinal: 120,
  championBonus: 100,
} as const;

export type ScoringConfig = typeof DEFAULT_SCORING;

export function getPointsForRound(
  round: MatchRound,
  scoring: ScoringConfig,
): number {
  switch (round) {
    case MatchRound.ROUND_OF_32:
      return scoring.correctRoundOf32;
    case MatchRound.ROUND_OF_16:
      return scoring.correctRoundOf16;
    case MatchRound.QUARTERFINAL:
      return scoring.correctQuarterfinal;
    case MatchRound.SEMIFINAL:
      return scoring.correctSemifinal;
    case MatchRound.THIRD_PLACE:
      return scoring.correctThirdPlace;
    case MatchRound.FINAL:
      return scoring.correctFinal;
    default:
      return 0;
  }
}
