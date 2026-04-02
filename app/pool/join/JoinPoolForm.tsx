"use client";
import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Navbar } from "@/components/layout/Navbar";

export default function JoinPoolForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultCode = searchParams.get("code") ?? "";

  const [inviteCode, setInviteCode] = useState(defaultCode);
  const [loading, setLoading] = useState(false);

  async function handleJoin() {
    if (!inviteCode.trim()) {
      toast.error("Enter an invite code");
      return;
    }

    setLoading(true);
    try {
      // Find pool by invite code
      const findRes = await fetch(`/api/pools?inviteCode=${encodeURIComponent(inviteCode)}`);
      const pools = await findRes.json();

      if (!pools || pools.length === 0) {
        // Try direct join by slug
        const joinRes = await fetch(`/api/pools/${inviteCode}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ inviteCode }),
        });

        if (!joinRes.ok) {
          throw new Error("Invalid invite code or pool not found");
        }

        const result = await joinRes.json();
        toast.success("Joined pool!");
        router.push(`/dashboard`);
        return;
      }

      const pool = pools[0];
      const joinRes = await fetch(`/api/pools/${pool.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode }),
      });

      if (!joinRes.ok) {
        const err = await joinRes.json();
        throw new Error(err.error ?? "Failed to join pool");
      }

      toast.success(`Joined "${pool.name}"!`);
      router.push(`/pool/${pool.slug}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to join pool");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <div className="max-w-lg mx-auto px-4 py-12 w-full">
        <div className="flex items-center gap-2 mb-8">
          <Users className="w-6 h-6 text-emerald-600" />
          <h1 className="text-2xl font-bold text-slate-900">Join a Pool</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Enter Invite Code</CardTitle>
            <CardDescription>
              Get the invite code from the pool owner or use an invite link.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="code">Invite Code</Label>
              <Input
                id="code"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Enter invite code..."
                className="font-mono"
              />
            </div>
            <Button
              onClick={handleJoin}
              disabled={!inviteCode.trim() || loading}
              className="w-full"
              size="lg"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Join Pool"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
