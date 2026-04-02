"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navbar } from "@/components/layout/Navbar";

export default function CreatePoolPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    isPublic: false,
    maxEntriesPerUser: 1,
    allowLateEntries: false,
    lockType: "TOURNAMENT_START" as const,
  });

  function set(key: string, value: unknown) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleCreate() {
    if (!form.name.trim()) {
      toast.error("Pool name is required");
      return;
    }

    setLoading(true);
    try {
      // Get tournament ID
      const tourRes = await fetch("/api/tournaments");
      const tournaments = await tourRes.json();
      const tournament = tournaments[0];
      if (!tournament) throw new Error("No tournament found");

      const res = await fetch("/api/pools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tournamentId: tournament.id }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to create pool");
      }

      const pool = await res.json();
      toast.success("Pool created!");
      router.push(`/pool/${pool.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8 w-full">
        <div className="flex items-center gap-2 mb-8">
          <Users className="w-6 h-6 text-emerald-600" />
          <h1 className="text-2xl font-bold text-slate-900">Create a Pool</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Pool Settings</CardTitle>
            <CardDescription>
              Configure your pool. You can invite people with a link or code after creation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1">
              <Label>Pool Name *</Label>
              <Input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Family World Cup Pool 2026"
                maxLength={100}
              />
            </div>

            <div className="space-y-1">
              <Label>Description (optional)</Label>
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Tell members what this pool is about..."
                maxLength={500}
                rows={3}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Visibility</Label>
                <select
                  value={form.isPublic ? "public" : "private"}
                  onChange={(e) => set("isPublic", e.target.value === "public")}
                  className="w-full h-10 rounded-md border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="private">Private (invite only)</option>
                  <option value="public">Public (anyone can join)</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label>Max Entries per User</Label>
                <select
                  value={form.maxEntriesPerUser}
                  onChange={(e) => set("maxEntriesPerUser", parseInt(e.target.value))}
                  className="w-full h-10 rounded-md border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {[1, 2, 3, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <Label>Lock Type</Label>
                <select
                  value={form.lockType}
                  onChange={(e) => set("lockType", e.target.value)}
                  className="w-full h-10 rounded-md border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="TOURNAMENT_START">Lock at tournament start</option>
                  <option value="GROUP_STAGE_START">Lock at group stage start</option>
                  <option value="PER_STAGE">Lock per stage</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label>Allow Late Entries</Label>
                <select
                  value={form.allowLateEntries ? "yes" : "no"}
                  onChange={(e) => set("allowLateEntries", e.target.value === "yes")}
                  className="w-full h-10 rounded-md border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </div>
            </div>

            <Button
              onClick={handleCreate}
              disabled={loading || !form.name.trim()}
              className="w-full"
              size="lg"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Create Pool"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
