const ALIAS_TO_CANONICAL = {
  'richard hamilton': 'Rip Hamilton',
  'ron artest': 'Metta World Peace',
  'metta sandiford artest': 'Metta World Peace',
  'enes kanter': 'Enes Freedom',
  'luguentz dort': 'Lu Dort',
  'louis williams': 'Lou Williams',
  'lloyd free': 'World B. Free',
  'anfernee hardaway': 'Penny Hardaway',
  'earvin johnson': 'Magic Johnson',
  'lew alcindor': 'Kareem Abdul-Jabbar',
  'christopher paul': 'Chris Paul',
  'steph curry': 'Stephen Curry',
  'shaq': "Shaquille O'Neal",
  'hakeem': 'Hakeem Olajuwon',
  'akeem olajuwon': 'Hakeem Olajuwon',
  'walt clyde frazier': 'Walt Frazier',
  'pete maravich': 'Pete Maravich',
  'pistol pete': 'Pete Maravich',
  'dr j': 'Julius Erving',
  'white chocolate': 'Jason Williams',
  'alexandre sarr': 'Alex Sarr',
  'amare stoudemire': 'Amare Stoudemire',
  'amar e stoudemire': 'Amare Stoudemire',
  'nate tiny archibald': 'Nate Archibald',
  'tiny archibald': 'Tiny Archibald',
  'peja': 'Peja Stojakovic',
  'nene hilario': 'Nene',
  'maybyner rodney hilario': 'Nene',
  'clifford robinson': 'Cliff Robinson',
  'bobby jones': 'Bobby Jones',
  'pj tucker': 'P.J. Tucker',
  'pj washington': 'P.J. Washington',
  'pj brown': 'P.J. Brown',
  'jr smith': 'J.R. Smith',
  'jj redick': 'JJ Redick',
  'jj barea': 'J.J. Barea',
  'cj mccollum': 'CJ McCollum',
  'rj barrett': 'RJ Barrett',
  'og anunoby': 'OG Anunoby',
  'oj mayo': 'O.J. Mayo',
  'bj armstrong': 'B.J. Armstrong',
  'dj augustin': 'D.J. Augustin',
  'tj mcconnell': 'T.J. McConnell',
  'tj ford': 'T.J. Ford',
  'ac green': 'A.C. Green',
  'kc jones': 'K.C. Jones',
  'ml carr': 'M.L. Carr',
};

export function normalizeText(str) {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’.`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function getGlobalPeakRating(player) {
  let max = 70;
  for (const t of player.teams) {
    if (t.rating > max) max = t.rating;
  }
  return max;
}

function scorePlayerMatch(normalizedQuery, playerNorm, globalPeak) {
  if (!normalizedQuery) return 0;
  const peakBonus = (globalPeak - 70) * 0.4;

  if (playerNorm === normalizedQuery) return 1000 + peakBonus;
  if (playerNorm.startsWith(normalizedQuery)) {
    return 850 + peakBonus - (playerNorm.length - normalizedQuery.length) * 0.3;
  }

  const words = playerNorm.split(' ');
  const queryWords = normalizedQuery.split(' ');

  // Word-prefix match (e.g. typing last name "jordan" or "antetokounmpo")
  for (let i = 0; i < words.length; i++) {
    if (words[i].startsWith(normalizedQuery)) {
      return 740 + peakBonus - i * 15 - (words[i].length - normalizedQuery.length) * 0.25;
    }
  }

  // Multi-word prefix match (e.g. "mic jor" -> "michael jordan")
  if (queryWords.length > 1 && queryWords.every((qw, idx) => words[idx]?.startsWith(qw))) {
    return 710 + peakBonus;
  }

  // Substring anywhere
  const subIdx = playerNorm.indexOf(normalizedQuery);
  if (subIdx !== -1) {
    return 600 + peakBonus - subIdx;
  }

  // Fuzzy edit-distance against full name or individual name tokens
  if (normalizedQuery.length >= 4) {
    const fullDist = levenshtein(normalizedQuery, playerNorm);
    const maxAllowed = Math.max(2, Math.floor(normalizedQuery.length * 0.3));
    if (fullDist <= maxAllowed) {
      return 480 + peakBonus - fullDist * 35;
    }

    for (const w of words) {
      if (w.length < 3) continue;
      const wDist = levenshtein(normalizedQuery, w);
      const wMax = Math.max(1, Math.floor(Math.min(normalizedQuery.length, w.length) * 0.34));
      if (wDist <= wMax) {
        return 430 + peakBonus - wDist * 40;
      }
    }
  }

  return 0;
}

/**
 * Search across the ENTIRE NBA database (never filtered by current team).
 * Only returns suggestions once the query has 3+ non-whitespace characters.
 */
export function searchAllPlayers(query, players, limit = 1) {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const normQuery = normalizeText(trimmed);
  if (normQuery.length < 3) return [];

  const aliasTarget = ALIAS_TO_CANONICAL[normQuery];
  const scored = [];

  for (const player of players) {
    const pNorm = normalizeText(player.name);
    const globalPeak = getGlobalPeakRating(player);
    let score = scorePlayerMatch(normQuery, pNorm, globalPeak);

    if (aliasTarget && player.name === aliasTarget) {
      score = Math.max(score, 950 + globalPeak * 0.4);
    }

    if (score > 0) {
      scored.push({ player, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.player.name.localeCompare(b.player.name));
  return scored.slice(0, limit).map((item) => item.player);
}

/**
 * Returns the single autofill match across the entire NBA database after 3+ chars.
 */
export function getSingleAutofillMatch(query, players) {
  return searchAllPlayers(query, players, 1)[0] || null;
}

/**
 * Resolve a manual Enter/Lock submission to a player in the database.
 */
export function resolvePlayerSubmission(query, players) {
  const normQuery = normalizeText(query);
  if (!normQuery) return null;

  const aliasTarget = ALIAS_TO_CANONICAL[normQuery];
  if (aliasTarget) {
    const aliased = players.find((p) => p.name === aliasTarget);
    if (aliased) return aliased;
  }

  const exact = players.find((p) => normalizeText(p.name) === normQuery);
  if (exact) return exact;

  // High-confidence fuzzy resolution or single 3+ char autofill match
  if (normQuery.length >= 3) {
    const topMatch = getSingleAutofillMatch(query, players);
    if (topMatch) return topMatch;
  }

  return null;
}
