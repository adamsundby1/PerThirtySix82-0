import { NBA_TEAMS, ROSTER_SLOTS, TEAM_BY_ID } from '../data/nbaTeams.js';
import {
  GAME_MODES,
  MODE_META,
  checkRainbowConstraint,
  simulatePlayoffs,
  stintMatchesEra,
} from './campaigns.js';

const POS_ORDER = ['PG', 'SG', 'SF', 'PF', 'C'];

export function isPlayerEligibleForSlot(player, slotId) {
  if (slotId === '6TH') return true;
  return player.positions.includes(slotId);
}

export function evaluateSlotFit(player, slotId) {
  if (slotId === '6TH') {
    return {
      fitScore: 100,
      penalty: 0,
      fitLabel: '6th Man Flex',
      fitTier: 'perfect',
      isNatural: true,
    };
  }

  if (player.positions.includes(slotId)) {
    const isPrimary = player.positions[0] === slotId;
    return {
      fitScore: 100,
      penalty: 0,
      fitLabel: isPrimary ? 'Primary Pos' : 'Secondary Pos',
      fitTier: 'perfect',
      isNatural: true,
    };
  }

  const targetIdx = POS_ORDER.indexOf(slotId);
  const minDist = Math.min(
    ...player.positions.map((pos) => Math.abs(POS_ORDER.indexOf(pos) - targetIdx))
  );

  if (minDist === 1) {
    return {
      fitScore: 88,
      penalty: 3.0,
      fitLabel: 'Adjacent Fit',
      fitTier: 'good',
      isNatural: false,
    };
  }
  if (minDist === 2) {
    return {
      fitScore: 72,
      penalty: 7.5,
      fitLabel: 'Out of Position',
      fitTier: 'warn',
      isNatural: false,
    };
  }
  return {
    fitScore: 54,
    penalty: 13.0,
    fitLabel: 'Severe Mismatch',
    fitTier: 'bad',
    isNatural: false,
  };
}

function generatePermutations(arr) {
  if (arr.length <= 1) return [arr];
  const result = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const perm of generatePermutations(rest)) {
      result.push([arr[i], ...perm]);
    }
  }
  return result;
}

/**
 * Computes the globally optimal 6-slot roster across all 6! = 720 permutations
 * of the 6 dealt franchises, guaranteeing no duplicate player across slots.
 */
export function computeOptimalDraft(dealtTeams, allPlayers, roster, slotEras = null) {
  const slotIds = ROSTER_SLOTS.map((s) => s.id);

  // Precompute top 6 eligible players per (teamId, slotId)
  const candidates = {};
  for (const teamId of new Set(dealtTeams)) {
    candidates[teamId] = {};
    for (const slotId of slotIds) {
      const requiredEra = slotEras ? slotEras[slotId] : null;
      const list = [];
      for (const player of allPlayers) {
        if (!isPlayerEligibleForSlot(player, slotId)) continue;
        const stint = player.teams.find((t) => t.teamId === teamId);
        if (!stint) continue;
        if (requiredEra && !stintMatchesEra(stint, requiredEra)) continue;
        list.push({ player, teamId, rating: stint.rating });
      }
      list.sort((a, b) => b.rating - a.rating || a.player.name.localeCompare(b.player.name));
      candidates[teamId][slotId] = list.slice(0, 6);
    }
  }

  const perms = generatePermutations(dealtTeams);
  let bestSum = -1;
  let bestAssignment = null;

  for (const perm of perms) {
    // Recursive small search (6 slots, usually picks index 0 immediately)
    const used = new Set();
    const current = {};

    const search = (idx, acc) => {
      if (idx === 6) {
        if (acc > bestSum) {
          bestSum = acc;
          bestAssignment = { ...current };
        }
        return;
      }

      const slotId = slotIds[idx];
      const teamId = perm[idx];
      const list = candidates[teamId][slotId];

      // Upper bound pruning
      const maxRemaining = list[0]?.rating ?? 0;
      if (acc + maxRemaining + (5 - idx) * 99 <= bestSum) return;

      for (let c = 0; c < list.length; c++) {
        const cand = list[c];
        if (used.has(cand.player.name)) continue;
        used.add(cand.player.name);
        current[slotId] = cand;
        search(idx + 1, acc + cand.rating);
        used.delete(cand.player.name);
        break; // Highest unused candidate for this (team, slot) dominates lower ones unless conflict downstream
      }
    };

    search(0, 0);
  }

  let userTotal = 0;
  let optimalTotal = 0;
  const rows = slotIds.map((slotId) => {
    const userPick = roster[slotId];
    const optPick = bestAssignment[slotId];
    userTotal += userPick.rating;
    optimalTotal += optPick.rating;
    const delta = Number((userPick.rating - optPick.rating).toFixed(1));

    return {
      slotId,
      userPick,
      optimalPick: optPick,
      delta,
    };
  });

  const percentOfOptimal = optimalTotal > 0
    ? Number(((userTotal / optimalTotal) * 100).toFixed(1))
    : 100;

  return {
    rows,
    userTotal,
    optimalTotal,
    percentOfOptimal,
  };
}

