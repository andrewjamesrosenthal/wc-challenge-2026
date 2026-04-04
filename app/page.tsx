// World Cup Challenge 2026 — Bright summer theme
import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Trophy, ChevronRight, Star, Sun } from "lucide-react";
import { GuestPicksFlow } from "@/components/picks/GuestPicksFlow";

const stats = [
  { label: "Teams", value: "48" },
  { label: "Groups", value: "12" },
  { label: "Total Matches", value: "104" },
  { label: "Third-Place Qualifiers", value: "8" },
];

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100/80 via-slate-50 to-amber-50/20 text-slate-900">
      {/* Hero */}
      <div className="relative overflow-hidden">
        {/* Background — warm sunny gradient with blue tint */}
        <div className="absolute inset-0 bg-gradient-to-br from-sky-200/70 via-blue-50 to-amber-50/60" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-200/30 via-transparent to-transparent" />
        {/* Decorative glows */}
        <div className="absolute -top-32 right-1/4 w-96 h-96 bg-amber-300/15 rounded-full blur-3xl" />
        <div className="absolute -top-20 left-1/3 w-64 h-64 bg-sky-400/20 rounded-full blur-3xl" />
        <div className="absolute top-40 right-10 w-48 h-48 bg-blue-300/10 rounded-full blur-3xl" />

        <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            <span className="font-bold text-lg text-slate-800">WC Challenge 2026</span>
          </div>
          <div className="flex items-center gap-3">
            {session ? (
              <Link href="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="text-slate-600 hover:text-slate-900 hover:bg-white/60">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-amber-500 hover:bg-amber-400 text-white font-bold shadow-lg shadow-amber-200/50">Get Started Free</Button>
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
          {/* Tag */}
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 border border-amber-300/60 px-4 py-1.5 text-sm text-amber-700 mb-6 shadow-sm">
            <Sun className="w-3.5 h-3.5" />
            2026 FIFA World Cup - June 2026
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tight mb-6 leading-none text-slate-900">
            World Cup
            <br />
            <span className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-500 bg-clip-text text-transparent">Challenge</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto mb-10">
            Predict every match of the 2026 FIFA World Cup. 48 teams. 12 groups. 104 matches.
            Compete globally or in private pools with friends.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {session ? (
              <Link href="/entry/new">
                <Button size="lg" className="text-base px-8 h-14 bg-amber-500 hover:bg-amber-400 text-white font-black shadow-lg shadow-amber-300/40">
                  Create Your Entry
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Link>
            ) : (
              <a href="#picks">
                <Button size="lg" className="text-base px-8 h-14 bg-amber-500 hover:bg-amber-400 text-white font-black shadow-lg shadow-amber-300/40">
                  Make Your Picks - Free
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </a>
            )}
            <Link href="/pool">
              <Button size="lg" variant="outline" className="text-base px-8 h-14 border-slate-300 text-slate-700 hover:bg-white hover:border-slate-400 shadow-sm">
                Browse Pools
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Hero scroll hint */}
      <div className="relative z-10 flex justify-center pb-8 -mt-16">
        <div className="flex flex-col items-center gap-1 text-slate-400 text-xs animate-bounce">
          <span>Scroll to make your picks</span>
          <ChevronRight className="w-4 h-4 rotate-90" />
        </div>
      </div>

      {/* Stats bar */}
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-sky-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-black text-white">{stat.value}</p>
                <p className="text-sm text-sky-200 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Interactive Picks Section ── */}
      <div id="picks" className="border-t border-slate-200/60 bg-gradient-to-b from-blue-50/40 via-slate-50 to-amber-50/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          {/* Section header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 border border-emerald-300/50 px-4 py-1.5 text-sm text-emerald-700 mb-4 shadow-sm">
              <Star className="w-3 h-3" />
              Try it right now - free, no sign-in required
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-slate-900 mb-4">
              Who do <span className="text-amber-500">you</span> got?
            </h2>
            <p className="text-slate-500 text-lg max-w-xl mx-auto">
              Drag to rank each group. Pick your champion. Save when you&apos;re ready.
            </p>
          </div>

          <GuestPicksFlow />
        </div>
      </div>

      {/* CTA */}
      <div className="border-t border-slate-200/60 bg-gradient-to-b from-slate-50 to-slate-50">
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl font-bold mb-4 text-slate-900">Ready to play?</h2>
          <p className="text-slate-500 mb-8">
            Free to play. No credit card required.
          </p>
          <Link href={session ? "/entry/new" : "/register"}>
            <Button size="lg" className="text-base px-10 h-14 bg-amber-500 hover:bg-amber-400 text-white font-black shadow-lg shadow-amber-200/40">
              {session ? "Create Your Entry" : "Sign Up Free"}
              <ChevronRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </div>

      <footer className="border-t border-slate-200/60 bg-slate-50 py-8 text-center text-slate-400 text-sm">
        <p>World Cup Challenge 2026 - Not affiliated with FIFA</p>
      </footer>
    </div>
  );
}
