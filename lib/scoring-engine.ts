/**
 * Scoring Engine
 * Scores an entry against official results and returns updated scores.
 * All scoring is server-side — never trust client.
 */

import { prisma } from "./db";
import {
  DEFAULT_SCORING,
  type ScoringConfig,
  getPointsForRound,
} from "./tournament-logic";
import { MatchRound } from "@prisma/client";

// ─────────────────────────────────────────────
// SCORE A SINGLE ENTRY
// ─────────────────────────────────────────────

export async function scoreEntry(
  entryId: string,
  scoringConfig?: ScoringConfig,
): Promise<{ totalScore: number; correctPicks: number; maxPossible: number }> {
  const scoring = scoringConfig ?? DEFAULT_SCORING;

  const entry = await prisma.entry.findUniqueOrThrow({
    where: { id: entryId },
    include: {
      groupPredictions: true,
      thirdPlaceRankings: true,
      knockoutPicks: {
        include: { match: true },
      },
      tournament: {
        include: {
          groups: { include: { groupTeams: true } },
          matches: { where: { status: "COMPLETED" } },
        },
      },
    },
  });

  let totalScore = 0;
  let correctPicks = 0;

  // ── Score group predictions ──────────────────
  for (const gp of entry.groupPredictions) {
    const group = entry.tournament.groups.find((g) => g.id === gp.groupId);
    if (!group) continue;

    const officialStandings = group.groupTeams
      .filter((gt) => gt.officialPosition !== null)
      .sort((a, b) => (a.officialPosition ?? 99) - (b.officialPosition ?? 99));

    if (officialStandings.length < 4) continue; // not yet finalized

    const officialWinner = officialStandings[0]?.teamId;
    const officialRunnerUp = officialStandings[1]?.teamId;
    const officialThird = officialStandings[2]?.teamId;

    let groupScore = 0;

    if (gp.position1TeamId && gp.position1TeamId === officialWinner) {
      groupScore += scoring.correctGroupWinner;
      correctPicks++;
    }
    if (gp.position2TeamId && gp.position2TeamId === officialRunnerUp) {
      groupScore += scoring.correctGroupRunnerUp;
      correctPicks++;
    }
    if (gp.position3TeamId && gp.position3TeamId === officialThird) {
      groupScore += scoring.correctGroupThird;
      correctPicks++;
    }

    // Bonus for exact group order
    if (
      gp.position1TeamId === officialWinner &&
      gp.position2TeamId === officialRunnerUp &&
      gp.position3TeamId === officialThird &&
      gp.position4TeamId === officialStandings[3]?.teamId
    ) {
      groupScore += scoring.exactGroupOrder;
    }

    totalScore += groupScore;

    await prisma.entryGroupPrediction.update({
      where: { id: gp.id },
      data: { score: groupScore, isScored: true },
    });
  }

  // ── Score third-place qualifiers ─────────────
  // Determine official 8 third-place qualifiers
  const officialThirds = entry.tournament.groups
    .map((g) => {
      const third = g.groupTeams.find((gt) => gt.officialPosition === 3);
      return third
        ? {
            teamId: third.teamId,
            points: third.officialPoints ?? 0,
            goalDiff: third.officialGoalDiff ?? 0,
            goalsFor: third.officialGoalsFor ?? 0,
            groupName: g.name,
          }
        : null;
    })
    .filter(Boolean) as Array<{
    teamId: string;
    points: number;
    goalDiff: number;
    goalsFor: number;
    groupName: string;
  }>;

  if (officialThirds.length === 12) {
    // All groups have finalized third-place teams
    const officialQualifiers = new Set(
      rankThirdPlaceByStats(officialThirds).slice(0, 8),
    );

    const userQualifiers = entry.thirdPlaceRankings
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 8)
      .map((t) => t.teamId);

    for (const teamId of userQualifiers) {
      if (officialQualifiers.has(teamId)) {
        totalScore += scoring.correctThirdQualifier;
        correctPicks++;
      }
    }
  }

  // ── Score knockout picks ─────────────────────
  const knockoutPickUpdates: Array<{
    id: string;
    isCorrect: boolean;
    pointsEarned: number;
  }> = [];

  for (const pick of entry.knockoutPicks) {
    const match = pick.match;
    if (match.status !== "COMPLETED" || !match.winnerId) continue;

    const isCorrect = pick.pickedTeamId === match.winnerId;
    const points = isCorrect ? getPointsForRound(match.round, scoring) : 0;

    // Champion bonus: if this is the final and prediction is correct
    const bonusPoints =
      isCorrect && match.round === MatchRound.FINAL
        ? scoring.championBonus
        : 0;

    const totalPoints = points + bonusPoints;

    if (isCorrect) correctPicks++;
    totalScore += totalPoints;

    knockoutPickUpdates.push({
      id: pick.id,
      isCorrect,
      pointsEarned: totalPoints,
    });
  }

  // Batch update knockout picks
  await prisma.$transaction(
    knockoutPickUpdates.map((u) =>
      prisma.entryKnockoutPick.update({
        where: { id: u.id },
        data: { isCorrect: u.isCorrect, pointsEarned: u.pointsEarned },
      }),
    ),
  );

  // ── Compute max possible ─────────────────────
  const maxPossible = computeMaxPossible(scoring);

  // ── Persist entry scores ─────────────────────
  await prisma.entry.update({
    where: { id: entryId },
    data: {
      totalScore,
      correctPicks,
      maxPossible,
      lastScoredAt: new Date(),
    },
  });

  return { totalScore, correctPicks, maxPossible };
}

