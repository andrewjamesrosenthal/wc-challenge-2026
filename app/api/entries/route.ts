import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const createEntrySchema = z.object({
  tournamentId: z.string(),
  name: z.string().min(1).max(100),
  tiebreakerFinalScore: z.string().optional(),
  tiebreakerTotalGoals: z.number().int().nonnegative().optional(),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const tournamentId = searchParams.get("tournamentId");

  const entries = await prisma.entry.findMany({
    where: {
      userId: session.user.id,
      deletedAt: null,
      ...(tournamentId ? { tournamentId } : {}),
    },
    include: {
      tournament: { select: { name: true, slug: true, status: true } },
      poolEntries: {
        include: { pool: { select: { name: true, slug: true } } },
      },
      _count: { select: { groupPredictions: true, knockoutPicks: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(entries);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { tournamentId, name, tiebreakerFinalScore, tiebreakerTotalGoals } =
    parsed.data;

  // Verify tournament exists
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId, deletedAt: null },
  });
  if (!tournament) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }

  const entry = await prisma.entry.create({
    data: {
      tournamentId,
      userId: session.user.id,
      name,
      tiebreakerFinalScore,
      tiebreakerTotalGoals,
    },
  });

  return NextResponse.json(entry, { status: 201 });
}