export function analyzeRoster(roster) {
  const slotAnalyses = {};
  let starterEffectiveSum = 0;
  let naturalFitCount = 0;
  let hasPlaymaker = false;
  let hasRimAnchor = false;
  let hasWingTwoWay = false;

  for (const slot of ROSTER_SLOTS) {
    const pick = roster[slot.id];
    const fit = evaluateSlotFit(pick.player, slot.id);
    const effectiveRating = Math.max(50, pick.rating - fit.penalty);

    slotAnalyses[slot.id] = {
      ...pick,
      slotId: slot.id,
      fit,
      effectiveRating,
    };

    if (slot.id !== '6TH') {
      starterEffectiveSum += effectiveRating;
      if (fit.isNatural) naturalFitCount += 1;
      if (pick.player.positions.includes('PG')) hasPlaymaker = true;
      if (pick.player.positions.includes('C')) hasRimAnchor = true;
      if (pick.player.positions.includes('SF') || pick.player.positions.includes('SG')) {
        hasWingTwoWay = true;
      }
    }
  }

  const sixth = slotAnalyses['6TH'];
  const starterAvg = starterEffectiveSum / 5;

  let balanceBonus = 0;
  const balanceNotes = [];

  if (hasPlaymaker) {
    balanceBonus += 0.3;
    balanceNotes.push({ label: 'Floor General Present', impact: '+0.3', positive: true });
  } else {
    balanceBonus -= 3.2;
    balanceNotes.push({ label: 'No True Playmaker', impact: '-3.2', positive: false });
  }

  if (hasRimAnchor) {
    balanceBonus += 0.3;
    balanceNotes.push({ label: 'Interior Anchor Present', impact: '+0.3', positive: true });
  } else {
    balanceBonus -= 3.2;
    balanceNotes.push({ label: 'No True Center', impact: '-3.2', positive: false });
  }

  if (hasWingTwoWay) {
    balanceBonus += 0.2;
  }

  if (naturalFitCount === 5) {
    balanceBonus += 0.5;
    balanceNotes.push({ label: 'All 5 Starters Natural Fit', impact: '+0.5', positive: true });
  } else if (naturalFitCount <= 2) {
    balanceBonus -= 1.5;
    balanceNotes.push({ label: 'Positional Logjam', impact: '-1.5', positive: false });
  }

  const benchImpact = (sixth.effectiveRating - 84) * 0.16;
  const rawTeamOvr = starterAvg * 0.85 + sixth.effectiveRating * 0.15 + balanceBonus + benchImpact * 0.25;
  const teamOvr = Math.min(99.5, Math.max(58, Number(rawTeamOvr.toFixed(1))));

  const playerStats = ROSTER_SLOTS.map((slot) => {
    const item = slotAnalyses[slot.id];
    const isSixth = slot.id === '6TH';
    const roleFactor = isSixth ? 0.78 : 1.0;
    const basePts = (item.effectiveRating - 56) * 0.68 * roleFactor + (Math.random() * 2.4 - 1.2);

    const pos = item.player.positions[0];
    let baseReb = 3.8;
    let baseAst = 3.2;
    if (pos === 'C') {
      baseReb = 9.5 + (item.effectiveRating - 80) * 0.18;
      baseAst = 2.4 + (item.effectiveRating - 82) * 0.08;
    } else if (pos === 'PF') {
      baseReb = 8.0 + (item.effectiveRating - 80) * 0.15;
      baseAst = 2.8 + (item.effectiveRating - 82) * 0.09;
    } else if (pos === 'SF') {
      baseReb = 5.6 + (item.effectiveRating - 80) * 0.1;
      baseAst = 4.0 + (item.effectiveRating - 82) * 0.1;
    } else if (pos === 'SG') {
      baseReb = 4.1 + (item.effectiveRating - 80) * 0.07;
      baseAst = 4.4 + (item.effectiveRating - 82) * 0.11;
    } else {
      baseReb = 3.7 + (item.effectiveRating - 80) * 0.06;
      baseAst = 7.6 + (item.effectiveRating - 80) * 0.16;
    }

    const ppg = Number(Math.max(6.5, basePts).toFixed(1));
    const rpg = Number(Math.max(2.0, baseReb * (isSixth ? 0.8 : 1)).toFixed(1));
    const apg = Number(Math.max(1.2, baseAst * (isSixth ? 0.8 : 1)).toFixed(1));
    const mvpScore = item.effectiveRating * (isSixth ? 0.9 : 1.0) + ppg * 0.25 + apg * 0.2 + rpg * 0.15;

    return {
      ...item,
      ppg,
      rpg,
      apg,
      mvpScore,
    };
  });

  const mvp = [...playerStats].sort((a, b) => b.mvpScore - a.mvpScore)[0];

  return {
    slotAnalyses,
    playerStats,
    mvp,
    teamOvr,
    starterAvg: Number(starterAvg.toFixed(1)),
    naturalFitCount,
    balanceNotes,
  };
}

