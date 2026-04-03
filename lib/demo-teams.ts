/**
 * Hard-coded 2026 World Cup team/group data for the guest picks demo.
 * Mirrors the seed data so no DB is required on the landing page.
 */

export interface DemoTeam {
  id: string; // "A1", "B2", etc.
  name: string;
  shortName: string;
  flagEmoji: string;
  fifaRanking: number;
}

export interface DemoGroup {
  name: string; // "A" – "L"
  teams: DemoTeam[];
}

export const DEMO_GROUPS: DemoGroup[] = [
  {
    name: "A",
    teams: [
      { id: "A1", name: "United States", shortName: "USA", flagEmoji: "🇺🇸", fifaRanking: 13 },
      { id: "A2", name: "Mexico", shortName: "MEX", flagEmoji: "🇲🇽", fifaRanking: 15 },
      { id: "A3", name: "Canada", shortName: "CAN", flagEmoji: "🇨🇦", fifaRanking: 40 },
      { id: "A4", name: "Cameroon", shortName: "CMR", flagEmoji: "🇨🇲", fifaRanking: 44 },
    ],
  },
  {
    name: "B",
    teams: [
      { id: "B1", name: "Brazil", shortName: "BRA", flagEmoji: "🇧🇷", fifaRanking: 5 },
      { id: "B2", name: "Argentina", shortName: "ARG", flagEmoji: "🇦🇷", fifaRanking: 1 },
      { id: "B3", name: "Colombia", shortName: "COL", flagEmoji: "🇨🇴", fifaRanking: 9 },
      { id: "B4", name: "Ecuador", shortName: "ECU", flagEmoji: "🇪🇨", fifaRanking: 32 },
    ],
  },
  {
    name: "C",
    teams: [
      { id: "C1", name: "France", shortName: "FRA", flagEmoji: "🇫🇷", fifaRanking: 2 },
      { id: "C2", name: "England", shortName: "ENG", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", fifaRanking: 5 },
      { id: "C3", name: "Algeria", shortName: "ALG", flagEmoji: "🇩🇿", fifaRanking: 42 },
      { id: "C4", name: "Nigeria", shortName: "NGA", flagEmoji: "🇳🇬", fifaRanking: 28 },
    ],
  },
  {
    name: "D",
    teams: [
      { id: "D1", name: "Germany", shortName: "GER", flagEmoji: "🇩🇪", fifaRanking: 16 },
      { id: "D2", name: "Spain", shortName: "ESP", flagEmoji: "🇪🇸", fifaRanking: 3 },
      { id: "D3", name: "Japan", shortName: "JPN", flagEmoji: "🇯🇵", fifaRanking: 18 },
      { id: "D4", name: "Senegal", shortName: "SEN", flagEmoji: "🇸🇳", fifaRanking: 20 },
    ],
  },
  {
    name: "E",
    teams: [
      { id: "E1", name: "Netherlands", shortName: "NED", flagEmoji: "🇳🇱", fifaRanking: 7 },
      { id: "E2", name: "Portugal", shortName: "POR", flagEmoji: "🇵🇹", fifaRanking: 6 },
      { id: "E3", name: "South Korea", shortName: "KOR", flagEmoji: "🇰🇷", fifaRanking: 22 },
      { id: "E4", name: "Morocco", shortName: "MAR", flagEmoji: "🇲🇦", fifaRanking: 14 },
    ],
  },
  {
    name: "F",
    teams: [
      { id: "F1", name: "Belgium", shortName: "BEL", flagEmoji: "🇧🇪", fifaRanking: 4 },
      { id: "F2", name: "Italy", shortName: "ITA", flagEmoji: "🇮🇹", fifaRanking: 11 },
      { id: "F3", name: "Australia", shortName: "AUS", flagEmoji: "🇦🇺", fifaRanking: 23 },
      { id: "F4", name: "Ivory Coast", shortName: "CIV", flagEmoji: "🇨🇮", fifaRanking: 17 },
    ],
  },
  {
    name: "G",
    teams: [
      { id: "G1", name: "Uruguay", shortName: "URU", flagEmoji: "🇺🇾", fifaRanking: 12 },
      { id: "G2", name: "Chile", shortName: "CHI", flagEmoji: "🇨🇱", fifaRanking: 30 },
      { id: "G3", name: "Poland", shortName: "POL", flagEmoji: "🇵🇱", fifaRanking: 25 },
      { id: "G4", name: "Saudi Arabia", shortName: "KSA", flagEmoji: "🇸🇦", fifaRanking: 56 },
    ],
  },
  {
    name: "H",
    teams: [
      { id: "H1", name: "Croatia", shortName: "CRO", flagEmoji: "🇭🇷", fifaRanking: 10 },
      { id: "H2", name: "Denmark", shortName: "DEN", flagEmoji: "🇩🇰", fifaRanking: 21 },
      { id: "H3", name: "Peru", shortName: "PER", flagEmoji: "🇵🇪", fifaRanking: 26 },
      { id: "H4", name: "Iran", shortName: "IRN", flagEmoji: "🇮🇷", fifaRanking: 25 },
    ],
  },
  {
    name: "I",
    teams: [
      { id: "I1", name: "Switzerland", shortName: "SUI", flagEmoji: "🇨🇭", fifaRanking: 19 },
      { id: "I2", name: "Austria", shortName: "AUT", flagEmoji: "🇦🇹", fifaRanking: 27 },
      { id: "I3", name: "Ghana", shortName: "GHA", flagEmoji: "🇬🇭", fifaRanking: 60 },
      { id: "I4", name: "Venezuela", shortName: "VEN", flagEmoji: "🇻🇪", fifaRanking: 54 },
    ],
  },
  {
    name: "J",
    teams: [
      { id: "J1", name: "Turkey", shortName: "TUR", flagEmoji: "🇹🇷", fifaRanking: 29 },
      { id: "J2", name: "Hungary", shortName: "HUN", flagEmoji: "🇭🇺", fifaRanking: 38 },
      { id: "J3", name: "Panama", shortName: "PAN", flagEmoji: "🇵🇦", fifaRanking: 43 },
      { id: "J4", name: "Indonesia", shortName: "IDN", flagEmoji: "🇮🇩", fifaRanking: 127 },
    ],
  },
  {
    name: "K",
    teams: [
      { id: "K1", name: "Serbia", shortName: "SRB", flagEmoji: "🇷🇸", fifaRanking: 33 },
      { id: "K2", name: "Czech Republic", shortName: "CZE", flagEmoji: "🇨🇿", fifaRanking: 37 },
      { id: "K3", name: "Egypt", shortName: "EGY", flagEmoji: "🇪🇬", fifaRanking: 35 },
      { id: "K4", name: "Costa Rica", shortName: "CRC", flagEmoji: "🇨🇷", fifaRanking: 49 },
    ],
  },
  {
    name: "L",
    teams: [
      { id: "L1", name: "Scotland", shortName: "SCO", flagEmoji: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", fifaRanking: 46 },
      { id: "L2", name: "Ukraine", shortName: "UKR", flagEmoji: "🇺🇦", fifaRanking: 24 },
      { id: "L3", name: "Bolivia", shortName: "BOL", flagEmoji: "🇧🇴", fifaRanking: 79 },
      { id: "L4", name: "Qatar", shortName: "QAT", flagEmoji: "🇶🇦", fifaRanking: 37 },
    ],
  },
];

export function getTeamById(id: string): DemoTeam | undefined {
  for (const g of DEMO_GROUPS) {
    const t = g.teams.find((t) => t.id === id);
    if (t) return t;
  }
}
