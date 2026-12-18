import { useCallback, useEffect, useRef, useState } from 'react';
import nbaPlayers from './data/nbaPlayers.json';
import { NBA_TEAMS, ROSTER_SLOTS } from './data/nbaTeams';
import Header from './components/Header';
import HowToPlayModal from './components/HowToPlayModal';
import TeamSpinner from './components/TeamSpinner';
import DraftInput from './components/DraftInput';
import RosterBoard from './components/RosterBoard';
import SeasonSimulation from './components/SeasonSimulation';
import { resolvePlayerSubmission } from './utils/playerSearch';
import { isPlayerEligibleForSlot, simulateSeason } from './utils/seasonSim';

const INITIAL_ROSTER = {
  PG: null,
  SG: null,
  SF: null,
  PF: null,
  C: null,
  '6TH': null,
};

function pickRandomTeam(excludeTeamId = null) {
  const pool = excludeTeamId
    ? NBA_TEAMS.filter((t) => t.id !== excludeTeamId)
    : NBA_TEAMS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function App() {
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

  useEffect(() => {
    spinTimerRef.current = setTimeout(() => {
      setIsSpinning(false);
    }, 1050);

    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts 1-6 to select/switch open roster slots when not typing in input
  useEffect(() => {
    const handleGlobalKey = (e) => {
      if (isComplete || isSpinning || helpOpen) return;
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
  }, [isComplete, isSpinning, helpOpen, roster]);

  const triggerSpin = useCallback((excludeId = null) => {
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    const nextTeam = pickRandomTeam(excludeId);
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

  const handleRestart = () => {
    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setRoster(INITIAL_ROSTER);
    setDealtTeams([]);
    setRound(1);
    setSelectedSlot(null);
    setErrorMsg('');
    setStrikes(0);
    setSimResult(null);
    triggerSpin();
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
        setErrorMsg(`${message} (3/3 strikes — re-spinning team!)`);
        setStrikes(0);
        advanceTimerRef.current = setTimeout(() => {
          triggerSpin(currentTeam?.id);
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

    // Check 1-2 positional eligibility (or 6TH flex slot)
    if (!isPlayerEligibleForSlot(matchedPlayer, targetSlotId)) {
      handleInvalidAttempt(
        `${matchedPlayer.name} (${matchedPlayer.positions.join('/')}) isn't eligible for ${targetSlotId}. Switch slots above or pick another player.`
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
      triggerSpin();
    } else {
      setSimResult(simulateSeason(updatedRoster, updatedDealtTeams, nbaPlayers));
    }
  };

  return (
    <div className="min-h-screen flex flex-col retro-grid-bg">
      <Header
        round={round}
        isComplete={isComplete}
        strikeRuleEnabled={strikeRuleEnabled}
        onToggleStrikeRule={() => setStrikeRuleEnabled((v) => !v)}
        onOpenHelp={() => setHelpOpen(true)}
        onRestart={handleRestart}
      />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-8 space-y-5">
        {!isComplete ? (
          <>
            <TeamSpinner
              currentTeam={currentTeam}
              isSpinning={isSpinning}
              round={round}
              filledCount={filledCount}
            />

            <RosterBoard
              roster={roster}
              selectedSlot={selectedSlot}
              onSelectSlot={handleSelectSlot}
              isSpinning={isSpinning}
              isComplete={isComplete}
            />

            <DraftInput
              key={`${round}-${spinNonce}`}
              currentTeam={currentTeam}
              isSpinning={isSpinning}
              allPlayers={nbaPlayers}
              roster={roster}
              selectedSlot={selectedSlot}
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
            onPlayAgain={handleRestart}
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