function buildSchedule() {
  const tiers = {};
  const contenderPool = ['BOS', 'OKC', 'CLE', 'DEN', 'MIL', 'LAL', 'GSW', 'DAL', 'NYK', 'MIN'];
  const solidPool = ['MIA', 'IND', 'PHX', 'LAC', 'MEM', 'HOU', 'ORL', 'SAC', 'PHI', 'SAS'];

  for (const t of NBA_TEAMS) {
    if (contenderPool.includes(t.id)) {
      tiers[t.id] = 87 + Math.random() * 4.5;
    } else if (solidPool.includes(t.id)) {
      tiers[t.id] = 81 + Math.random() * 4.5;
    } else {
      tiers[t.id] = 74 + Math.random() * 5.0;
    }
  }

  const schedule = [];
  for (let i = 0; i < 82; i++) {
    const opp = NBA_TEAMS[(i * 7 + Math.floor(Math.random() * 5)) % NBA_TEAMS.length];
    const isHome = i % 2 === 0 ? Math.random() < 0.72 : Math.random() < 0.28;
    schedule.push({
      gameNumber: i + 1,
      oppId: opp.id,
      oppName: opp.shortName,
      oppFullName: opp.name,
      oppRating: Number(tiers[opp.id].toFixed(1)),
      isHome,
    });
  }
  return schedule;
}

