/**
 * Seed script for the 2026 FIFA World Cup Challenge.
 * Creates the full tournament structure with all 48 teams across 12 groups,
 * knockout match placeholders, demo users, a demo pool, and sample entries.
 *
 * Run: npx ts-node --compiler-options '{"module":"CommonJS"}' prisma/seed.ts
 * Or:  npx prisma db seed
 */

import { PrismaClient, MatchRound } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// ─────────────────────────────────────────────
// 2026 WORLD CUP TEAMS (48 teams, groups A-L)
// Teams represent the likely/announced qualification spots.
// Replace with actual qualified teams when announced.
// ─────────────────────────────────────────────

const GROUPS: Array<{
  name: string;
  teams: Array<{
    name: string;
    shortName: string;
    flagEmoji: string;
    confederation: string;
    fifaRanking?: number;
  }>;
}> = [
  {
    name: "A",
    teams: [
      { name: "Mexico",       shortName: "MEX", flagEmoji: "🇲🇽", confederation: "CONCACAF", fifaRanking: 15  },
      { name: "South Korea",  shortName: "KOR", flagEmoji: "🇰🇷", confederation: "AFC",      fifaRanking: 22  },
      { name: "South Africa", shortName: "RSA", flagEmoji: "🇿🇦", confederation: "CAF",      fifaRanking: 60  },
      { name: "Czechia",      shortName: "CZE", flagEmoji: "🇨🇿", confederation: "UEFA",     fifaRanking: 37  },
    ],
  },
  {
    name: "B",
    teams: [
      { name: "Canada",             shortName: "CAN", flagEmoji: "🇨🇦", confederation: "CONCACAF", fifaRanking: 40  },
      { name: "Bosnia-Herzegovina", shortName: "BIH", flagEmoji: "🇧🇦", confederation: "UEFA",     fifaRanking: 62  },
      { name: "Qatar",              shortName: "QAT", flagEmoji: "🇶🇦", confederation: "AFC",      fifaRanking: 37  },
      { name: "Switzerland",        shortName: "SUI", flagEmoji: "🇨🇭", confederation: "UEFA",     fifaRanking: 19  },
    ],
  },
  {
    name: "C",
    teams: [
      { name: "Brazil",   shortName: "BRA", flagEmoji: "🇧🇷", confederation: "CONMEBOL", fifaRanking: 5   },
      { name: "Morocco",  shortName: "MAR", flagEmoji: "🇲🇦", confederation: "CAF",      fifaRanking: 14  },
      { name: "Haiti",    shortName: "HAI", flagEmoji: "🇭🇹", confederation: "CONCACAF", fifaRanking: 100 },
      { name: "Scotland", shortName: "SCO", flagEmoji: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", confederation: "UEFA",     fifaRanking: 46  },
    ],
  },
  {
    name: "D",
    teams: [
      { name: "USA",       shortName: "USA", flagEmoji: "🇺🇸", confederation: "CONCACAF", fifaRanking: 13  },
      { name: "Paraguay",  shortName: "PAR", flagEmoji: "🇵🇾", confederation: "CONMEBOL", fifaRanking: 58  },
      { name: "Australia", shortName: "AUS", flagEmoji: "🇦🇺", confederation: "AFC",      fifaRanking: 23  },
      { name: "Türkiye",   shortName: "TUR", flagEmoji: "🇹🇷", confederation: "UEFA",     fifaRanking: 29  },
    ],
  },
  {
    name: "E",
    teams: [
      { name: "Germany",     shortName: "GER", flagEmoji: "🇩🇪", confederation: "UEFA", fifaRanking: 16  },
      { name: "Ivory Coast", shortName: "CIV", flagEmoji: "🇨🇮", confederation: "CAF",  fifaRanking: 17  },
      { name: "Ecuador",     shortName: "ECU", flagEmoji: "🇪🇨", confederation: "CONMEBOL", fifaRanking: 32 },
      { name: "Curaçao",     shortName: "CUW", flagEmoji: "🇨🇼", confederation: "CONCACAF", fifaRanking: 110 },
    ],
  },
  {
    name: "F",
    teams: [
      { name: "Netherlands", shortName: "NED", flagEmoji: "🇳🇱", confederation: "UEFA", fifaRanking: 7  },
      { name: "Japan",       shortName: "JPN", flagEmoji: "🇯🇵", confederation: "AFC",  fifaRanking: 18 },
      { name: "Sweden",      shortName: "SWE", flagEmoji: "🇸🇪", confederation: "UEFA", fifaRanking: 25 },
      { name: "Tunisia",     shortName: "TUN", flagEmoji: "🇹🇳", confederation: "CAF",  fifaRanking: 30 },
    ],
  },
  {
    name: "G",
    teams: [
      { name: "Belgium",     shortName: "BEL", flagEmoji: "🇧🇪", confederation: "UEFA", fifaRanking: 4   },
      { name: "Egypt",       shortName: "EGY", flagEmoji: "🇪🇬", confederation: "CAF",  fifaRanking: 35  },
      { name: "Iran",        shortName: "IRN", flagEmoji: "🇮🇷", confederation: "AFC",  fifaRanking: 25  },
      { name: "New Zealand", shortName: "NZL", flagEmoji: "🇳🇿", confederation: "OFC",  fifaRanking: 102 },
    ],
  },
  {
    name: "H",
    teams: [
      { name: "Spain",        shortName: "ESP", flagEmoji: "🇪🇸", confederation: "UEFA",     fifaRanking: 3  },
      { name: "Uruguay",      shortName: "URU", flagEmoji: "🇺🇾", confederation: "CONMEBOL", fifaRanking: 12 },
      { name: "Saudi Arabia", shortName: "KSA", flagEmoji: "🇸🇦", confederation: "AFC",      fifaRanking: 56 },
      { name: "Cape Verde",   shortName: "CPV", flagEmoji: "🇨🇻", confederation: "CAF",      fifaRanking: 80 },
    ],
  },
  {
    name: "I",
    teams: [
      { name: "France",  shortName: "FRA", flagEmoji: "🇫🇷", confederation: "UEFA", fifaRanking: 2  },
      { name: "Senegal", shortName: "SEN", flagEmoji: "🇸🇳", confederation: "CAF",  fifaRanking: 20 },
      { name: "Norway",  shortName: "NOR", flagEmoji: "🇳🇴", confederation: "UEFA", fifaRanking: 35 },
      { name: "Iraq",    shortName: "IRQ", flagEmoji: "🇮🇶", confederation: "AFC",  fifaRanking: 70 },
    ],
  },
  {
    name: "J",
    teams: [
      { name: "Argentina", shortName: "ARG", flagEmoji: "🇦🇷", confederation: "CONMEBOL", fifaRanking: 1  },
      { name: "Austria",   shortName: "AUT", flagEmoji: "🇦🇹", confederation: "UEFA",     fifaRanking: 27 },
      { name: "Algeria",   shortName: "ALG", flagEmoji: "🇩🇿", confederation: "CAF",      fifaRanking: 42 },
      { name: "Jordan",    shortName: "JOR", flagEmoji: "🇯🇴", confederation: "AFC",      fifaRanking: 80 },
    ],
  },
  {
    name: "K",
    teams: [
      { name: "Portugal",   shortName: "POR", flagEmoji: "🇵🇹", confederation: "UEFA",     fifaRanking: 6  },
      { name: "Colombia",   shortName: "COL", flagEmoji: "🇨🇴", confederation: "CONMEBOL", fifaRanking: 9  },
      { name: "Uzbekistan", shortName: "UZB", flagEmoji: "🇺🇿", confederation: "AFC",      fifaRanking: 70 },
      { name: "DR Congo",   shortName: "COD", flagEmoji: "🇨🇩", confederation: "CAF",      fifaRanking: 60 },
    ],
  },
  {
    name: "L",
    teams: [
      { name: "England", shortName: "ENG", flagEmoji: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", confederation: "UEFA",     fifaRanking: 5  },
      { name: "Croatia", shortName: "CRO", flagEmoji: "🇭🇷", confederation: "UEFA",     fifaRanking: 10 },
      { name: "Ghana",   shortName: "GHA", flagEmoji: "🇬🇭", confederation: "CAF",      fifaRanking: 60 },
      { name: "Panama",  shortName: "PAN", flagEmoji: "🇵🇦", confederation: "CONCACAF", fifaRanking: 43 },
    ],
  },
];

// Knockout bracket match slots
const KNOCKOUT_MATCHES: Array<{
  round: MatchRound;
  matchNumber: number;
  homeTeamSlot: string;
  awayTeamSlot: string;
}> = [
  // Round of 32 (matches 73-88)
  ...([
    ["1A", "2C"],
    ["1B", "2D"],
    ["1C", "2A"],
    ["1D", "2B"],
    ["1E", "2G"],
    ["1F", "2H"],
    ["1G", "2E"],
    ["1H", "2F"],
    ["1I", "2K"],
    ["1J", "2L"],
    ["1K", "2I"],
    ["1L", "2J"],
    ["1A/B", "3rd-1"],
    ["1C/D", "3rd-2"],
    ["1E/F", "3rd-3"],
    ["1G/H/I/J/K/L", "3rd-4"],
  ] as [string, string][]).map(([h, a], i) => ({
    round: "ROUND_OF_32" as MatchRound,
    matchNumber: 73 + i,
    homeTeamSlot: h,
    awayTeamSlot: a,
  })),

  // Round of 16 (matches 89-96)
  ...([
    ["W(R32-1)", "W(R32-2)"],
    ["W(R32-3)", "W(R32-4)"],
    ["W(R32-5)", "W(R32-6)"],
    ["W(R32-7)", "W(R32-8)"],
    ["W(R32-9)", "W(R32-10)"],
    ["W(R32-11)", "W(R32-12)"],
    ["W(R32-13)", "W(R32-14)"],
    ["W(R32-15)", "W(R32-16)"],
  ] as [string, string][]).map(([h, a], i) => ({
    round: "ROUND_OF_16" as MatchRound,
    matchNumber: 89 + i,
    homeTeamSlot: h,
    awayTeamSlot: a,
  })),

  // Quarterfinals (matches 97-100)
  ...([
    ["W(R16-1)", "W(R16-2)"],
    ["W(R16-3)", "W(R16-4)"],
    ["W(R16-5)", "W(R16-6)"],
    ["W(R16-7)", "W(R16-8)"],
  ] as [string, string][]).map(([h, a], i) => ({
    round: "QUARTERFINAL" as MatchRound,
    matchNumber: 97 + i,
    homeTeamSlot: h,
    awayTeamSlot: a,
  })),

  // Semifinals (matches 101-102)
  ...([
    ["W(QF-1)", "W(QF-2)"],
    ["W(QF-3)", "W(QF-4)"],
  ] as [string, string][]).map(([h, a], i) => ({
    round: "SEMIFINAL" as MatchRound,
    matchNumber: 101 + i,
    homeTeamSlot: h,
    awayTeamSlot: a,
  })),

  // Third place (match 103)
  {
    round: "THIRD_PLACE" as MatchRound,
    matchNumber: 103,
    homeTeamSlot: "L(SF-1)",
    awayTeamSlot: "L(SF-2)",
  },

  // Final (match 104)
  {
    round: "FINAL" as MatchRound,
    matchNumber: 104,
    homeTeamSlot: "W(SF-1)",
    awayTeamSlot: "W(SF-2)",
  },
];

async function main() {
  console.log("🌱 Seeding World Cup Challenge 2026...");

  // ── Create Tournament ───────────────────────
  const tournament = await prisma.tournament.upsert({
    where: { slug: "world-cup-2026" },
    create: {
      name: "FIFA World Cup 2026",
      slug: "world-cup-2026",
      year: 2026,
      hostCountry: "USA, Canada, Mexico",
      status: "UPCOMING",
      groupStageStartsAt: new Date("2026-06-11T12:00:00Z"),
      knockoutStartsAt: new Date("2026-07-02T12:00:00Z"),
      finalAt: new Date("2026-07-19T20:00:00Z"),
    },
    update: {},
  });
  console.log(`✅ Tournament: ${tournament.name}`);

  // ── Create Groups, Teams, and Group Matches ──
  let matchNumber = 1;

  for (const groupDef of GROUPS) {
    const group = await prisma.group.upsert({
      where: { tournamentId_name: { tournamentId: tournament.id, name: groupDef.name } },
      create: { tournamentId: tournament.id, name: groupDef.name },
      update: {},
    });

    const teamIds: string[] = [];
    for (const [seed, teamDef] of groupDef.teams.entries()) {
      const team = await prisma.team.upsert({
        where: {
          tournamentId_shortName: {
            tournamentId: tournament.id,
            shortName: teamDef.shortName,
          },
        },
        create: {
          tournamentId: tournament.id,
          name: teamDef.name,
          shortName: teamDef.shortName,
          flagEmoji: teamDef.flagEmoji,
          confederation: teamDef.confederation,
          fifaRanking: teamDef.fifaRanking,
        },
        update: {},
      });

      await prisma.groupTeam.upsert({
        where: { groupId_teamId: { groupId: group.id, teamId: team.id } },
        create: { groupId: group.id, teamId: team.id, seed: seed + 1 },
        update: {},
      });

      teamIds.push(team.id);
    }

    // Create 6 group matches (round-robin)
    const matchups = [
      [0, 1], [2, 3], // Matchday 1
      [0, 2], [1, 3], // Matchday 2
      [0, 3], [1, 2], // Matchday 3
    ];

    for (const [hi, ai] of matchups) {
      const existing = await prisma.match.findFirst({
        where: {
          tournamentId: tournament.id,
          groupId: group.id,
          homeTeamId: teamIds[hi],
          awayTeamId: teamIds[ai],
        },
      });

      if (!existing) {
        await prisma.match.create({
          data: {
            tournamentId: tournament.id,
            groupId: group.id,
            round: "GROUP",
            matchNumber: matchNumber++,
            homeTeamId: teamIds[hi],
            awayTeamId: teamIds[ai],
            status: "SCHEDULED",
          },
        });
      } else {
        matchNumber++;
      }
    }

    console.log(`  ✅ Group ${groupDef.name}: ${groupDef.teams.map((t) => t.shortName).join(", ")}`);
  }

  // ── Create Knockout Match Shells ─────────────
  for (const km of KNOCKOUT_MATCHES) {
    const existing = await prisma.match.findFirst({
      where: { tournamentId: tournament.id, matchNumber: km.matchNumber },
    });

    if (!existing) {
      await prisma.match.create({
        data: {
          tournamentId: tournament.id,
          round: km.round,
          matchNumber: km.matchNumber,
          homeTeamSlot: km.homeTeamSlot,
          awayTeamSlot: km.awayTeamSlot,
          status: "SCHEDULED",
        },
      });
    }
  }
  console.log("✅ Knockout bracket matches created (73-104)");

  // ── Default Scoring Rules ────────────────────
  const defaultRules = await prisma.scoringRuleSet.findFirst({
    where: { isDefault: true },
  });
  if (!defaultRules) {
    await prisma.scoringRuleSet.create({
      data: {
        name: "Default",
        isDefault: true,
        correctGroupWinner: 8,
        correctGroupRunnerUp: 6,
        correctGroupThird: 4,
        exactGroupOrder: 10,
        correctThirdQualifier: 6,
        correctRoundOf32: 10,
        correctRoundOf16: 20,
        correctQuarterfinal: 40,
        correctSemifinal: 80,
        correctThirdPlace: 40,
        correctFinal: 120,
        championBonus: 100,
      },
    });
    console.log("✅ Default scoring rules created");
  }

  // ── Demo Users ───────────────────────────────
  const password = await bcrypt.hash("password123", 12);

  const adminUser = await prisma.user.upsert({
    where: { email: "admin@wcc2026.com" },
    create: {
      name: "Admin",
      email: "admin@wcc2026.com",
      passwordHash: password,
    },
    update: {},
  });

  // Grant admin role
  await prisma.adminUserRole.upsert({
    where: { userId_role: { userId: adminUser.id, role: "SUPER_ADMIN" } },
    create: { userId: adminUser.id, role: "SUPER_ADMIN" },
    update: {},
  });

  const demoUser = await prisma.user.upsert({
    where: { email: "demo@wcc2026.com" },
    create: {
      name: "Demo Player",
      email: "demo@wcc2026.com",
      passwordHash: password,
    },
    update: {},
  });

  const demoUser2 = await prisma.user.upsert({
    where: { email: "player2@wcc2026.com" },
    create: {
      name: "Soccer Fan",
      email: "player2@wcc2026.com",
      passwordHash: password,
    },
    update: {},
  });

  console.log("✅ Demo users created (admin@wcc2026.com, demo@wcc2026.com — password: password123)");

  // ── Demo Entries ─────────────────────────────
  const demoEntry = await prisma.entry.upsert({
    where: { id: "demo-entry-001" },
    create: {
      id: "demo-entry-001",
      tournamentId: tournament.id,
      userId: demoUser.id,
      name: "Demo Player's Picks",
      status: "DRAFT",
    },
    update: {},
  });

  // ── Demo Pool ────────────────────────────────
  let demoPool = await prisma.pool.findFirst({ where: { slug: "world-cup-office-pool" } });
  if (!demoPool) {
    demoPool = await prisma.pool.create({
      data: {
        tournamentId: tournament.id,
        ownerId: adminUser.id,
        name: "World Cup Office Pool",
        description: "The official WCC 2026 demo pool. Everyone welcome!",
        slug: "world-cup-office-pool",
        isPublic: true,
        maxEntriesPerUser: 1,
        allowLateEntries: false,
      },
    });

    // Scoring rules for demo pool
    await prisma.scoringRuleSet.create({
      data: {
        poolId: demoPool.id,
        name: "Office Pool Rules",
        isDefault: false,
        correctGroupWinner: 8,
        correctGroupRunnerUp: 6,
        correctGroupThird: 4,
        exactGroupOrder: 10,
        correctThirdQualifier: 6,
        correctRoundOf32: 10,
        correctRoundOf16: 20,
        correctQuarterfinal: 40,
        correctSemifinal: 80,
        correctThirdPlace: 40,
        correctFinal: 120,
        championBonus: 100,
      },
    });

    // Add members
    await prisma.poolMembership.createMany({
      data: [
        { poolId: demoPool.id, userId: adminUser.id, role: "OWNER" },
        { poolId: demoPool.id, userId: demoUser.id, role: "MEMBER" },
        { poolId: demoPool.id, userId: demoUser2.id, role: "MEMBER" },
      ],
      skipDuplicates: true,
    });

    // Add demo entry to pool
    await prisma.poolEntry.upsert({
      where: { poolId_entryId: { poolId: demoPool.id, entryId: demoEntry.id } },
      create: { poolId: demoPool.id, entryId: demoEntry.id, userId: demoUser.id },
      update: {},
    });

    console.log("✅ Demo pool created: World Cup Office Pool (slug: world-cup-office-pool)");
  }

  console.log("\n🎉 Seed complete!");
  console.log("\nDemo accounts:");
  console.log("  admin@wcc2026.com / password123  (admin access)");
  console.log("  demo@wcc2026.com / password123");
  console.log("  player2@wcc2026.com / password123");
  console.log("\nTournament slug: world-cup-2026");
  console.log("Demo pool slug: world-cup-office-pool");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
