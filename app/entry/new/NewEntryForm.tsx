"use client";
import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NewEntryForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tournamentId = searchParams.get("tournamentId");

  const [name, setName] = useState("My 2026 World Cup Entry");
  const [tiebreakerFinalScore, setTiebreakerFinalScore] = useState("");
  const [tiebreakerTotalGoals, setTiebreakerTotalGoals] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!tournamentId) {
      toast.error("No tournament selected");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId,
          name,
          tiebreakerFinalScore: tiebreakerFinalScore || undefined,
          tiebreakerTotalGoals: tiebreakerTotalGoals
            ? parseInt(tiebreakerTotalGoals)
            : undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to create entry");
      }

      const entry = await res.json();
      toast.success("Entry created! Now make your picks.");
      router.push(`/entry/${entry.id}/edit`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="flex items-center gap-2 mb-8">
        <Trophy className="w-6 h-6 text-emerald-600" />
        <h1 className="text-2xl font-bold text-slate-900">Create Entry</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Name your entry</CardTitle>
          <CardDescription>
            You can create multiple entries if allowed by your pools. Give this one a memorable name.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-1">
            <Label htmlFor="name">Entry Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My 2026 World Cup Entry"
              maxLength={100}
            />
          </div>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-sm font-semibold text-slate-700 mb-3">Tiebreakers (optional)</p>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="finalScore">Final Score (e.g. 3-1)</Label>
                <Input
                  id="finalScore"
                  value={tiebreakerFinalScore}
                  onChange={(e) => setTiebreakerFinalScore(e.target.value)}
                  placeholder="e.g. 2-1"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="totalGoals">Total Tournament Goals</Label>
                <Input
                  id="totalGoals"
                  type="number"
                  min={0}
                  value={tiebreakerTotalGoals}
                  onChange={(e) => setTiebreakerTotalGoals(e.target.value)}
                  placeholder="e.g. 163"
                />
              </div>
            </div>
          </div>

          <Button
            onClick={handleCreate}
            disabled={!name.trim() || loading}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Continue to Picks →"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
