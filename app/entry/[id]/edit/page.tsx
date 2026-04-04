"use client";
/**
 * Entry Edit Page — the core prediction UI.
 * Step 1: Group Stage (drag-and-drop team ranking per group)
 * Step 2: Third-place ranking (rank all 12 third-place teams)
 * Step 3: Knockout bracket (click to pick match winners)
 */
import React, { useState, useEffect, useCallback, use } from "react";
import { toast } from "sonner";
import { Loader2, Save, CheckCircle, Lock, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GroupPicker } from "@/components/group/GroupPicker";
import { ThirdPlaceRanker } from "@/components/group/ThirdPlaceRanker";
import { KnockoutBracket } from "@/components/bracket/KnockoutBracket";
import { Badge } from "@/components/ui/badge";
import { Navbar } from "@/components/layout/Navbar";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function EntryEditPage({ params }: PageProps) {
  const { id: entryId } = use(params);

  const [entry, setEntry] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Local state for picks
  const [groupPredictions, setGroupPredictions] = useState<
    Record<string, { pos1?: string; pos2?: string; pos3?: string; pos4?: string }>
  >({});
  const [thirdPlaceRankings, setThirdPlaceRankings] = useState<
    Array<{ teamId: string; rank: number }>
  >([]);
  const [knockoutPicks, setKnockoutPicks] = useState<
    Record<string, string | null>
  >({});

  // Load entry
  useEffect(() => {
    fetch(`/api/entries/${entryId}`)
      .then((r) => {
        if (!r.ok) throw new Error("Not found");
        return r.json();
      })
      .then((data) => {
        setEntry(data);

        // Initialize group predictions
        const gp: typeof groupPredictions = {};
        for (const pred of (data.groupPredictions ?? [])) {
          gp[pred.groupId] = {
            pos1: pred.position1TeamId,
            pos2: pred.position2TeamId,
            pos3: pred.position3TeamId,
            pos4: pred.position4TeamId,
          };
        }
        setGroupPredictions(gp);

        // Initialize third-place rankings
        setThirdPlaceRankings(data.thirdPlaceRankings ?? []);

        // Initialize knockout picks
        const kp: typeof knockoutPicks = {};
        for (const pick of (data.knockoutPicks ?? [])) {
          kp[pick.matchId] = pick.pickedTeamId;
        }
        setKnockoutPicks(kp);
      })
      .catch(() => toast.error("Failed to load entry"))
      .finally(() => setLoading(false));
  }, [entryId]);

  const handleGroupChange = useCallback(
    (groupId: string, orderedTeamIds: string[]) => {
      setGroupPredictions((prev) => ({
        ...prev,
        [groupId]: {
          pos1: orderedTeamIds[0],
          pos2: orderedTeamIds[1],
          pos3: orderedTeamIds[2],
          pos4: orderedTeamIds[3],
        },
      }));
      setHasUnsaved(true);
    },
    [],
  );

  const handleThirdPlaceChange = useCallback(
    (rankings: Array<{ teamId: string; rank: number }>) => {
      setThirdPlaceRankings(rankings);
      setHasUnsaved(true);
    },
    [],
  );

  const handleKnockoutPick = useCallback((matchId: string, teamId: string) => {
    setKnockoutPicks((prev) => ({ ...prev, [matchId]: teamId }));
    setHasUnsaved(true);
  }, []);

  const savePicks = useCallback(
    async (submitEntry = false) => {
      setSaving(true);
      try {
        const body = {
          groupPredictions: Object.entries(groupPredictions).map(([groupId, p]) => ({
            groupId,
            position1TeamId: p.pos1 ?? null,
            position2TeamId: p.pos2 ?? null,
            position3TeamId: p.pos3 ?? null,
            position4TeamId: p.pos4 ?? null,
          })),
          thirdPlaceRankings,
          knockoutPicks: Object.entries(knockoutPicks).map(([matchId, pickedTeamId]) => ({
            matchId,
            pickedTeamId,
          })),
          submit: submitEntry,
        };

        const res = await fetch(`/api/entries/${entryId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error ?? "Save failed");
        }

        setHasUnsaved(false);
        if (submitEntry) {
          toast.success("Entry submitted!");
          setEntry((prev) => prev ? { ...prev, status: "SUBMITTED" } : prev);
          setSubmitting(false);
        } else {
          toast.success("Picks saved");
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Save failed");
      } finally {
        setSaving(false);
      }
    },
    [entryId, groupPredictions, thirdPlaceRankings, knockoutPicks],
  );

  // Warn on unsaved changes
  useEffect(() => {
    if (!hasUnsaved) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsaved]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!entry) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Entry not found</p>
      </div>
    );
  }

  const isLocked = (entry.isLocked as boolean) || (entry.status as string) === "LOCKED";
  const tournament = entry.tournament as Record<string, unknown>;
  const groups = (tournament?.groups as Array<Record<string, unknown>>) ?? [];

  // Derive third-place teams from group predictions
  const thirdPlaceTeams = groups
    .map((g) => {
      const gTeams = (g.groupTeams as Array<Record<string, unknown>>) ?? [];
      const pred = groupPredictions[g.id as string];
      const thirdTeamId = pred?.pos3;
      const thirdTeam = gTeams.find((gt) => (gt.team as Record<string, unknown>)?.id === thirdTeamId);
      if (!thirdTeam) return null;
      const team = thirdTeam.team as Record<string, unknown>;
      return {
        teamId: team.id as string,
        teamName: team.name as string,
        shortName: team.shortName as string,
        flagEmoji: team.flagEmoji as string | null,
        groupName: g.name as string,
      };
    })
    .filter(Boolean) as Array<{
    teamId: string;
    teamName: string;
    shortName: string;
    flagEmoji?: string | null;
    groupName: string;
  }>;

  // Build knockout matches for bracket
  const knockoutMatches = (tournament?.matches as Array<Record<string, unknown>>) ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      {/* Sticky header */}
      <div className="sticky top-16 z-40 bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="font-bold text-slate-900 truncate">
              {entry.name as string}
            </h1>
            {isLocked ? (
              <Badge variant="locked">
                <Lock className="w-3 h-3 mr-1" />
                Locked
              </Badge>
            ) : (
              <Badge variant={hasUnsaved ? "warning" : "default"}>
                {hasUnsaved ? "Unsaved changes" : "Saved"}
              </Badge>
            )}
          </div>
          {!isLocked && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => savePicks(false)}
                disabled={saving || !hasUnsaved}
              >
                {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                Save Draft
              </Button>
              <Button
                size="sm"
                onClick={() => { setSubmitting(true); savePicks(true); }}
                disabled={saving || submitting}
              >
                {submitting ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <CheckCircle className="w-3 h-3" />
                )}
                Submit Entry
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto w-full px-4 py-6">
        <Tabs defaultValue="groups">
          <TabsList className="mb-6">
            <TabsTrigger value="groups">Group Stage</TabsTrigger>
            <TabsTrigger value="third-place">Third Place</TabsTrigger>
            <TabsTrigger value="knockout">Knockout Bracket</TabsTrigger>
          </TabsList>

          {/* GROUP STAGE */}
          <TabsContent value="groups">
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
                <strong>Drag to rank teams 1–4 in each group.</strong> The top 2 advance automatically.
                Third-place teams may advance - you&apos;ll rank them in the next step.
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {groups.map((g) => {
                  const gTeams = (g.groupTeams as Array<Record<string, unknown>>) ?? [];
                  const teams = gTeams.map((gt) => {
                    const t = gt.team as Record<string, unknown>;
                    return {
                      id: t.id as string,
                      name: t.name as string,
                      shortName: t.shortName as string,
                      flagEmoji: t.flagEmoji as string | null,
                      fifaRanking: t.fifaRanking as number | null,
                    };
                  });

                  const pred = groupPredictions[g.id as string];
                  return (
                    <GroupPicker
                      key={g.id as string}
                      groupId={g.id as string}
                      groupName={g.name as string}
                      teams={teams}
                      prediction={pred ? {
                        position1TeamId: pred.pos1,
                        position2TeamId: pred.pos2,
                        position3TeamId: pred.pos3,
                        position4TeamId: pred.pos4,
                      } : undefined}
                      locked={isLocked}
                      onChange={handleGroupChange}
                    />
                  );
                })}
              </div>
              <div className="flex justify-end">
                <Button onClick={() => document.querySelector<HTMLButtonElement>('[data-state][value="third-place"]')?.click()}>
                  Next: Third Place <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* THIRD PLACE */}
          <TabsContent value="third-place">
            <div className="max-w-lg mx-auto">
              {thirdPlaceTeams.length < 12 ? (
                <div className="text-center py-12 text-slate-500">
                  <p className="text-lg font-medium">Complete group stage first</p>
                  <p className="text-sm mt-2">
                    Rank teams in all 12 groups to unlock third-place qualification.
                    You&apos;ve ranked {thirdPlaceTeams.length}/12 groups.
                  </p>
                </div>
              ) : (
                <ThirdPlaceRanker
                  teams={thirdPlaceTeams}
                  rankings={thirdPlaceRankings}
                  locked={isLocked}
                  onChange={handleThirdPlaceChange}
                />
              )}
            </div>
          </TabsContent>

          {/* KNOCKOUT */}
          <TabsContent value="knockout">
            {knockoutMatches.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                <p>Knockout bracket not yet available.</p>
              </div>
            ) : (
              <KnockoutBracket
                matches={knockoutMatches.map((m) => {
                  const ht = m.homeTeam as { id: string; name: string; shortName: string; flagEmoji?: string | null } | null;
                  const at = m.awayTeam as { id: string; name: string; shortName: string; flagEmoji?: string | null } | null;
                  return {
                    matchId: m.id as string,
                    round: m.round as string,
                    matchNumber: m.matchNumber as number,
                    homeTeamId: m.homeTeamId as string | null,
                    awayTeamId: m.awayTeamId as string | null,
                    homeTeam: ht,
                    awayTeam: at,
                    homeTeamSlot: m.homeTeamSlot as string,
                    awayTeamSlot: m.awayTeamSlot as string,
                    pickedTeamId: knockoutPicks[m.id as string] ?? null,
                    officialWinnerId: m.winnerId as string | null,
                    status: m.status as string,
                    locked: isLocked,
                  };
                })}
                onPick={isLocked ? undefined : handleKnockoutPick}
                readOnly={isLocked}
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
