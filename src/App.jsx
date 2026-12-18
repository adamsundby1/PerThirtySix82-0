import { useCallback, useEffect, useRef, useState } from 'react';
import nbaPlayers from './data/nbaPlayers.json';
import { NBA_TEAMS, ROSTER_SLOTS } from './data/nbaTeams';
import Header from './components/Header';
import HowToPlayModal from './components/HowToPlayModal';
import TeamSpinner from './components/TeamSpinner';
import DraftInput from './components/DraftInput';
import RosterBoard from './components/RosterBoard';
import SeasonSimulation from './components/SeasonSimulation';
import CampaignHub from './components/CampaignHub';
import RainbowChecklist from './components/RainbowChecklist';
import { resolvePlayerSubmission } from './utils/playerSearch';
import { isPlayerEligibleForSlot, simulateSeason } from './utils/seasonSim';
import {
  ERA_BY_ID,
  GAME_MODES,
  formatStintYears,
  generateRainbowSlotEras,
  loadCampaignProgress,
  saveCampaignCompletion,
  stintMatchesEra,
} from './utils/campaigns';

const INITIAL_ROSTER = {
  PG: null,
  SG: null,
  SF: null,
  PF: null,
  C: null,
  '6TH': null,
};

function hasAnyPlayableSlot(teamId, rosterState, slotEras) {
  const draftedNames = new Set(
    Object.values(rosterState)
      .filter(Boolean)
      .map((pick) => pick.player.name)
  );
  return ROSTER_SLOTS.some((slot) => {
    if (rosterState[slot.id]) return false;
    const reqEra = slotEras ? slotEras[slot.id] : null;
    return nbaPlayers.some((p) => {
      if (draftedNames.has(p.name)) return false;
      if (!isPlayerEligibleForSlot(p, slot.id)) return false;
      const stint = p.teams.find((t) => t.teamId === teamId);
      return stintMatchesEra(stint, reqEra);
    });
  });
}