// ─────────────────────────────────────────────
// SCORE ALL ENTRIES FOR A TOURNAMENT
// ─────────────────────────────────────────────

export async function scoreTournament(
  tournamentId: string,
  scoringConfig?: ScoringConfig,
): Promise<{ scored: number; errors: string[] }> {
  const entries = await prisma.entry.findMany({
    where: { tournamentId, deletedAt: null },
    select: { id: true },
  });

  const errors: string[] = [];
  let scored = 0;

  for (const entry of entries) {
    try {
      await scoreEntry(entry.id, scoringConfig);
      scored++;
    } catch (err) {
      errors.push(
        `Entry ${entry.id}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  // Update pool rankings
  await updatePoolRankings(tournamentId);

  return { scored, errors };
}

// ─────────────────────────────────────────────
// UPDATE POOL RANKINGS
// ─────────────────────────────────────────────

export async function updatePoolRankings(tournamentId: string): Promise<void> {
  const pools = await prisma.pool.findMany({
    where: { tournamentId, deletedAt: null },
    include: {
      poolEntries: {
        include: { entry: { select: { id: true, totalScore: true } } },
      },
    },
  });

  for (const pool of pools) {
    const sorted = [...pool.poolEntries].sort(
      (a, b) => (b.entry.totalScore ?? 0) - (a.entry.totalScore ?? 0),
    );

    await prisma.$transaction(
      sorted.map((pe, idx) =>
        prisma.poolEntry.update({
          where: { id: pe.id },
          data: {
            poolScore: pe.entry.totalScore ?? 0,
            poolRank: idx + 1,
          },
        }),
      ),
    );
  }
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function rankThirdPlaceByStats(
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
  return sorted.map((t) => t.teamId);
}

function computeMaxPossible(scoring: ScoringConfig): number {
  // 12 groups × (winner + runner-up + third + exact bonus)
  const groupPoints =
    12 *
    (scoring.correctGroupWinner +
      scoring.correctGroupRunnerUp +
      scoring.correctGroupThird +
      scoring.exactGroupOrder);

  // 8 third-place qualifiers
  const thirdPoints = 8 * scoring.correctThirdQualifier;

  // Knockout rounds
  const knockoutPoints =
    16 * scoring.correctRoundOf32 +
    8 * scoring.correctRoundOf16 +
    4 * scoring.correctQuarterfinal +
    2 * scoring.correctSemifinal +
    1 * scoring.correctThirdPlace +
    1 * scoring.correctFinal +
    scoring.championBonus;

  return groupPoints + thirdPoints + knockoutPoints;
}
