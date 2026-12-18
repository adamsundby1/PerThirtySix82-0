import { NBA_TEAMS, TEAM_BY_ID } from '../data/nbaTeams.js';

export const GAME_MODES = {
  QUICK_PLAY: 'quick',
  PERFECT_RUN: 'perfect',
  RAINBOW_RUN: 'rainbow',
  RING_RUN: 'ring',
};

export const MODE_META = {
  [GAME_MODES.QUICK_PLAY]: {
    id: GAME_MODES.QUICK_PLAY,
    label: 'Quick Play',
    shortDesc: '6 random spins • Chase 82-0',
    accent: '#38bdf8',
  },
  [GAME_MODES.PERFECT_RUN]: {
    id: GAME_MODES.PERFECT_RUN,
    label: 'Perfect Run',
    shortDesc: 'Go 82-0 with every franchise',
    accent: '#22c55e',
  },
  [GAME_MODES.RAINBOW_RUN]: {
    id: GAME_MODES.RAINBOW_RUN,
    label: 'Rainbow Run',
    shortDesc: 'All 4 eras + 4 divisions & go 82-0',
    accent: '#ec4899',
  },
  [GAME_MODES.RING_RUN]: {
    id: GAME_MODES.RING_RUN,
    label: 'Ring Run',
    shortDesc: 'Survive 4 playoff rounds & win the Finals',
    accent: '#facc15',
  },
};

export const NBA_ERAS = [
  { id: 'Classic', label: 'Classic', shortLabel: 'Classic', sublabel: 'Pre-1990', color: '#f59e0b' },
  { id: '90s', label: "'90s", shortLabel: '90s', sublabel: '1990–1999', color: '#ef4444' },
  { id: '2000s-2010s', label: '2000s–10s', shortLabel: '00s-10s', sublabel: '2000–2019', color: '#38bdf8' },
  { id: 'Modern', label: 'Modern', shortLabel: '2020s', sublabel: '2020s+', color: '#a855f7' },
];

export const ERA_BY_ID = Object.fromEntries(NBA_ERAS.map((e) => [e.id, e]));

/**
 * Randomly assigns the 4 NBA eras to 4 of the 6 roster slots, leaving 2 slots unrestricted.
 * Returns a map: { PG: 'Classic' | null, SG: ..., SF: ..., PF: ..., C: ..., '6TH': ... }
 */
export function generateRainbowSlotEras() {
  const slotIds = ['PG', 'SG', 'SF', 'PF', 'C', '6TH'];
  const shuffledSlots = [...slotIds].sort(() => Math.random() - 0.5);
  const shuffledEras = [...NBA_ERAS].sort(() => Math.random() - 0.5);

  const assignment = {
    PG: null,
    SG: null,
    SF: null,
    PF: null,
    C: null,
    '6TH': null,
  };

  for (let i = 0; i < shuffledEras.length; i++) {
    assignment[shuffledSlots[i]] = shuffledEras[i].id;
  }

  return assignment;
}

const STORAGE_KEY = 'nba_82_0_campaign_progress_v1';

export function loadCampaignProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { perfect: [], rainbow: [], ring: [] };
    const parsed = JSON.parse(raw);
    return {
      perfect: Array.isArray(parsed.perfect) ? parsed.perfect : [],
      rainbow: Array.isArray(parsed.rainbow) ? parsed.rainbow : [],
      ring: Array.isArray(parsed.ring) ? parsed.ring : [],
    };
  } catch {
    return { perfect: [], rainbow: [], ring: [] };
  }
}

