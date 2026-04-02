import { prisma } from "@/lib/db";
import { auth } from "@/auth";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { Trophy } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}

export default async function GlobalLeaderboardPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1"));
  const limit = 50;
  const offset = (page - 1) * limit;

  const session = await auth();

  const tournament = await prisma.tournament.findFirst({
    where: { OR: [{ id }, { slug: id }], deletedAt: null },
    select: { id: true, name: true, slug: true },
  });

  if (!tournament) notFound();

  const [entries, total] = await Promise.all([
    prisma.entry.findMany({
      where: { tournamentId: tournament.id, deletedAt: null, status: { not: "DRAFT" } },
      include: {
        user: { select: { id: true, name: true, image: true } },
      },
      orderBy: [{ totalScore: "desc" }, { correctPicks: "desc" }],
      skip: offset,
      take: limit,
    }),
    prisma.entry.count({
      where: { tournamentId: tournament.id, deletedAt: null, status: { not: "DRAFT" } },
    }),
  ]);

  const rows = entries.map((e, idx) => ({
    rank: offset + idx + 1,
    userId: e.userId,
    userName: e.user.name ?? "Anonymous",
    userImage: e.user.image,
    entryId: e.id,
    entryName: e.name,
    totalScore: e.totalScore,
    correctPicks: e.correctPicks,
    maxPossible: e.maxPossible,
  }));

  const pages = Math.ceil(total / limit);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8 w-full">
        <div className="flex items-center gap-2 mb-8">
          <Trophy className="w-6 h-6 text-emerald-600" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Global Leaderboard</h1>
            <p className="text-slate-500 text-sm">{tournament.name} · {total} entries</p>
          </div>
        </div>

        <LeaderboardTable
          rows={rows}
          currentUserId={session?.user?.id}
        />

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            {Array.from({ length: Math.min(pages, 10) }, (_, i) => (
              <a
                key={i + 1}
                href={`?page=${i + 1}`}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  page === i + 1
                    ? "bg-emerald-600 text-white"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {i + 1}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
