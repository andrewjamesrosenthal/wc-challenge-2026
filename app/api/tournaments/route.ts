import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const tournaments = await prisma.tournament.findMany({
    where: { deletedAt: null },
    orderBy: { year: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      year: true,
      status: true,
      hostCountry: true,
      logoUrl: true,
      groupStageStartsAt: true,
      knockoutStartsAt: true,
      finalAt: true,
      _count: { select: { entries: true, pools: true } },
    },
  });

  return NextResponse.json(tournaments);
}