export function saveCampaignCompletion(mode, teamId) {
  const current = loadCampaignProgress();
  if (!teamId) return current;

  const key =
    mode === GAME_MODES.PERFECT_RUN
      ? 'perfect'
      : mode === GAME_MODES.RAINBOW_RUN
        ? 'rainbow'
        : mode === GAME_MODES.RING_RUN
          ? 'ring'
          : null;

  if (!key) return current;

  if (!current[key].includes(teamId)) {
    const updated = {
      ...current,
      [key]: [...current[key], teamId],
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
    return updated;
  }
  return current;
}

/**
 * Clean, isolated Rainbow Run constraint validator.
 * Requires:
 *  - At least 1 player from each of the 4 NBA eras (Classic, 90s, 2000s-2010s, Modern)
 *  - At least 4 distinct NBA divisions across the 6 roster picks
 */
export function checkRainbowConstraint(roster, teamById = TEAM_BY_ID) {
  const picks = Object.values(roster).filter(Boolean);
  const erasCoveredSet = new Set();
  const divisionsCoveredSet = new Set();

  for (const pick of picks) {
    if (pick.player?.era) {
      erasCoveredSet.add(pick.player.era);
    }
    const team = teamById[pick.teamId];
    if (team?.division) {
      divisionsCoveredSet.add(team.division);
    }
  }

  const requiredEras = NBA_ERAS.map((e) => e.id);
  const missingEras = requiredEras.filter((era) => !erasCoveredSet.has(era));
  const erasCovered = requiredEras.filter((era) => erasCoveredSet.has(era));
  const divisionsCovered = Array.from(divisionsCoveredSet);
  const requiredDivisions = 4;

  const passed =
    picks.length === 6 &&
    missingEras.length === 0 &&
    divisionsCovered.length >= requiredDivisions;

  return {
    passed,
    erasCovered,
    missingEras,
    divisionsCovered,
    divisionCount: divisionsCovered.length,
    requiredDivisions,
    pickCount: picks.length,
  };
}

/**
 * Simulates the 4-round NBA Playoffs (Best-of-7) for Ring Run mode.
 * Tuned to be noticeably harder than going 82-0: requires 42+ regular season wins
 * to qualify, heavily penalizes sub-96 OVR teams in later rounds, and pits the
 * Finals contender against a ~97.4 OVR juggernaut.
 */
export function simulatePlayoffs(teamOvr, regularSeasonWins, draftedTeamIds = []) {
  if (regularSeasonWins < 42) {
    return {
      qualified: false,
      champion: false,
      rounds: [],
      eliminatedRound: 'Missed Playoffs',
      summary: `Missed the playoffs (${regularSeasonWins} wins; 42+ required).`,
    };
  }

  const roundConfigs = [
    { name: 'First Round', short: 'R1', baseOppOvr: 89.0, steepPenalty: 0.3 },
    { name: 'Conf Semis', short: 'CSF', baseOppOvr: 93.0, steepPenalty: 0.5 },
    { name: 'Conf Finals', short: 'CF', baseOppOvr: 95.8, steepPenalty: 0.75 },
    { name: 'NBA Finals', short: 'FINALS', baseOppOvr: 98.2, steepPenalty: 1.0 },
  ];

  // Pick 4 distinct playoff opponents
  const oppPool = NBA_TEAMS.filter((t) => !draftedTeamIds.includes(t.id));
  const fallbackPool = oppPool.length >= 4 ? oppPool : NBA_TEAMS;
  const shuffledOpps = [...fallbackPool].sort(() => Math.random() - 0.5);

  const rounds = [];
  let champion = true;
  let eliminatedRound = null;

  for (let r = 0; r < roundConfigs.length; r++) {
    const cfg = roundConfigs[r];
    const opp = shuffledOpps[r % shuffledOpps.length];
    const oppOvr = Number((cfg.baseOppOvr + (Math.random() * 0.8 - 0.4)).toFixed(1));

    // Sub-96 teams face steep playoff pressure; 96+ still fight tight 7-game odds
    const gatePenalty = teamOvr < 96 ? (96 - teamOvr) * cfg.steepPenalty : 0;
    const effectivePlayoffOvr = teamOvr - gatePenalty;

    let teamWins = 0;
    let oppWins = 0;
    const games = [];

    // Best of 7 (2-2-1-1-1 home court format if teamOvr >= oppOvr)
    const higherSeed = regularSeasonWins >= 58;
    const homePattern = higherSeed
      ? [true, true, false, false, true, false, true]
      : [false, false, true, true, false, true, false];

    for (let g = 0; g < 7 && teamWins < 4 && oppWins < 4; g++) {
      const homeEdge = homePattern[g] ? 1.0 : -1.0;
      const diff = effectivePlayoffOvr + homeEdge - oppOvr;
      const gameProb = Math.min(0.92, Math.max(0.08, 1 / (1 + Math.exp(-diff * 0.24))));
      const won = Math.random() < gameProb;
      if (won) {
        teamWins += 1;
        games.push('W');
      } else {
        oppWins += 1;
        games.push('L');
      }
    }

    const wonSeries = teamWins === 4;
    rounds.push({
      roundNumber: r + 1,
      name: cfg.name,
      short: cfg.short,
      oppTeam: opp,
      oppOvr,
      teamWins,
      oppWins,
      wonSeries,
      games,
    });

    if (!wonSeries) {
      champion = false;
      eliminatedRound = cfg.name;
      break;
    }
  }

  const lastRound = rounds[rounds.length - 1];
  const summary = champion
    ? `NBA Champions! Defeated ${lastRound.oppTeam.shortName} ${lastRound.teamWins}-${lastRound.oppWins} in the Finals.`
    : `Eliminated in ${eliminatedRound} (${lastRound.teamWins}-${lastRound.oppWins} vs ${lastRound.oppTeam.shortName}).`;

  return {
    qualified: true,
    champion,
    rounds,
    eliminatedRound,
    summary,
  };
}