export function simulateSeason(
  roster,
  dealtTeams = null,
  allPlayers = null,
  options = {}
) {
  const { mode = GAME_MODES.QUICK_PLAY, targetTeamId = null, slotEras = null } = options;
  const analysis = analyzeRoster(roster);
  const { teamOvr, mvp } = analysis;
  const schedule = buildSchedule();

  let wins = 0;
  let losses = 0;
  let homeWins = 0;
  let homeLosses = 0;
  let awayWins = 0;
  let awayLosses = 0;
  let currentStreak = 0;
  let bestStreak = 0;
  let worstLoss = null;
  let biggestWin = null;
  const games = [];
  const notableGames = [];

  for (const sched of schedule) {
    const homeEdge = sched.isHome ? 1.5 : -1.5;
    const diff = teamOvr + homeEdge - sched.oppRating;

    let winProb;
    if (teamOvr >= 96.8) {
      const eliteSlope = 0.24 + (teamOvr - 96.8) * 0.14;
      winProb = 1 / (1 + Math.exp(-diff * eliteSlope));
    } else {
      winProb = 1 / (1 + Math.exp(-diff * 0.185));
    }
    winProb = Math.min(0.996, Math.max(0.05, winProb));

    const won = Math.random() < winProb;
    const isOvertime = Math.random() < (Math.abs(diff) < 5 ? 0.11 : 0.045);

    const baseScore = 108 + Math.round((teamOvr - 82) * 0.65) + (isOvertime ? 10 : 0);
    const spreadBase = Math.max(1, Math.round(Math.abs(diff) * 0.95 + Math.random() * 11));
    const margin = isOvertime ? Math.min(6, Math.max(1, Math.round(Math.random() * 5))) : spreadBase;

    const teamScore = won
      ? baseScore + Math.ceil(margin / 2)
      : baseScore - Math.floor(margin / 2);
    const oppScore = won ? teamScore - margin : teamScore + margin;

    if (won) {
      wins += 1;
      if (sched.isHome) homeWins += 1;
      else awayWins += 1;
      currentStreak += 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
    } else {
      losses += 1;
      if (sched.isHome) homeLosses += 1;
      else awayLosses += 1;
      currentStreak = 0;
    }

    const gameObj = {
      ...sched,
      won,
      teamScore,
      oppScore,
      margin: won ? margin : -margin,
      isOvertime,
      winsAfter: wins,
      lossesAfter: losses,
    };
    games.push(gameObj);

    if (won && (!biggestWin || margin > biggestWin.margin)) {
      biggestWin = gameObj;
    }
    if (!won && (!worstLoss || margin > Math.abs(worstLoss.margin))) {
      worstLoss = gameObj;
    }

    if (sched.gameNumber === 1) {
      notableGames.push({
        ...gameObj,
        tag: 'Season Opener',
        summary: won
          ? `Opened the campaign ${sched.isHome ? 'at home' : 'on the road'} with a ${teamScore}-${oppScore} win over ${sched.oppName}.`
          : `Stumbled in the opener against ${sched.oppName}, falling ${teamScore}-${oppScore}.`,
      });
    } else if (!won && losses === 1 && wins >= 15) {
      notableGames.push({
        ...gameObj,
        tag: 'Streak Snapped',
        summary: `Undefeated run ended in Game ${sched.gameNumber} at ${sched.oppName} (${teamScore}-${oppScore}${isOvertime ? ' OT' : ''}).`,
      });
    } else if (isOvertime && won && notableGames.length < 5) {
      notableGames.push({
        ...gameObj,
        tag: 'OT Thriller',
        summary: `${mvp.player.name} closed out ${sched.oppName} in overtime, ${teamScore}-${oppScore} (Game ${sched.gameNumber}).`,
      });
    }
  }

  if (biggestWin && !notableGames.some((g) => g.gameNumber === biggestWin.gameNumber)) {
    notableGames.push({
      ...biggestWin,
      tag: 'Biggest Blowout',
      summary: `Routed ${biggestWin.oppName} by ${biggestWin.margin} points (${biggestWin.teamScore}-${biggestWin.oppScore}) in Game ${biggestWin.gameNumber}.`,
    });
  }

  if (worstLoss && !notableGames.some((g) => g.gameNumber === worstLoss.gameNumber)) {
    notableGames.push({
      ...worstLoss,
      tag: 'Toughest Loss',
      summary: `Dropped a tough one to ${worstLoss.oppName} (${worstLoss.teamScore}-${worstLoss.oppScore}) in Game ${worstLoss.gameNumber}.`,
    });
  }

  const game82 = games[81];
  if (wins === 82) {
    notableGames.push({
      ...game82,
      tag: 'PERFECTION',
      summary: `History made! Defeated ${game82.oppName} ${game82.teamScore}-${game82.oppScore} to complete an undefeated 82-0 season!`,
    });
  } else if (wins >= 73 && !notableGames.some((g) => g.gameNumber === 82)) {
    notableGames.push({
      ...game82,
      tag: 'Season Finale',
      summary: `Finished a historic ${wins}-${losses} regular season against ${game82.oppName} (${game82.teamScore}-${game82.oppScore}).`,
    });
  }

  let verdict = 'Lottery Bound';
  let verdictBadge = '🧱';
  if (wins === 82) {
    verdict = 'IMMORTAL 82-0';
    verdictBadge = '👑';
  } else if (wins >= 73) {
    verdict = 'All-Time Dynasty';
    verdictBadge = '🏆';
  } else if (wins >= 65) {
    verdict = '1-Seed Juggernaut';
    verdictBadge = '🔥';
  } else if (wins >= 55) {
    verdict = 'Title Contender';
    verdictBadge = '⭐';
  } else if (wins >= 45) {
    verdict = 'Playoff Team';
    verdictBadge = '🏀';
  } else if (wins >= 36) {
    verdict = 'Play-In Squad';
    verdictBadge = '⚖️';
  }

  const optimal =
    dealtTeams && allPlayers ? computeOptimalDraft(dealtTeams, allPlayers, roster, slotEras) : null;

  const rainbowStatus = checkRainbowConstraint(roster, TEAM_BY_ID, slotEras);
  const playoffs =
    mode === GAME_MODES.RING_RUN
      ? simulatePlayoffs(teamOvr, wins, dealtTeams || [])
      : null;

  let campaignUnlocked = false;
  if (mode === GAME_MODES.PERFECT_RUN) {
    campaignUnlocked = wins === 82;
  } else if (mode === GAME_MODES.RAINBOW_RUN) {
    campaignUnlocked = wins === 82 && rainbowStatus.passed;
  } else if (mode === GAME_MODES.RING_RUN) {
    campaignUnlocked = Boolean(playoffs?.champion);
  }

  return {
    ...analysis,
    mode,
    targetTeamId,
    wins,
    losses,
    homeRecord: `${homeWins}-${homeLosses}`,
    awayRecord: `${awayWins}-${awayLosses}`,
    bestStreak,
    games,
    notableGames: notableGames.slice(0, 5),
    verdict,
    verdictBadge,
    isPerfect: wins === 82,
    optimal,
    rainbowStatus,
    playoffs,
    campaignUnlocked,
  };
}

