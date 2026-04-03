/**
 * Official 2026 FIFA World Cup teams per group.
 * Source: FIFA official draw results.
 */

export interface DemoTeam {
  id: string;
  name: string;
  shortName: string;
  flagEmoji: string;
  fifaRanking: number;
}

export interface DemoGroup {
  name: string;
  teams: DemoTeam[];
}

export const DEMO_GROUPS: DemoGroup[] = [
  {
    name: "A",
    teams: [
      { id: "A1", name: "Mexico",       shortName: "MEX", flagEmoji: "🇲🇽", fifaRanking: 15 },
      { id: "A2", name: "South Korea",  shortName: "KOR", flagEmoji: "🇰🇷", fifaRanking: 22 },
      { id: "A3", name: "South Africa", shortName: "RSA", flagEmoji: "🇿🇦", fifaRanking: 60 },
      { id: "A4", name: "Czechia",      shortName: "CZE", flagEmoji: "🇨🇿", fifaRanking: 37 },
    ],
  },
  {
    name: "B",
    teams: [
      { id: "B1", name: "Canada",              shortName: "CAN", flagEmoji: "🇨🇦", fifaRanking: 40 },
      { id: "B2", name: "Bosnia-Herzegovina",  shortName: "BIH", flagEmoji: "🇧🇦", fifaRanking: 62 },
      { id: "B3", name: "Qatar",               shortName: "QAT", flagEmoji: "🇶🇦", fifaRanking: 37 },
      { id: "B4", name: "Switzerland",         shortName: "SUI", flagEmoji: "🇨🇭", fifaRanking: 19 },
    ],
  },
  {
    name: "C",
    teams: [
      { id: "C1", name: "Brazil",   shortName: "BRA", flagEmoji: "🇧🇷", fifaRanking: 5  },
      { id: "C2", name: "Morocco",  shortName: "MAR", flagEmoji: "🇲🇦", fifaRanking: 14 },
      { id: "C3", name: "Haiti",    shortName: "HAI", flagEmoji: "🇭🇹", fifaRanking: 100 },
      { id: "C4", name: "Scotland", shortName: "SCO", flagEmoji: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", fifaRanking: 46 },
    ],
  },
  {
    name: "D",
    teams: [
      { id: "D1", name: "USA",       shortName: "USA", flagEmoji: "🇺🇸", fifaRanking: 13 },
      { id: "D2", name: "Paraguay",  shortName: "PAR", flagEmoji: "🇵🇾", fifaRanking: 58 },
      { id: "D3", name: "Australia", shortName: "AUS", flagEmoji: "🇦🇺", fifaRanking: 23 },
      { id: "D4", name: "Türkiye",   shortName: "TUR", flagEmoji: "🇹🇷", fifaRanking: 29 },
    ],
  },
  {
    name: "E",
    teams: [
      { id: "E1", name: "Germany",     shortName: "GER", flagEmoji: "🇩🇪", fifaRanking: 16 },
      { id: "E2", name: "Ivory Coast", shortName: "CIV", flagEmoji: "🇨🇮", fifaRanking: 17 },
      { id: "E3", name: "Ecuador",     shortName: "ECU", flagEmoji: "🇪🇨", fifaRanking: 32 },
      { id: "E4", name: "Curaçao",     shortName: "CUW", flagEmoji: "🇨🇼", fifaRanking: 110 },
    ],
  },
  {
    name: "F",
    teams: [
      { id: "F1", name: "Netherlands", shortName: "NED", flagEmoji: "🇳🇱", fifaRanking: 7  },
      { id: "F2", name: "Japan",       shortName: "JPN", flagEmoji: "🇯🇵", fifaRanking: 18 },
      { id: "F3", name: "Sweden",      shortName: "SWE", flagEmoji: "🇸🇪", fifaRanking: 25 },
      { id: "F4", name: "Tunisia",     shortName: "TUN", flagEmoji: "🇹🇳", fifaRanking: 30 },
    ],
  },
  {
    name: "G",
    teams: [
      { id: "G1", name: "Belgium",     shortName: "BEL", flagEmoji: "🇧🇪", fifaRanking: 4  },
      { id: "G2", name: "Egypt",       shortName: "EGY", flagEmoji: "🇪🇬", fifaRanking: 35 },
      { id: "G3", name: "Iran",        shortName: "IRN", flagEmoji: "🇮🇷", fifaRanking: 25 },
      { id: "G4", name: "New Zealand", shortName: "NZL", flagEmoji: "🇳🇿", fifaRanking: 102 },
    ],
  },
  {
    name: "H",
    teams: [
      { id: "H1", name: "Spain",        shortName: "ESP", flagEmoji: "🇪🇸", fifaRanking: 3  },
      { id: "H2", name: "Uruguay",      shortName: "URU", flagEmoji: "🇺🇾", fifaRanking: 12 },
      { id: "H3", name: "Saudi Arabia", shortName: "KSA", flagEmoji: "🇸🇦", fifaRanking: 56 },
      { id: "H4", name: "Cape Verde",   shortName: "CPV", flagEmoji: "🇨🇻", fifaRanking: 80 },
    ],
  },
  {
    name: "I",
    teams: [
      { id: "I1", name: "France",  shortName: "FRA", flagEmoji: "🇫🇷", fifaRanking: 2  },
      { id: "I2", name: "Senegal", shortName: "SEN", flagEmoji: "🇸🇳", fifaRanking: 20 },
      { id: "I3", name: "Norway",  shortName: "NOR", flagEmoji: "🇳🇴", fifaRanking: 35 },
      { id: "I4", name: "Iraq",    shortName: "IRQ", flagEmoji: "🇮🇶", fifaRanking: 70 },
    ],
  },
  {
    name: "J",
    teams: [
      { id: "J1", name: "Argentina", shortName: "ARG", flagEmoji: "🇦🇷", fifaRanking: 1  },
      { id: "J2", name: "Austria",   shortName: "AUT", flagEmoji: "🇦🇹", fifaRanking: 27 },
      { id: "J3", name: "Algeria",   shortName: "ALG", flagEmoji: "🇩🇿", fifaRanking: 42 },
      { id: "J4", name: "Jordan",    shortName: "JOR", flagEmoji: "🇯🇴", fifaRanking: 80 },
    ],
  },
  {
    name: "K",
    teams: [
      { id: "K1", name: "Portugal",   shortName: "POR", flagEmoji: "🇵🇹", fifaRanking: 6  },
      { id: "K2", name: "Colombia",   shortName: "COL", flagEmoji: "🇨🇴", fifaRanking: 9  },
      { id: "K3", name: "Uzbekistan", shortName: "UZB", flagEmoji: "🇺🇿", fifaRanking: 70 },
      { id: "K4", name: "DR Congo",   shortName: "COD", flagEmoji: "🇨🇩", fifaRanking: 60 },
    ],
  },
  {
    name: "L",
    teams: [
      { id: "L1", name: "England", shortName: "ENG", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", fifaRanking: 5  },
      { id: "L2", name: "Croatia", shortName: "CRO", flagEmoji: "🇭🇷", fifaRanking: 10 },
      { id: "L3", name: "Ghana",   shortName: "GHA", flagEmoji: "🇬🇭", fifaRanking: 60 },
      { id: "L4", name: "Panama",  shortName: "PAN", flagEmoji: "🇵🇦", fifaRanking: 43 },
    ],
  },
];

export function getTeamById(id: string): DemoTeam | undefined {
  for (const g of DEMO_GROUPS) {
    const t = g.teams.find((t) => t.id === id);
    if (t) return t;
  }
}
