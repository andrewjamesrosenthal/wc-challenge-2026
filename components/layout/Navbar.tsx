"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Menu, X, Trophy, User, LogOut, Settings, Shield } from "lucide-react";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tournament/world-cup-2026", label: "Tournament" },
  { href: "/tournament/world-cup-2026/leaderboard", label: "Leaderboard" },
  { href: "/pool", label: "Pools" },
];

export function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="bg-blue-50/60 backdrop-blur-md text-slate-900 shadow-sm border-b border-sky-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-500" />
            <span className="font-bold text-lg hidden sm:block">
              WC Challenge <span className="text-amber-500">2026</span>
            </span>
            <span className="font-bold text-lg sm:hidden">WCC</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    pathname === link.href || pathname.startsWith(link.href + "/")
                      ? "bg-amber-100 text-amber-800"
                      : "text-slate-600 hover:bg-amber-50 hover:text-amber-700",
                  )}
                >
                  {link.label}
                </Link>
              ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            {session ? (
              <>
                {session.user.isAdmin && (
                  <Link
                    href="/admin"
                    className="hidden md:flex items-center gap-1 px-3 py-2 text-xs font-medium text-amber-600 hover:text-amber-700"
                  >
                    <Shield className="w-3 h-3" />
                    Admin
                  </Link>
                )}
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-slate-600 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                  >
                    <User className="w-4 h-4" />
                    {session.user.name ?? session.user.email}
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>

                {/* Mobile menu button */}
                <button
                  className="md:hidden p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-amber-50"
                  onClick={() => setMobileOpen(!mobileOpen)}
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-slate-600 hover:text-slate-900 hover:bg-slate-100">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-white shadow-sm">Get Started</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && session && (
        <div className="md:hidden border-t border-slate-200/60 bg-white/95 backdrop-blur-md">
          <div className="px-4 py-2 space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  pathname === link.href
                    ? "bg-amber-100 text-amber-800"
                    : "text-slate-600 hover:bg-amber-50 hover:text-amber-700",
                )}
              >
                {link.label}
              </Link>
            ))}
            <hr className="border-slate-200 my-2" />
            <Link
              href="/profile"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600"
            >
              <Settings className="w-4 h-4" />
              Profile & Settings
            </Link>
            {session.user.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-amber-600"
              >
                <Shield className="w-4 h-4" />
                Admin Dashboard
              </Link>
            )}
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:text-red-600 w-full"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
