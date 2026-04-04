import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Trophy, Users, Star, ArrowRight } from "lucide-react";
import { formatScore } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();

  const [entries, memberships, tournament] = await Promise.all([
    session?.user ? prisma.entry.findMany({
      where: { userId: session.user.id, deletedAt: null },
      include: {
        tournament: { select: { name: true, slug: true, status: true } },
        poolEntries: { include: { pool: { select: { name: true, slug: true } } } },
      },
      orderBy: { updatedAt: "desc" },
    }).catch(() => []) : Promise.resolve([]),
    session?.user ? prisma.poolMembership.findMany({
      where: { userId: session.user.id },
      include: {
        pool: {
          include: {
            _count: { select: { memberships: true, poolEntries: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    }).catch(() => []) : Promise.resolve([]),
    prisma.tournament.findFirst({
      where: { slug: "world-cup-2026", deletedAt: null },
      select: { id: true, name: true, slug: true, status: true, groupStageStartsAt: true },
    }).catch(() => null),
  ]);

  const activeEntries = entries.filter((e) => !e.deletedAt);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {session?.user
              ? `Welcome back, ${session.user.name?.split(" ")[0] ?? "Player"}!`
              : "World Cup Challenge 2026"}
          </h1>
          <p className="text-slate-500 mt-1">2026 FIFA World Cup Challenge</p>
        </div>
        {session?.user && tournament && (
          <Link href={`/entry/new?tournamentId=${tournament.id}`}>
            <Button>
              <Plus className="w-4 h-4" />
              New Entry
            </Button>
          </Link>
        )}
        {!session?.user && (
          <div className="flex gap-2">
            <Link href="/login"><Button variant="outline">Sign In</Button></Link>
            <Link href="/register"><Button>Get Started Free</Button></Link>
          </div>
        )}
      </div>

      {/* Tournament banner */}
      {tournament && (
        <div className="mb-8 rounded-xl bg-gradient-to-r from-sky-500 via-blue-500 to-sky-500 p-6 text-white shadow-lg shadow-blue-200/30">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-5 h-5 text-white" />
                <span className="text-white/90 font-semibold text-sm uppercase tracking-wide">
                  {tournament.status === "UPCOMING" ? "Coming Soon" : tournament.status}
                </span>
              </div>
              <h2 className="text-xl font-bold">{tournament.name}</h2>
              {tournament.groupStageStartsAt && (
                <p className="text-white/80 text-sm mt-1">
                  Group stage begins:{" "}
                  {new Date(tournament.groupStageStartsAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              )}
            </div>
            <Link href={`/tournament/${tournament.slug}`}>
              <Button variant="outline" className="bg-white/20 border-white/40 text-white hover:bg-white/30 backdrop-blur-sm">
                View Tournament
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* My Entries */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">My Entries</h2>
            {session?.user && tournament && (
              <Link href={`/entry/new?tournamentId=${tournament.id}`} className="text-sm text-amber-600 hover:text-amber-700 hover:underline">
                + New Entry
              </Link>
            )}
          </div>

          {!session?.user ? (
            <Card>
              <CardContent className="text-center py-12">
                <Star className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <h3 className="font-semibold text-slate-700 mb-2">Sign in to see your entries</h3>
                <p className="text-slate-500 text-sm mb-6">
                  Create an account to make your 2026 World Cup predictions.
                </p>
                <div className="flex gap-2 justify-center">
                  <Link href="/login"><Button variant="outline">Sign In</Button></Link>
                  <Link href="/register"><Button>Get Started Free</Button></Link>
                </div>
              </CardContent>
            </Card>
          ) : activeEntries.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Star className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <h3 className="font-semibold text-slate-700 mb-2">No entries yet</h3>
                <p className="text-slate-500 text-sm mb-6">
                  Make your 2026 World Cup predictions and compete against the world.
                </p>
                {tournament && (
                  <Link href={`/entry/new?tournamentId=${tournament.id}`}>
                    <Button>Make Your Picks</Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {activeEntries.map((entry) => (
                <Card key={entry.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Link
                            href={`/entry/${entry.id}`}
                            className="font-semibold text-slate-900 hover:text-amber-700 truncate"
                          >
                            {entry.name}
                          </Link>
                          <Badge
                            variant={
                              entry.status === "LOCKED"
                                ? "locked"
                                : entry.status === "SUBMITTED"
                                  ? "default"
                                  : "secondary"
                            }
                          >
                            {entry.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {entry.tournament.name}
                        </p>
                        {entry.poolEntries.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {entry.poolEntries.map((pe) => (
                              <Link key={pe.pool.slug} href={`/pool/${pe.pool.slug}`}>
                                <Badge variant="secondary" className="text-xs cursor-pointer hover:bg-slate-200">
                                  {pe.pool.name}
                                </Badge>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-right ml-4 flex-shrink-0">
                        <p className="text-2xl font-black text-slate-900">
                          {formatScore(entry.totalScore)}
                        </p>
                        <p className="text-xs text-slate-500">points</p>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Link href={`/entry/${entry.id}`}>
                        <Button variant="outline" size="sm">View</Button>
                      </Link>
                      {entry.status !== "LOCKED" && (
                        <Link href={`/entry/${entry.id}/edit`}>
                          <Button size="sm" variant="secondary">Edit Picks</Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* My Pools */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">My Pools</h2>
            {session?.user && (
              <Link href="/pool/new" className="text-sm text-amber-600 hover:text-amber-700 hover:underline">
                + Create Pool
              </Link>
            )}
          </div>

          {!session?.user ? (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                <h3 className="font-semibold text-slate-700 mb-2 text-sm">Sign in to see your pools</h3>
                <p className="text-slate-500 text-xs mb-4">
                  Join or create a pool to compete with friends.
                </p>
                <Link href="/pool">
                  <Button size="sm" variant="outline">Browse Public Pools</Button>
                </Link>
              </CardContent>
            </Card>
          ) : memberships.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                <h3 className="font-semibold text-slate-700 mb-2 text-sm">No pools yet</h3>
                <p className="text-slate-500 text-xs mb-4">
                  Create or join a pool to compete with friends.
                </p>
                <div className="flex gap-2 justify-center">
                  <Link href="/pool/new">
                    <Button size="sm">Create Pool</Button>
                  </Link>
                  <Link href="/pool/join">
                    <Button size="sm" variant="outline">Join Pool</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {memberships.map((m) => (
                <Link key={m.pool.id} href={`/pool/${m.pool.slug}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">{m.pool.name}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {m.pool._count.memberships} members · {m.pool._count.poolEntries} entries
                          </p>
                        </div>
                        <Badge variant={m.role === "OWNER" ? "default" : "secondary"} className="text-xs">
                          {m.role}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
              <Link href="/pool">
                <Button variant="outline" size="sm" className="w-full">
                  Browse Public Pools
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
