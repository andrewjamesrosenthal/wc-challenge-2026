import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const updateEntrySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  tiebreakerFinalScore: z.string().optional(),
  tiebreakerTotalGoals: z.number().int().nonnegative().optional(),
  groupPredictions: z
    .array(
      z.object({
        groupId: z.string(),
        position1TeamId: z.string().nullable().optional(),
        position2TeamId: z.string().nullable().optional(),
        position3TeamId: z.string().nullable().optional(),
        position4TeamId: z.string().nullable().optional(),
      }),
    )
    .optional(),
  thirdPlaceRankings: z
    .array(z.object({ teamId: z.string(), rank: z.number().int().min(1).max(12) }))
    .optional(),
  knockoutPicks: z
    .array(
      z.object({ matchId: z.string(), pickedTeamId: z.string().nullable() }),
    )
    .optional(),
  submit: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const entry = await prisma.entry.findUnique({
    where: { id, deletedAt: null },
    include: {
      tournament: {
        include: {
          groups: {
            include: {
              groupTeams: { include: { team: true } },
            },
            orderBy: { name: "asc" },
          },
          matches: {
            where: { round: { not: "GROUP" } },
            include: { homeTeam: true, awayTeam: true },
            orderBy: { matchNumber: "asc" },
          },
        },
      },
      groupPredictions: true,
      thirdPlaceRankings: { orderBy: { rank: "asc" } },
      knockoutPicks: {
        include: { match: { include: { homeTeam: true, awayTeam: true } } },
        orderBy: { match: { matchNumber: "asc" } },
      },
      poolEntries: {
        include: { pool: { select: { id: true, name: true, slug: true } } },
      },
    },
  });

  if (!entry) {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }

  // Only the owner can see their entry (or admins)
  if (entry.userId !== session.user.id && !session.user.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(entry);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const entry = await prisma.entry.findUnique({
    where: { id, deletedAt: null },
    include: { knockoutPicks: true },
  });

  if (!entry) {
    return NextResponse.json({ error: "Entry not found" }, { status: 404 });
  }

  if (entry.userId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (entry.isLocked) {
    return NextResponse.json({ error: "Entry is locked" }, { status: 409 });
  }

  const body = await req.json();
  const parsed = updateEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const {
    name,
    tiebreakerFinalScore,
    tiebreakerTotalGoals,
    groupPredictions,
    thirdPlaceRankings,
    knockoutPicks,
    submit,
  } = parsed.data;

  await prisma.$transaction(async (tx) => {
    // Update entry metadata
    await tx.entry.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(tiebreakerFinalScore !== undefined ? { tiebreakerFinalScore } : {}),
        ...(tiebreakerTotalGoals !== undefined ? { tiebreakerTotalGoals } : {}),
        ...(submit ? { status: "SUBMITTED", submittedAt: new Date() } : {}),
      },
    });

    // Upsert group predictions
    if (groupPredictions) {
      for (const gp of groupPredictions) {
        await tx.entryGroupPrediction.upsert({
          where: { entryId_groupId: { entryId: id, groupId: gp.groupId } },
          create: {
            entryId: id,
            groupId: gp.groupId,
            position1TeamId: gp.position1TeamId,
            position2TeamId: gp.position2TeamId,
            position3TeamId: gp.position3TeamId,
            position4TeamId: gp.position4TeamId,
          },
          update: {
            position1TeamId: gp.position1TeamId,
            position2TeamId: gp.position2TeamId,
            position3TeamId: gp.position3TeamId,
            position4TeamId: gp.position4TeamId,
          },
        });
      }
    }

    // Replace third-place rankings
    if (thirdPlaceRankings) {
      await tx.entryThirdPlaceRanking.deleteMany({ where: { entryId: id } });
      if (thirdPlaceRankings.length > 0) {
        await tx.entryThirdPlaceRanking.createMany({
          data: thirdPlaceRankings.map((r) => ({
            entryId: id,
            teamId: r.teamId,
            rank: r.rank,
          })),
        });
      }
    }

    // Upsert knockout picks
    if (knockoutPicks) {
      for (const pick of knockoutPicks) {
        await tx.entryKnockoutPick.upsert({
          where: { entryId_matchId: { entryId: id, matchId: pick.matchId } },
          create: {
            entryId: id,
            matchId: pick.matchId,
            pickedTeamId: pick.pickedTeamId,
          },
          update: {
            pickedTeamId: pick.pickedTeamId,
            // Reset scoring when pick changes
            isCorrect: null,
            pointsEarned: 0,
          },
        });
      }
    }
  });

  const updated = await prisma.entry.findUnique({
    where: { id },
    include: {
      groupPredictions: true,
      thirdPlaceRankings: { orderBy: { rank: "asc" } },
      knockoutPicks: { orderBy: { match: { matchNumber: "asc" } } },
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const entry = await prisma.entry.findUnique({ where: { id } });
  if (!entry) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (entry.userId !== session.user.id && !session.user.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.entry.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  return NextResponse.json({ success: true });
}
