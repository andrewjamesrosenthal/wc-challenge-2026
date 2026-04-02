import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navbar } from "@/components/layout/Navbar";
import { Shield, Trophy, Users, ClipboardList, RefreshCw } from "lucide-react";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.isAdmin) redirect("/dashboard");

  const [entryCount, poolCount, userCount, auditLogs] = await Promise.all([
    prisma.entry.count({ where: { deletedAt: null } }),
    prisma.pool.count({ where: { deletedAt: null } }),
    prisma.user.count({ where: { deletedAt: null } }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { user: { select: { name: true } } },
    }),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        <div className="flex items-center gap-2 mb-8">
          <Shield className="w-6 h-6 text-amber-600" />
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        </div>

        {/* Stats */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          {[
            { icon: Users, label: "Total Users", value: userCount },
            { icon: Trophy, label: "Total Entries", value: entryCount },
            { icon: ClipboardList, label: "Total Pools", value: poolCount },
          ].map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                  <stat.icon className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Results Management</CardTitle>
              <CardDescription>Enter official match results and trigger scoring</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/results">
                <Button>
                  <RefreshCw className="w-4 h-4" />
                  Manage Results
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Audit Log */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="text-slate-500 text-sm">No activity yet.</p>
            ) : (
              <div className="space-y-2">
                {auditLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 py-2 border-b border-slate-100 last:border-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">{log.action}</p>
                      <p className="text-xs text-slate-500">
                        {log.user?.name ?? "System"} · {log.entityType}
                        {log.entityId ? ` #${log.entityId.slice(0, 8)}` : ""} ·{" "}
                        {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