function pickRandomTeam(excludeTeamIds = [], rosterState = INITIAL_ROSTER, slotEras = null) {
  const excluded = new Set(excludeTeamIds);
  const nonDupes = NBA_TEAMS.filter((t) => !excluded.has(t.id));
  const playable = nonDupes.filter((t) => hasAnyPlayableSlot(t.id, rosterState, slotEras));
  const candidates = playable.length > 0 ? playable : nonDupes.length > 0 ? nonDupes : NBA_TEAMS;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export default function App() {
  const [activeMode, setActiveMode] = useState(GAME_MODES.QUICK_PLAY);
  const [view, setView] = useState('draft'); // 'draft' | 'rack'
  const [targetTeam, setTargetTeam] = useState(null);
  const [progress, setProgress] = useState(() => loadCampaignProgress());
  const [rainbowSlotEras, setRainbowSlotEras] = useState(null);

  const [roster, setRoster] = useState(INITIAL_ROSTER);
  const [dealtTeams, setDealtTeams] = useState([]);
  const [round, setRound] = useState(1);
  const [currentTeam, setCurrentTeam] = useState(() => pickRandomTeam());
  const [isSpinning, setIsSpinning] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorKey, setErrorKey] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [strikeRuleEnabled, setStrikeRuleEnabled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [simResult, setSimResult] = useState(null);
  const [spinNonce, setSpinNonce] = useState(0);

  const spinTimerRef = useRef(null);
  const advanceTimerRef = useRef(null);

  const isComplete = simResult !== null;
  const filledCount = Object.values(roster).filter(Boolean).length;
  const totalBadges =
    progress.perfect.length + progress.rainbow.length + progress.ring.length;

  useEffect(() => {
    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
    }, 1050);

    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts 1-6 to select/switch open roster slots when not typing
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if (view !== 'draft' || isComplete || isSpinning || helpOpen) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const idx = ['1', '2', '3', '4', '5', '6'].indexOf(e.key);
      if (idx !== -1) {
        const slot = ROSTER_SLOTS[idx];
        if (slot && !roster[slot.id]) {
          e.preventDefault();
          setSelectedSlot(slot.id);
          setErrorMsg('');
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [view, isComplete, isSpinning, helpOpen, roster]);

  const triggerSpin = useCallback((excludeIds = [], nextRoster = INITIAL_ROSTER, nextSlotEras = null) => {
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    const nextTeam = pickRandomTeam(excludeIds, nextRoster, nextSlotEras);
    setCurrentTeam(nextTeam);
    setIsSpinning(true);
    setSelectedSlot(null);
    setErrorMsg('');
    setStrikes(0);
    setSpinNonce((n) => n + 1);

    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
    }, 1050);
  }, []);

  const startDraftRun = useCallback(
    (mode, lockedRound1Team = null) => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);

      setActiveMode(mode);
      setTargetTeam(lockedRound1Team);
      setRainbowSlotEras(
        mode === GAME_MODES.RAINBOW_RUN ? generateRainbowSlotEras() : null
      );
      setView('draft');
      setRoster(INITIAL_ROSTER);
      setDealtTeams([]);
      setRound(1);
      setSelectedSlot(null);
      setErrorMsg('');
      setStrikes(0);
      setSimResult(null);
      setSpinNonce((n) => n + 1);

      if (lockedRound1Team) {
        setCurrentTeam(lockedRound1Team);
        setIsSpinning(false);
      } else {
        triggerSpin([]);
      }
    },
    [triggerSpin]
  );

  const handleSelectMode = (modeId) => {
    if (modeId === GAME_MODES.QUICK_PLAY) {
      startDraftRun(GAME_MODES.QUICK_PLAY, null);
    } else {
      setActiveMode(modeId);
      setView('rack');
    }
  };

  const handleRestartDraft = () => {
    if (activeMode === GAME_MODES.QUICK_PLAY) {
      startDraftRun(GAME_MODES.QUICK_PLAY, null);
    } else if (targetTeam) {
      startDraftRun(activeMode, targetTeam);
    } else {
      setView('rack');
    }
  };

  const handleSelectSlot = (slotId) => {
    if (roster[slotId] || isSpinning || isComplete) return;
    setSelectedSlot(slotId);
    setErrorMsg('');
  };

  const handleInvalidAttempt = (message) => {
    setErrorKey((k) => k + 1);

    if (strikeRuleEnabled) {
      const nextStrikes = strikes + 1;
      if (nextStrikes >= 3) {
        if (round === 1 && targetTeam && activeMode !== GAME_MODES.QUICK_PLAY) {
          setErrorMsg(`${message} (3/3 strikes — Round 1 stays locked on ${targetTeam.id}!)`);
          setStrikes(0);
          return;
        }
        setErrorMsg(`${message} (3/3 strikes — re-spinning team!)`);
        setStrikes(0);
        advanceTimerRef.current = setTimeout(() => {
          triggerSpin([...dealtTeams, currentTeam?.id].filter(Boolean), roster, rainbowSlotEras);
        }, 900);
        return;
      }
      setStrikes(nextStrikes);
      setErrorMsg(`${message} (Strike ${nextStrikes}/3)`);
    } else {
      setErrorMsg(message);
    }
  };

  const handleSubmitPick = (rawQuery, targetSlotId) => {
    if (!currentTeam || isSpinning || isComplete) return;
    if (!targetSlotId || roster[targetSlotId]) {
      handleInvalidAttempt('Select an open roster slot first.');
      return;
    }

    const matchedPlayer = resolvePlayerSubmission(rawQuery, nbaPlayers);
    if (!matchedPlayer) {
      handleInvalidAttempt(
        `"${rawQuery.trim()}" wasn't found in the all-time database.`
      );
      return;
    }

    const alreadyDrafted = Object.values(roster).some(
      (pick) => pick && pick.player.name === matchedPlayer.name
    );
    if (alreadyDrafted) {
      handleInvalidAttempt(`${matchedPlayer.name} is already on your roster!`);
      return;
    }

    const teamStint = matchedPlayer.teams.find((t) => t.teamId === currentTeam.id);
    if (!teamStint) {
      const lineageHint =
        currentTeam.lineages.length > 0
          ? ` (incl. ${currentTeam.lineages.join(' / ')})`
          : '';
      handleInvalidAttempt(
        `${matchedPlayer.name} never played for ${currentTeam.shortName}${lineageHint}.`
      );
      return;
    }

    if (!isPlayerEligibleForSlot(matchedPlayer, targetSlotId)) {
      handleInvalidAttempt(
        `${matchedPlayer.name} (${matchedPlayer.positions.join('/')}) isn't eligible for ${targetSlotId}. Switch slots above or pick another player.`
      );
      return;
    }

    const requiredEraId = rainbowSlotEras ? rainbowSlotEras[targetSlotId] : null;
    if (requiredEraId && !stintMatchesEra(teamStint, requiredEraId)) {
      const eraMeta = ERA_BY_ID[requiredEraId];
      handleInvalidAttempt(
        `${matchedPlayer.name} played for ${currentTeam.shortName} ${formatStintYears(teamStint)}, which doesn't overlap ${eraMeta.label} (${eraMeta.sublabel}) locked to ${targetSlotId}!`
      );
      return;
    }

    const updatedRoster = {
      ...roster,
      [targetSlotId]: {
        player: matchedPlayer,
        teamId: currentTeam.id,
        rating: teamStint.rating,
      },
    };
    const updatedDealtTeams = [...dealtTeams, currentTeam.id];

    setRoster(updatedRoster);
    setDealtTeams(updatedDealtTeams);
    setErrorMsg('');
    setStrikes(0);
    setSelectedSlot(null);

    const openRemaining = ROSTER_SLOTS.some((s) => !updatedRoster[s.id]);
    if (openRemaining) {
      setRound((r) => r + 1);
      triggerSpin(updatedDealtTeams, updatedRoster, rainbowSlotEras);
    } else {
      const result = simulateSeason(updatedRoster, updatedDealtTeams, nbaPlayers, {
        mode: activeMode,
        targetTeamId: targetTeam?.id || null,
        slotEras: rainbowSlotEras,
      });
      setSimResult(result);

      if (result.campaignUnlocked && targetTeam) {
        const nextProgress = saveCampaignCompletion(activeMode, targetTeam.id);
        setProgress(nextProgress);
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col retro-grid-bg">
      <Header
        activeMode={activeMode}
        onSelectMode={handleSelectMode}
        onOpenRack={() => {
          if (activeMode === GAME_MODES.QUICK_PLAY) {
            setActiveMode(GAME_MODES.PERFECT_RUN);
          }
          setView('rack');
        }}
        isInRack={view === 'rack'}
        round={round}
        isComplete={isComplete}
        targetTeam={targetTeam}
        strikeRuleEnabled={strikeRuleEnabled}
        onToggleStrikeRule={() => setStrikeRuleEnabled((v) => !v)}
        onOpenHelp={() => setHelpOpen(true)}
        onRestartDraft={handleRestartDraft}
        totalBadges={totalBadges}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 sm:py-8 space-y-5">
        {view === 'rack' ? (
          <CampaignHub
            selectedCampaignMode={activeMode}
            onSelectCampaignMode={(mode) => setActiveMode(mode)}
            progress={progress}
            onLaunchTeam={(team, mode) => startDraftRun(mode, team)}
            onLaunchQuickPlay={() => startDraftRun(GAME_MODES.QUICK_PLAY, null)}
          />
        ) : !isComplete ? (
          <>
            <TeamSpinner
              currentTeam={currentTeam}
              isSpinning={isSpinning}
              round={round}
              filledCount={filledCount}
              activeMode={activeMode}
              isRound1Locked={round === 1 && activeMode !== GAME_MODES.QUICK_PLAY && !!targetTeam}
              rainbowProgressCount={progress.rainbow.length}
            />

            {activeMode === GAME_MODES.RAINBOW_RUN && (
              <RainbowChecklist roster={roster} slotEras={rainbowSlotEras} />
            )}

            <RosterBoard
              roster={roster}
              selectedSlot={selectedSlot}
              onSelectSlot={handleSelectSlot}
              isSpinning={isSpinning}
              isComplete={isComplete}
              slotEras={rainbowSlotEras}
              currentTeam={currentTeam}
              allPlayers={nbaPlayers}
            />

            <DraftInput
              key={`${round}-${spinNonce}`}
              currentTeam={currentTeam}
              isSpinning={isSpinning}
              allPlayers={nbaPlayers}
              roster={roster}
              selectedSlot={selectedSlot}
              slotEras={rainbowSlotEras}
              onSubmitPick={handleSubmitPick}
              errorMsg={errorMsg}
              errorKey={errorKey}
              strikes={strikes}
              strikeRuleEnabled={strikeRuleEnabled}
            />
          </>
        ) : (
          <SeasonSimulation
            key={spinNonce}
            simResult={simResult}
            onRestartDraft={handleRestartDraft}
            onOpenRack={() => setView('rack')}
          />
        )}
      </main>

      <HowToPlayModal
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
        strikeRuleEnabled={strikeRuleEnabled}
        onToggleStrikeRule={() => setStrikeRuleEnabled((v) => !v)}
      />
    </div>
  );
}