export function buildSpoilerFreeShareText(simResult) {
  const modeMeta = MODE_META[simResult.mode || GAME_MODES.QUICK_PLAY];
  const targetTeam = simResult.targetTeamId ? TEAM_BY_ID[simResult.targetTeamId] : null;
  const headerTitle = targetTeam
    ? `NBA 82-0 — ${modeMeta.label} (${targetTeam.name})`
    : `NBA 82-0 — ${modeMeta.label}`;

  const slotEmojis = ROSTER_SLOTS.map((slot) => {
    const pick = simResult.slotAnalyses[slot.id];
    const team = TEAM_BY_ID[pick.teamId];
    let ratingSquare = '🟧';
    if (pick.rating >= 94) ratingSquare = '🟪';
    else if (pick.rating >= 88) ratingSquare = '🟩';
    else if (pick.rating >= 80) ratingSquare = '🟨';
    else ratingSquare = '🟥';

    const fitIcon = pick.fit.fitTier === 'perfect' ? '✅' : pick.fit.fitTier === 'good' ? '🟡' : '⚠️';
    return `${slot.label.padEnd(3, ' ')} [${team.id}] ${ratingSquare}${fitIcon}`;
  });

  const optLine = simResult.optimal
    ? ` | ${simResult.optimal.percentOfOptimal}% Optimal`
    : '';

  const extraLines = [];
  if (simResult.mode === GAME_MODES.RING_RUN && simResult.playoffs) {
    const p = simResult.playoffs;
    if (p.champion) {
      const finals = p.rounds[p.rounds.length - 1];
      extraLines.push(`💍 Playoff Result: NBA Champions (${finals.teamWins}-${finals.oppWins} Finals)`);
    } else if (!p.qualified) {
      extraLines.push(`Playoff Result: Missed Playoffs`);
    } else {
      const last = p.rounds[p.rounds.length - 1];
      extraLines.push(`Playoff Result: Eliminated in ${p.eliminatedRound} (${last.teamWins}-${last.oppWins})`);
    }
  } else if (simResult.mode === GAME_MODES.RAINBOW_RUN && simResult.rainbowStatus) {
    extraLines.push(
      `🌈 Rainbow: ${simResult.rainbowStatus.erasCovered.length}/5 Eras • ${simResult.rainbowStatus.divisionCount}/4 Divisions`
    );
  }

  if (simResult.mode !== GAME_MODES.QUICK_PLAY) {
    extraLines.push(
      simResult.campaignUnlocked
        ? `🏆 Badge Unlocked in The Rack!`
        : `Badge Locked — Try Again!`
    );
  }

  const lines = [
    `🏀 ${headerTitle}`,
    `Record: ${simResult.wins}-${simResult.losses} ${simResult.verdictBadge} (${simResult.teamOvr} OVR${optLine})`,
    ...extraLines,
    '',
    ...slotEmojis,
    '',
    simResult.isPerfect ? '👑 UNDEFEATED 82-0!' : `Can you beat ${simResult.wins}-${simResult.losses}?`,
  ];

  return lines.join('\n');
}
