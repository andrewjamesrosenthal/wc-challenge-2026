import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/layout/Navbar";
import { Users, Plus, Lock, Globe } from "lucide-react";

export default async function PoolsPage() {
  const session = await auth();

  const [myMemberships, publicPools] = await Promise.all([
    session?.user
      ? prisma.poolMembership.findMany({
          where: { userId: session.user.id },
          include: {
            pool: {
              include: {
                owner: { select: { name: true } },
                _count: { select: { memberships: true, poolEntries: true } },
              },
            },
          },
          orderBy: { joinedAt: "desc" },
        }).catch(() => [])
      : Promise.resolve([]),

    prisma.pool.findMany({
      where: { isPublic: true, deletedAt: null },
      include: {
        owner: { select: { name: true } },
        _count: { select: { memberships: true, poolEntries: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }).catch(() => []),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Pools</h1>
            <p className="text-slate-500">Compete in groups with friends, family, or coworkers.</p>
          </div>
          <div className="flex gap-2">
            <Link href="/pool/join">
              <Button variant="outline">Join Pool</Button>
            </Link>
            <Link href="/pool/new">
              <Button>
                <Plus className="w-4 h-4" />
                Create Pool
              </Button>
            </Link>
          </div>
        </div>

        {/* My Pools */}
        {session && myMemberships.length > 0 && (
          <div className="mb-10">
            <h2 className="text-lg font-bold text-slate-900 mb-4">My Pools</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {myMemberships.map((m) => (
                <Link key={m.pool.id} href={`/pool/${m.pool.slug}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-bold text-slate-900">{m.pool.name}</p>
                          <p className="text-xs text-slate-500">by {m.pool.owner.name}</p>
                        </div>
                        <Badge variant={m.pool.isPublic ? "default" : "secondary"}>
                          {m.pool.isPublic ? <Globe className="w-3 h-3 mr-1" /> : <Lock className="w-3 h-3 mr-1" />}
                          {m.pool.isPublic ? "Public" : "Private"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {m.pool._count.memberships} members
                        </span>
                        <span>{m.pool._count.poolEntries} entries</span>
                      </div>
                      <div className="mt-3">
                        <Badge variant={m.role === "OWNER" ? "correct" : "secondary"} className="text-xs">
                          {m.role}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Public Pools */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Public Pools</h2>
          {publicPools.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <Users className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p className="text-slate-500">No public pools yet. Create the first one!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publicPools.map((pool) => (
                <Link key={pool.id} href={`/pool/${pool.slug}`}>
                  <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-bold text-slate-900">{pool.name}</p>
                          <p className="text-xs text-slate-500">by {pool.owner.name}</p>
                        </div>
                        <Badge variant="default">
                          <Globe className="w-3 h-3 mr-1" />
                          Public
                        </Badge>
                      </div>
                      {pool.description && (
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{pool.description}</p>
                      )}
                      <div className="flex items-center gap-4 text-sm text-slate-600">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {pool._count.memberships} members
                        </span>
                        <span>{pool._count.poolEntries} entries</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
