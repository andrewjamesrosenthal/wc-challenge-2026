import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const tournamentId = searchParams.get("tournamentId");
  const poolId = searchParams.get("poolId");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "50"), 100);
  const offset = (page - 1) * limit;

  if (!tournamentId) {
    return NextResponse.json({ error: "tournamentId required" }, { status: 400 });
  }

  if (poolId) {
    // Pool leaderboard
    const poolEntries = await prisma.poolEntry.findMany({
      where: { poolId },
      include: {
        entry: {
          include: {
            user: { select: { id: true, name: true, image: true } },
            knockoutPicks: {
              where: { match: { round: "FINAL" } },
              include: { match: true },
            },
          },
        },
      },
      orderBy: { poolRank: "asc" },
      skip: offset,
      take: limit,
    });

    const total = await prisma.poolEntry.count({ where: { poolId } });

    return NextResponse.json({
      entries: poolEntries.map((pe, idx) => ({
        rank: offset + idx + 1,
        poolRank: pe.poolRank,
        userId: pe.entry.userId,
        userName: pe.entry.user.name ?? "Anonymous",
        userImage: pe.entry.user.image,
        entryId: pe.entry.id,
        entryName: pe.entry.name,
        totalScore: pe.entry.totalScore,
        correctPicks: pe.entry.correctPicks,
        maxPossible: pe.entry.maxPossible,
        poolScore: pe.poolScore,
        championPick: pe.entry.knockoutPicks[0]
          ? {
              matchId: pe.entry.knockoutPicks[0].matchId,
              pickedTeamId: pe.entry.knockoutPicks[0].pickedTeamId,
            }
          : null,
      })),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  }

  // Global leaderboard
  const entries = await prisma.entry.findMany({
    where: { tournamentId, deletedAt: null, status: { not: "DRAFT" } },
    include: {
      user: { select: { id: true, name: true, image: true } },
      knockoutPicks: {
        where: { match: { round: "FINAL" } },
        include: { match: { include: { homeTeam: true, awayTeam: true } } },
      },
    },
    orderBy: [{ totalScore: "desc" }, { correctPicks: "desc" }],
    skip: offset,
    take: limit,
  });

  const total = await prisma.entry.count({
    where: { tournamentId, deletedAt: null, status: { not: "DRAFT" } },
  });

  return NextResponse.json({
    entries: entries.map((e, idx) => ({
      rank: offset + idx + 1,
      userId: e.userId,
      userName: e.user.name ?? "Anonymous",
      userImage: e.user.image,
      entryId: e.id,
      entryName: e.name,
      totalScore: e.totalScore,
      correctPicks: e.correctPicks,
      maxPossible: e.maxPossible,
      championPick: e.knockoutPicks[0]?.pickedTeamId ?? null,
    })),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}
