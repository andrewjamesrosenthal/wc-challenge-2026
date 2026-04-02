import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { scoreTournament } from "@/lib/scoring-engine";

const groupResultSchema = z.object({
  tournamentId: z.string(),
  groupId: z.string(),
  standings: z.array(
    z.object({
      teamId: z.string(),
      position: z.number().int().min(1).max(4),
      points: z.number().int().nonnegative().optional(),
      goalsFor: z.number().int().nonnegative().optional(),
      goalsAgainst: z.number().int().nonnegative().optional(),
      goalDiff: z.number().int().optional(),
    }),
  ),
});

const knockoutResultSchema = z.object({
  matchId: z.string(),
  homeScore: z.number().int().nonnegative(),
  awayScore: z.number().int().nonnegative(),
  homePenalties: z.number().int().nonnegative().optional(),
  awayPenalties: z.number().int().nonnegative().optional(),
  winnerId: z.string(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { type } = body;

  if (type === "group") {
    const parsed = groupResultSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { tournamentId, groupId, standings } = parsed.data;

    await prisma.$transaction(async (tx) => {
      for (const s of standings) {
        await tx.groupTeam.updateMany({
          where: { groupId, teamId: s.teamId },
          data: {
            officialPosition: s.position,
            officialPoints: s.points,
            officialGoalsFor: s.goalsFor,
            officialGoalsAgainst: s.goalsAgainst,
            officialGoalDiff: s.goalDiff,
            isEliminated: s.position > 2,
            advancedAs:
              s.position === 1
                ? "WINNER"
                : s.position === 2
                  ? "RUNNER_UP"
                  : s.position === 3
                    ? "THIRD"
                    : "ELIMINATED",
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "SET_GROUP_RESULTS",
          entityType: "Group",
          entityId: groupId,
          newValue: { standings },
        },
      });
    });

    // Trigger rescoring
    await scoreTournament(tournamentId);

    return NextResponse.json({ success: true });
  }

  if (type === "knockout") {
    const parsed = knockoutResultSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const { matchId, homeScore, awayScore, homePenalties, awayPenalties, winnerId } =
      parsed.data;

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { tournament: true },
    });

    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.match.update({
        where: { id: matchId },
        data: {
          homeScore,
          awayScore,
          homePenalties,
          awayPenalties,
          winnerId,
          status: "COMPLETED",
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.user.id,
          action: "SET_MATCH_RESULT",
          entityType: "Match",
          entityId: matchId,
          newValue: { homeScore, awayScore, winnerId },
        },
      });
    });

    await scoreTournament(match.tournamentId);

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown type" }, { status: 400 });
}
