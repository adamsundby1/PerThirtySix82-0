import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, CornerDownLeft, ShieldAlert } from 'lucide-react';
import { ROSTER_SLOTS } from '../data/nbaTeams';
import { ERA_BY_ID, formatStintYears, stintMatchesEra } from '../utils/campaigns';
import { getSingleAutofillMatch, normalizeText } from '../utils/playerSearch';
import { isPlayerEligibleForSlot } from '../utils/seasonSim';

const SLOT_DESCRIPTIONS = {
  PG: 'point guard',
  SG: 'shooting guard',
  SF: 'small forward',
  PF: 'power forward',
  C: 'center',
  '6TH': 'player (any position)',
};

export default function DraftInput({
  currentTeam,
  isSpinning,
  allPlayers,
  roster,
  selectedSlot,
  slotEras = null,
  onSubmitPick,
  errorMsg,
  errorKey,
  strikes,
  strikeRuleEnabled,
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (selectedSlot && currentTeam && !isSpinning) {
      const timer = setTimeout(() => inputRef.current?.focus(), 40);
      return () => clearTimeout(timer);
    }
  }, [selectedSlot, currentTeam, isSpinning]);

  const requiredEraId = selectedSlot && slotEras ? slotEras[selectedSlot] : null;
  const requiredEraMeta = requiredEraId ? ERA_BY_ID[requiredEraId] : null;

  // Filter eligible players for rolled team, selected slot, and team-stint overlap with requiredEraId
  const eligiblePlayers = useMemo(() => {
    if (!currentTeam || !selectedSlot) return [];
    const draftedNames = new Set(
      Object.values(roster)
        .filter(Boolean)
        .map((pick) => pick.player.name)
    );

    return allPlayers.filter((player) => {
      if (draftedNames.has(player.name)) return false;
      if (!isPlayerEligibleForSlot(player, selectedSlot)) return false;
      const stint = player.teams.find((t) => t.teamId === currentTeam.id);
      if (!stint) return false;
      return stintMatchesEra(stint, requiredEraId);
    });
  }, [allPlayers, currentTeam, selectedSlot, roster, requiredEraId]);

  const singleMatch = useMemo(() => {
    if (query.trim().length < 3) return null;
    return getSingleAutofillMatch(query, eligiblePlayers);
  }, [query, eligiblePlayers]);

  const singleMatchStint = useMemo(() => {
    if (!singleMatch || !currentTeam) return null;
    return singleMatch.teams.find((t) => t.teamId === currentTeam.id) || null;
  }, [singleMatch, currentTeam]);

  const handleLock = (e) => {
    if (e) e.preventDefault();
    if (!currentTeam || isSpinning || !selectedSlot) return;
    if (!query.trim()) return;

    const normQuery = normalizeText(query);
    const exactGlobal = allPlayers.find((p) => normalizeText(p.name) === normQuery);

    if (exactGlobal && (!singleMatch || exactGlobal.name !== singleMatch.name)) {
      onSubmitPick(exactGlobal.name, selectedSlot);
      return;
    }

    onSubmitPick(singleMatch ? singleMatch.name : query, selectedSlot);
  };

  const handlePickForMe = () => {
    if (!currentTeam || isSpinning) return;

    if (selectedSlot) {
      if (eligiblePlayers.length === 0) return;
      const randomPlayer =
        eligiblePlayers[Math.floor(Math.random() * eligiblePlayers.length)];
      onSubmitPick(randomPlayer.name, selectedSlot);
      return;
    }

    const draftedNames = new Set(
      Object.values(roster)
        .filter(Boolean)
        .map((pick) => pick.player.name)
    );
    const openSlots = ROSTER_SLOTS.filter((s) => !roster[s.id]);
    const slotPools = openSlots
      .map((slot) => {
        const slotEra = slotEras ? slotEras[slot.id] : null;
        return {
          slotId: slot.id,
          players: allPlayers.filter((p) => {
            if (draftedNames.has(p.name)) return false;
            if (!isPlayerEligibleForSlot(p, slot.id)) return false;
            const stint = p.teams.find((t) => t.teamId === currentTeam.id);
            return stintMatchesEra(stint, slotEra);
          }),
        };
      })
      .filter((entry) => entry.players.length > 0);

    if (slotPools.length === 0) return;
    const chosen = slotPools[Math.floor(Math.random() * slotPools.length)];
    const randomPlayer =
      chosen.players[Math.floor(Math.random() * chosen.players.length)];
    onSubmitPick(randomPlayer.name, chosen.slotId);
  };

  if (isSpinning || !currentTeam) {
    return (
      <div className="pt-2 text-center">
        <p className="text-xs font-mono-num text-slate-400">
          Spinning the NBA franchise wheel...
        </p>
      </div>
    );
  }

  if (!selectedSlot) {
    return (
      <div className="pt-2 flex flex-col items-center text-center space-y-4">
        <p className="text-xs sm:text-sm font-mono-num text-slate-300">
          <span className="text-slate-400 uppercase font-bold tracking-wider mr-2">
            {currentTeam.shortName} ON THE CLOCK
          </span>
          Tap a position above, then type someone who played for them.
        </p>

        <div className="w-full max-w-md border border-dashed border-[#2b396b] bg-[#080c1d]/60 py-5 px-4 text-xs font-mono-num tracking-[0.18em] text-slate-400 uppercase">
          TAP AN OPEN SLOT
        </div>

        <button
          type="button"
          onClick={handlePickForMe}
          className="text-[11px] font-pixel tracking-wider uppercase text-[#facc15] hover:text-yellow-300 border-b border-[#facc15]/50 pb-0.5 transition-colors cursor-pointer"
        >
          PICK ONE FOR ME
        </button>
      </div>
    );
  }

  const slotMeta = ROSTER_SLOTS.find((s) => s.id === selectedSlot);

  return (
    <div className="pt-1 flex flex-col items-center text-center space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <p className="text-xs sm:text-sm font-mono-num text-slate-300">
          <span className="text-slate-400 uppercase font-bold tracking-wider mr-2">
            TYPE A NAME
          </span>
          Any {currentTeam.shortName}{' '}
          {requiredEraMeta ? (
            <span className="font-bold" style={{ color: requiredEraMeta.color }}>
              {requiredEraMeta.label} ({requiredEraMeta.sublabel})
            </span>
          ) : null}{' '}
          {SLOT_DESCRIPTIONS[selectedSlot]}
          {!requiredEraMeta ? ', from any year.' : '.'}
        </p>

        {strikeRuleEnabled && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#253566] bg-[#090d20] text-[11px] font-mono-num">
            <ShieldAlert className="w-3 h-3 text-rose-400" />
            <span className="text-slate-400">STRIKES</span>
            <span className="flex items-center gap-1 ml-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`w-2 h-2 ${i < strikes ? 'bg-rose-500' : 'bg-slate-700'}`}
                />
              ))}
            </span>
          </div>
        )}
      </div>

      {/* Input Box + Gold Lock Button */}
      <form
        key={errorKey}
        onSubmit={handleLock}
        className={`w-full max-w-md flex items-stretch border-2 bg-[#050711] transition-colors ${
          errorMsg
            ? 'border-rose-500 animate-shake'
            : singleMatch
              ? 'border-emerald-500'
              : 'border-[#334685] focus-within:border-[#facc15]'
        }`}
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Type ${requiredEraMeta ? `${requiredEraMeta.label} ` : ''}${slotMeta?.label} name...`}
          autoComplete="off"
          spellCheck="false"
          className="flex-1 min-w-0 bg-transparent px-4 py-3.5 text-center font-pixel text-base sm:text-lg text-white placeholder:text-slate-600 outline-none"
        />

        <button
          type="submit"
          disabled={!query.trim()}
          className="px-4 sm:px-5 bg-[#facc15] hover:bg-yellow-300 disabled:opacity-40 disabled:cursor-not-allowed text-[#060714] font-pixel text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <span>Lock</span>
          <CornerDownLeft className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </form>

      {/* Single Eligible Autofill Readout */}
      <div className="min-h-[24px] flex items-center justify-center">
        {errorMsg ? (
          <div className="flex items-center gap-2 text-xs font-mono-num text-rose-400">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : singleMatch ? (
          <button
            type="button"
            onClick={() => {
              setQuery(singleMatch.name);
              inputRef.current?.focus();
            }}
            className="text-xs sm:text-sm font-mono-num text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{singleMatch.name}</span>
            <span className="text-slate-400 text-[11px]">
              · {singleMatch.positions.join('/')}
              {singleMatchStint ? ` · ${formatStintYears(singleMatchStint)}` : ''}
            </span>
          </button>
        ) : query.trim().length >= 3 ? (
          <span className="text-xs font-mono-num text-slate-500">
            No eligible {currentTeam.shortName}{' '}
            {requiredEraMeta ? `${requiredEraMeta.label} ` : ''}
            {selectedSlot} match for &ldquo;{query.trim()}&rdquo;
          </span>
        ) : query.trim().length > 0 ? (
          <span className="text-[11px] font-mono-num text-slate-500">
            Type {3 - query.trim().length} more letter{3 - query.trim().length === 1 ? '' : 's'} to autofill...
          </span>
        ) : (
          <span className="text-[11px] font-mono-num text-slate-500">
            Click any open slot above to switch positions before locking
          </span>
        )}
      </div>

      {/* Pick One For Me Action */}
      <div className="w-full max-w-md flex justify-end pt-1">
        <button
          type="button"
          onClick={handlePickForMe}
          disabled={eligiblePlayers.length === 0}
          className="text-[11px] font-pixel tracking-wider uppercase text-[#facc15] hover:text-yellow-300 disabled:opacity-40 disabled:cursor-not-allowed border-b border-[#facc15]/50 pb-0.5 transition-colors cursor-pointer"
        >
          PICK ONE FOR ME
        </button>
      </div>
    </div>
  );
}
