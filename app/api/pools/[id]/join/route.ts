import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const joinSchema = z.object({
  inviteCode: z.string().optional(),
  entryId: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = joinSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const pool = await prisma.pool.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    include: {
      memberships: true,
      poolEntries: { where: { userId: session.user.id } },
    },
  });

  if (!pool) {
    return NextResponse.json({ error: "Pool not found" }, { status: 404 });
  }

  // Verify invite code for private pools
  if (!pool.isPublic) {
    if (!parsed.data.inviteCode || parsed.data.inviteCode !== pool.inviteCode) {
      return NextResponse.json({ error: "Invalid invite code" }, { status: 403 });
    }
  }

  // Check if already a member
  const alreadyMember = pool.memberships.some(
    (m) => m.userId === session.user.id,
  );

  await prisma.$transaction(async (tx) => {
    if (!alreadyMember) {
      await tx.poolMembership.create({
        data: { poolId: pool.id, userId: session.user.id, role: "MEMBER" },
      });
    }

    // Optionally add an entry to the pool
    if (parsed.data.entryId) {
      const entry = await tx.entry.findUnique({
        where: { id: parsed.data.entryId, userId: session.user.id },
      });

      if (!entry) throw new Error("Entry not found");

      // Check max entries
      const existingEntries = await tx.poolEntry.count({
        where: { poolId: pool.id, userId: session.user.id },
      });

      if (existingEntries >= pool.maxEntriesPerUser) {
        throw new Error("Max entries reached for this pool");
      }

      await tx.poolEntry.upsert({
        where: { poolId_entryId: { poolId: pool.id, entryId: entry.id } },
        create: { poolId: pool.id, entryId: entry.id, userId: session.user.id },
        update: {},
      });
    }
  });

  return NextResponse.json({ success: true });
}
