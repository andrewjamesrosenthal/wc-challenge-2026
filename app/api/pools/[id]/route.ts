import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const { id } = await params;

  const pool = await prisma.pool.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: {
      owner: { select: { id: true, name: true, image: true } },
      tournament: { select: { name: true, slug: true, status: true } },
      memberships: {
        include: { user: { select: { id: true, name: true, image: true } } },
        orderBy: { joinedAt: "asc" },
      },
      poolEntries: {
        include: {
          entry: {
            select: {
              id: true,
              name: true,
              totalScore: true,
              correctPicks: true,
              maxPossible: true,
              status: true,
              user: { select: { id: true, name: true, image: true } },
              knockoutPicks: {
                where: { match: { round: "FINAL" } },
                include: { match: { include: { homeTeam: true, awayTeam: true } } },
              },
            },
          },
        },
        orderBy: { poolRank: "asc" },
      },
      scoringRules: true,
    },
  });

  if (!pool) {
    return NextResponse.json({ error: "Pool not found" }, { status: 404 });
  }

  // Private pools: only show to members
  if (!pool.isPublic && session?.user) {
    const isMember = pool.memberships.some(
      (m) => m.userId === session.user.id,
    );
    if (!isMember && !session.user.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (!pool.isPublic) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(pool);
}
