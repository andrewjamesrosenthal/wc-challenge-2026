import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Navbar } from "@/components/layout/Navbar";
import { LeaderboardTable } from "@/components/leaderboard/LeaderboardTable";
import { Users, Copy, Crown, Globe, Lock } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function PoolPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();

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

  if (!pool) notFound();

  const isMember = session?.user
    ? pool.memberships.some((m) => m.userId === session.user.id)
    : false;

  const isOwner = session?.user?.id === pool.ownerId;

  const leaderboardRows = pool.poolEntries.map((pe, idx) => ({
    rank: pe.poolRank ?? idx + 1,
    userId: pe.entry.user.id,
    userName: pe.entry.user.name ?? "Anonymous",
    userImage: pe.entry.user.image,
    entryId: pe.entry.id,
    entryName: pe.entry.name,
    totalScore: pe.entry.totalScore,
    correctPicks: pe.entry.correctPicks,
    maxPossible: pe.entry.maxPossible,
  }));

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        {/* Pool Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-slate-900">{pool.name}</h1>
                <Badge variant={pool.isPublic ? "default" : "secondary"}>
                  {pool.isPublic ? <Globe className="w-3 h-3 mr-1" /> : <Lock className="w-3 h-3 mr-1" />}
                  {pool.isPublic ? "Public" : "Private"}
                </Badge>
              </div>
              {pool.description && (
                <p className="text-slate-600 mb-2">{pool.description}</p>
              )}
              <div className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  {pool.owner.name}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {pool.memberships.length} members
                </span>
                <span>{pool.poolEntries.length} entries</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 items-end">
              {session && !isMember && (
                <Link href={`/pool/join?code=${pool.inviteCode}`}>
                  <Button>Join Pool</Button>
                </Link>
              )}
              {isMember && (
                <div className="flex flex-col gap-2 items-end">
                  <div className="flex items-center gap-2 bg-slate-100 rounded-lg px-3 py-2">
                    <span className="text-xs text-slate-500">Invite Code:</span>
                    <span className="font-mono text-sm font-bold">{pool.inviteCode.slice(0, 8)}</span>
                    <button
                      className="text-slate-400 hover:text-slate-700"
                      title="Copy invite code"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  {isOwner && (
                    <Link href={`/pool/${pool.slug}/settings`}>
                      <Button variant="outline" size="sm">Pool Settings</Button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="leaderboard">
          <TabsList>
            <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
            <TabsTrigger value="members">Members ({pool.memberships.length})</TabsTrigger>
            {pool.scoringRules && (
              <TabsTrigger value="scoring">Scoring</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="leaderboard" className="mt-6">
            {pool.poolEntries.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <p className="text-slate-500">No entries in this pool yet.</p>
                  {isMember && (
                    <Link href="/entry/new" className="mt-4 inline-block">
                      <Button size="sm">Create Entry</Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            ) : (
              <LeaderboardTable
                rows={leaderboardRows}
                currentUserId={session?.user?.id}
                entryLinkPrefix="/entry"
              />
            )}
          </TabsContent>

          <TabsContent value="members" className="mt-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {pool.memberships.map((m) => (
                <Card key={m.id}>
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center font-bold text-emerald-700 flex-shrink-0">
                      {m.user.name?.[0]?.toUpperCase() ?? "?"}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{m.user.name ?? "Anonymous"}</p>
                      <Badge variant={m.role === "OWNER" ? "default" : "secondary"} className="text-xs mt-0.5">
                        {m.role}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {pool.scoringRules && (
            <TabsContent value="scoring" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Scoring Rules</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      ["Correct Group Winner", pool.scoringRules.correctGroupWinner],
                      ["Correct Group Runner-up", pool.scoringRules.correctGroupRunnerUp],
                      ["Correct 3rd Place", pool.scoringRules.correctGroupThird],
                      ["Exact Group Order", pool.scoringRules.exactGroupOrder],
                      ["3rd-Place Qualifier", pool.scoringRules.correctThirdQualifier],
                      ["Round of 32 Winner", pool.scoringRules.correctRoundOf32],
                      ["Round of 16 Winner", pool.scoringRules.correctRoundOf16],
                      ["Quarterfinal Winner", pool.scoringRules.correctQuarterfinal],
                      ["Semifinal Winner", pool.scoringRules.correctSemifinal],
                      ["Third-Place Winner", pool.scoringRules.correctThirdPlace],
                      ["Final Winner", pool.scoringRules.correctFinal],
                      ["Champion Bonus", pool.scoringRules.championBonus],
                    ].map(([label, pts]) => (
                      <div key={label as string} className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="text-sm text-slate-700">{label}</span>
                        <span className="font-bold text-emerald-700">+{pts} pts</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
