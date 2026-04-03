// World Cup Challenge 2026 — Summer theme
import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Trophy, Users, Zap, Globe, ChevronRight, Star } from "lucide-react";
import { GuestPicksFlow } from "@/components/picks/GuestPicksFlow";

const features = [
  {
    icon: Trophy,
    title: "Full 48-Team Bracket",
    desc: "Predict all 104 matches — group stage, third-place ranking, and the complete knockout bracket.",
    iconBg: "bg-amber-950/70",
    iconColor: "text-amber-400",
  },
  {
    icon: Users,
    title: "Private Pools",
    desc: "Create leagues with friends, family, or coworkers. Custom scoring. Invite codes. Leaderboards.",
    iconBg: "bg-sky-950/70",
    iconColor: "text-sky-400",
  },
  {
    icon: Zap,
    title: "Live Scoring",
    desc: "Scores update automatically as official results come in. Track your rank in real time.",
    iconBg: "bg-green-950/70",
    iconColor: "text-green-400",
  },
  {
    icon: Globe,
    title: "2026 Format",
    desc: "Built for the expanded 48-team format. We handle the best third-place qualification math so you don't have to.",
    iconBg: "bg-orange-950/70",
    iconColor: "text-orange-400",
  },
];

const stats = [
  { label: "Teams", value: "48" },
  { label: "Groups", value: "12" },
  { label: "Total Matches", value: "104" },
  { label: "Third-Place Qualifiers", value: "8" },
];

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-[#060d1f] text-white">
      {/* Hero */}
      <div className="relative overflow-hidden">
        {/* Background gradient — deep blue sky fading to pitch green */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/70 via-[#060d1f] to-green-950/40" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-transparent to-transparent" />

        <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span className="font-bold text-lg">WC Challenge 2026</span>
          </div>
          <div className="flex items-center gap-3">
            {session ? (
              <Link href="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="text-slate-300 hover:text-white hover:bg-white/10">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold">Get Started Free</Button>
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
          {/* Tag */}
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-950/60 border border-amber-600/40 px-4 py-1.5 text-sm text-amber-300 mb-6">
            <Star className="w-3 h-3" />
            2026 FIFA World Cup — June 2026
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tight mb-6 leading-none">
            World Cup
            <br />
            <span className="text-amber-400">Challenge</span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto mb-10">
            Predict every match of the 2026 FIFA World Cup. 48 teams. 12 groups. 104 matches.
            Compete globally or in private pools with friends.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {session ? (
              <Link href="/entry/new">
                <Button size="lg" className="text-base px-8 h-14 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black">
                  Create Your Entry
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Link>
            ) : (
              <a href="#picks">
                <Button size="lg" className="text-base px-8 h-14 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black shadow-lg shadow-amber-900/40">
                  Make Your Picks — Free
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </a>
            )}
            <Link href="/pool">
              <Button size="lg" variant="outline" className="text-base px-8 h-14 bg-transparent border-slate-500 text-slate-300 hover:bg-white/10 hover:text-white">
                Browse Pools
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Hero scroll hint */}
      <div className="relative z-10 flex justify-center pb-8 -mt-16">
        <div className="flex flex-col items-center gap-1 text-slate-500 text-xs animate-bounce">
          <span>Scroll to make your picks</span>
          <ChevronRight className="w-4 h-4 rotate-90" />
        </div>
      </div>

      {/* Stats bar */}
      <div className="bg-gradient-to-r from-green-800 via-emerald-700 to-green-800 border-y border-green-600/40">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-3xl font-black text-yellow-300">{stat.value}</p>
                <p className="text-sm text-green-200 mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features */}
      <div className="max-w-7xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Built for the real tournament
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Most bracket apps aren&apos;t built for the expanded 48-team format. We are.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-slate-700/40 bg-blue-950/50 p-6 hover:border-amber-500/30 transition-colors"
            >
              <div className={`w-10 h-10 rounded-lg ${f.iconBg} flex items-center justify-center mb-4`}>
                <f.icon className={`w-5 h-5 ${f.iconColor}`} />
              </div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Interactive Picks Section ── */}
      <div id="picks" className="border-t border-slate-800/60 bg-gradient-to-b from-[#060d1f] via-[#060d1f] to-green-950/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          {/* Section header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-950/50 border border-amber-600/30 px-4 py-1.5 text-sm text-amber-300 mb-4">
              <Star className="w-3 h-3" />
              Try it right now — free, no sign-in required
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white mb-4">
              Who do <span className="text-amber-400">you</span> got?
            </h2>
            <p className="text-slate-400 text-lg max-w-xl mx-auto">
              Drag to rank each group. Pick your champion. Save when you&apos;re ready.
            </p>
          </div>

          <GuestPicksFlow />
        </div>
      </div>

      {/* CTA */}
      <div className="border-t border-slate-800/60">
        <div className="max-w-7xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to play?</h2>
          <p className="text-slate-400 mb-8">
            Free to play. No credit card required.
          </p>
          <Link href={session ? "/entry/new" : "/register"}>
            <Button size="lg" className="text-base px-10 h-14 bg-amber-500 hover:bg-amber-400 text-slate-900 font-black shadow-lg shadow-amber-900/30">
              {session ? "Create Your Entry" : "Sign Up Free"}
              <ChevronRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </div>

      <footer className="border-t border-slate-800/60 py-8 text-center text-slate-500 text-sm">
        <p>World Cup Challenge 2026 — Not affiliated with FIFA</p>
      </footer>
    </div>
  );
}
