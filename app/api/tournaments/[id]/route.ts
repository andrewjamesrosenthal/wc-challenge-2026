import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const tournament = await prisma.tournament.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: {
      groups: {
        include: {
          groupTeams: {
            include: { team: true },
            orderBy: { officialPosition: "asc" },
          },
          matches: {
            where: { round: "GROUP" },
            include: { homeTeam: true, awayTeam: true },
            orderBy: { matchNumber: "asc" },
          },
        },
        orderBy: { name: "asc" },
      },
      matches: {
        where: { round: { not: "GROUP" } },
        include: { homeTeam: true, awayTeam: true },
        orderBy: { matchNumber: "asc" },
      },
    },
  });

  if (!tournament) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }

  return NextResponse.json(tournament);
}
