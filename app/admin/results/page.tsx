"use client";
import React, { useState, useEffect } from "react";
import { toast } from "sonner";
import { Loader2, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Navbar } from "@/components/layout/Navbar";

export default function AdminResultsPage() {
  const [tournament, setTournament] = useState<Record<string, unknown> | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>("");
  const [groupStandings, setGroupStandings] = useState<
    Array<{ teamId: string; position: number; points: number; goalsFor: number; goalsAgainst: number }>
  >([]);
  const [saving, setSaving] = useState(false);
  const [knockoutMatchId, setKnockoutMatchId] = useState("");
  const [knockoutResult, setKnockoutResult] = useState({
    homeScore: "",
    awayScore: "",
    winnerId: "",
  });

  useEffect(() => {
    fetch("/api/tournaments")
      .then((r) => r.json())
      .then((ts) => setTournament(ts[0] ?? null))
      .catch(() => toast.error("Failed to load tournament"));
  }, []);

  async function saveGroupResult() {
    if (!tournament || !selectedGroup || groupStandings.length === 0) {
      toast.error("Please fill in all fields");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "group",
          tournamentId: (tournament as { id: string }).id,
          groupId: selectedGroup,
          standings: groupStandings,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success("Group results saved and rescored!");
    } catch {
      toast.error("Failed to save group results");
    } finally {
      setSaving(false);
    }
  }

  async function saveKnockoutResult() {
    if (!knockoutMatchId || !knockoutResult.homeScore || !knockoutResult.awayScore || !knockoutResult.winnerId) {
      toast.error("Please fill in all fields");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "knockout",
          matchId: knockoutMatchId,
          homeScore: parseInt(knockoutResult.homeScore),
          awayScore: parseInt(knockoutResult.awayScore),
          winnerId: knockoutResult.winnerId,
        }),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success("Match result saved and rescored!");
      setKnockoutMatchId("");
      setKnockoutResult({ homeScore: "", awayScore: "", winnerId: "" });
    } catch {
      toast.error("Failed to save result");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8 w-full">
        <div className="flex items-center gap-2 mb-8">
          <Shield className="w-6 h-6 text-amber-600" />
          <h1 className="text-2xl font-bold text-slate-900">Results Management</h1>
        </div>

        <Tabs defaultValue="group">
          <TabsList>
            <TabsTrigger value="group">Group Stage Results</TabsTrigger>
            <TabsTrigger value="knockout">Knockout Results</TabsTrigger>
          </TabsList>

          <TabsContent value="group" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Enter Group Standings</CardTitle>
                <CardDescription>
                  Enter the final official group standings. This will trigger automatic rescoring.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label>Group ID</Label>
                  <Input
                    value={selectedGroup}
                    onChange={(e) => setSelectedGroup(e.target.value)}
                    placeholder="Paste group ID from database"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Team Standings (1st to 4th)</Label>
                  {[1, 2, 3, 4].map((pos) => {
                    const standing = groupStandings.find((s) => s.position === pos) ?? {
                      teamId: "",
                      position: pos,
                      points: 0,
                      goalsFor: 0,
                      goalsAgainst: 0,
                    };
                    return (
                      <div key={pos} className="grid grid-cols-5 gap-2 items-end">
                        <div className="space-y-1">
                          <Label className="text-xs">{pos}{["st","nd","rd","th"][pos-1]} place</Label>
                          <Input
                            placeholder="Team ID"
                            value={standing.teamId}
                            onChange={(e) => {
                              const updated = { ...standing, teamId: e.target.value };
                              setGroupStandings((prev) => [
                                ...prev.filter((s) => s.position !== pos),
                                updated,
                              ]);
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Points</Label>
                          <Input
                            type="number"
                            value={standing.points}
                            onChange={(e) => {
                              const updated = { ...standing, points: parseInt(e.target.value) };
                              setGroupStandings((prev) => [
                                ...prev.filter((s) => s.position !== pos),
                                updated,
                              ]);
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">GF</Label>
                          <Input
                            type="number"
                            value={standing.goalsFor}
                            onChange={(e) => {
                              const updated = { ...standing, goalsFor: parseInt(e.target.value) };
                              setGroupStandings((prev) => [
                                ...prev.filter((s) => s.position !== pos),
                                updated,
                              ]);
                            }}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">GA</Label>
                          <Input
                            type="number"
                            value={standing.goalsAgainst}
                            onChange={(e) => {
                              const updated = { ...standing, goalsAgainst: parseInt(e.target.value) };
                              setGroupStandings((prev) => [
                                ...prev.filter((s) => s.position !== pos),
                                updated,
                              ]);
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <Button onClick={saveGroupResult} disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Group Results"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="knockout" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Enter Knockout Match Result</CardTitle>
                <CardDescription>
                  Enter the official match result. Entries will be rescored automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <Label>Match ID</Label>
                  <Input
                    value={knockoutMatchId}
                    onChange={(e) => setKnockoutMatchId(e.target.value)}
                    placeholder="Paste match ID from database"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Home Score</Label>
                    <Input
                      type="number"
                      min={0}
                      value={knockoutResult.homeScore}
                      onChange={(e) => setKnockoutResult((prev) => ({ ...prev, homeScore: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Away Score</Label>
                    <Input
                      type="number"
                      min={0}
                      value={knockoutResult.awayScore}
                      onChange={(e) => setKnockoutResult((prev) => ({ ...prev, awayScore: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>Winner Team ID</Label>
                  <Input
                    value={knockoutResult.winnerId}
                    onChange={(e) => setKnockoutResult((prev) => ({ ...prev, winnerId: e.target.value }))}
                    placeholder="Team ID of the winner"
                  />
                </div>
                <Button onClick={saveKnockoutResult} disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Result & Rescore"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
