import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim();
}

export function formatScore(score: number): string {
  return score.toLocaleString();
}

export function getRoundLabel(round: string): string {
  const labels: Record<string, string> = {
    GROUP: "Group Stage",
    ROUND_OF_32: "Round of 32",
    ROUND_OF_16: "Round of 16",
    QUARTERFINAL: "Quarterfinals",
    SEMIFINAL: "Semifinals",
    THIRD_PLACE: "Third Place",
    FINAL: "Final",
  };
  return labels[round] ?? round;
}

export function getOrdinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
