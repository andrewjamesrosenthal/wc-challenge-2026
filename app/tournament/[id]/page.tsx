import { Trophy, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";

export default function TournamentPage() {
  return (
    <>
    <Navbar />
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-sky-100 mb-6">
        <Trophy className="w-8 h-8 text-sky-600" />
      </div>
      <h1 className="text-3xl font-black text-slate-900 mb-3">Tournament Overview</h1>
      <p className="text-slate-500 text-lg mb-2">Coming soon</p>
      <p className="text-slate-400 text-sm max-w-md mx-auto mb-8">
        Live match results, group standings, and bracket progress will appear here once the tournament kicks off.
      </p>
      <div className="flex gap-3 justify-center">
        <Link href="/dashboard">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Button>
        </Link>
        <Link href="/entry/new">
          <Button>Make Your Picks</Button>
        </Link>
      </div>
    </div>
    </>
  );
}
