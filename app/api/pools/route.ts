import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";
import { generateSlug } from "@/lib/utils";

const createPoolSchema = z.object({
  tournamentId: z.string(),
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  isPublic: z.boolean().default(false),
  maxEntriesPerUser: z.number().int().min(1).max(5).default(1),
  allowLateEntries: z.boolean().default(false),
  lockType: z
    .enum(["TOURNAMENT_START", "GROUP_STAGE_START", "PER_MATCH", "PER_STAGE"])
    .default("TOURNAMENT_START"),
  scoringRules: z
    .object({
      correctGroupWinner: z.number().default(8),
      correctGroupRunnerUp: z.number().default(6),
      correctGroupThird: z.number().default(4),
      exactGroupOrder: z.number().default(10),
      correctThirdQualifier: z.number().default(6),
      correctRoundOf32: z.number().default(10),
      correctRoundOf16: z.number().default(20),
      correctQuarterfinal: z.number().default(40),
      correctSemifinal: z.number().default(80),
      correctThirdPlace: z.number().default(40),
      correctFinal: z.number().default(120),
      championBonus: z.number().default(100),
    })
    .optional(),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const isPublic = searchParams.get("public") === "true";
  const tournamentId = searchParams.get("tournamentId");

  const where: Record<string, unknown> = { deletedAt: null };
  if (isPublic) where.isPublic = true;
  if (tournamentId) where.tournamentId = tournamentId;

  const pools = await prisma.pool.findMany({
    where,
    include: {
      owner: { select: { name: true, image: true } },
      _count: { select: { memberships: true, poolEntries: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return NextResponse.json(pools);
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createPoolSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid input", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { tournamentId, name, description, isPublic, maxEntriesPerUser, allowLateEntries, lockType, scoringRules } =
    parsed.data;

  let slug = generateSlug(name);
  // Ensure unique slug
  const existing = await prisma.pool.findFirst({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now()}`;

  const pool = await prisma.$transaction(async (tx) => {
    const p = await tx.pool.create({
      data: {
        tournamentId,
        ownerId: session.user.id,
        name,
        description,
        isPublic,
        slug,
        maxEntriesPerUser,
        allowLateEntries,
        lockType,
      },
    });

    // Add owner as OWNER member
    await tx.poolMembership.create({
      data: { poolId: p.id, userId: session.user.id, role: "OWNER" },
    });

    // Create scoring rules
    if (scoringRules) {
      await tx.scoringRuleSet.create({
        data: { poolId: p.id, ...scoringRules },
      });
    }

    return p;
  });

  return NextResponse.json(pool, { status: 201 });
}
