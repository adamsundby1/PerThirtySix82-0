import { useEffect, useState } from 'react';
import {
  Check,
  Crown,
  FastForward,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { TEAM_BY_ID } from '../data/nbaTeams';
import { GAME_MODES, MODE_META, formatStintYears } from '../utils/campaigns';
import { buildSpoilerFreeShareText } from '../utils/seasonSim';

export default function SeasonSimulation({
  simResult,
  onRestartDraft,
  onOpenRack,
}) {
  const [revealedCount, setRevealedCount] = useState(0);
  const [playoffStep, setPlayoffStep] = useState(0);
  const [activeTab, setActiveTab] = useState('optimal'); // 'optimal' | 'picks' | 'schedule'
  const [copied, setCopied] = useState(false);

  const totalPlayoffRounds = simResult.playoffs?.rounds?.length || 0;

  // Regular season 82-game ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= 82) {
          clearInterval(interval);
          return 82;
        }
        return prev + 1;
      });
    }, 24);

    return () => clearInterval(interval);
  }, [simResult]);

  const isSeasonDone = revealedCount >= 82;

  // Playoff bracket ticker for Ring Run once regular season finishes
  useEffect(() => {
    if (!isSeasonDone || simResult.mode !== GAME_MODES.RING_RUN) return;
    if (playoffStep >= totalPlayoffRounds) return;

    const timer = setTimeout(() => {
      setPlayoffStep((s) => s + 1);
    }, 520);

    return () => clearTimeout(timer);
  }, [isSeasonDone, simResult.mode, playoffStep, totalPlayoffRounds]);

  const isPlayoffsDone =
    simResult.mode !== GAME_MODES.RING_RUN ||
    !simResult.playoffs?.qualified ||
    playoffStep >= totalPlayoffRounds;
  const isAllDone = isSeasonDone && isPlayoffsDone;

  const visibleGames = simResult.games.slice(0, revealedCount);
  const currentGame = visibleGames[visibleGames.length - 1];
  const liveWins = currentGame ? currentGame.winsAfter : 0;
  const liveLosses = currentGame ? currentGame.lossesAfter : 0;

  const handleCopyShare = async () => {
    const shareText = buildSpoilerFreeShareText(simResult);
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSkipAll = () => {
    setRevealedCount(82);
    setPlayoffStep(totalPlayoffRounds);
  };

  const optimal = simResult.optimal;
  const sharePreview = buildSpoilerFreeShareText(simResult);
  const modeMeta = MODE_META[simResult.mode || GAME_MODES.QUICK_PLAY];
  const targetTeam = simResult.targetTeamId ? TEAM_BY_ID[simResult.targetTeamId] : null;

  return (
    <div className="space-y-5">
      {/* Top 82-Game Scoreboard Banner */}
      <div
        className={`border-2 p-5 transition-colors ${
          isAllDone && (simResult.campaignUnlocked || simResult.isPerfect)
            ? 'border-[#facc15] bg-[#101428]'
            : 'border-[#1d2b53] bg-[#080c1d]/95'
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="text-[11px] font-mono-num uppercase tracking-[0.2em] text-[#facc15]">
                {modeMeta.label}
                {targetTeam ? ` • ${targetTeam.name}` : ''}
              </span>
              {isSeasonDone && (
                <span className="text-[10px] font-pixel px-2 py-0.5 bg-[#facc15]/15 text-[#facc15] border border-[#facc15]/40">
                  {simResult.verdictBadge} {simResult.verdict}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <div className="font-pixel text-4xl sm:text-5xl text-white font-mono-num">
                {liveWins}
                <span className="text-slate-600 mx-1">-</span>
                <span className={liveLosses === 0 ? 'text-emerald-400' : 'text-rose-400'}>
                  {liveLosses}
                </span>
              </div>

              {!isSeasonDone && currentGame && (
                <div className="text-xs font-mono-num text-slate-300 border border-[#1d2b53] bg-[#050711] px-3 py-1">
                  G{currentGame.gameNumber}: {currentGame.isHome ? 'vs' : '@'} {currentGame.oppId}{' '}
                  <span className={currentGame.won ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                    {currentGame.won ? 'W' : 'L'} {currentGame.teamScore}-{currentGame.oppScore}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3.5 py-2 border border-[#1d2b53] bg-[#050711] text-center">
              <div className="text-[10px] font-mono-num uppercase text-slate-400">TEAM OVR</div>
              <div className="font-pixel text-xl text-[#facc15] mt-0.5">{simResult.teamOvr}</div>
            </div>

            {!isAllDone ? (
              <button
                type="button"
                onClick={handleSkipAll}
                className="px-4 py-3 border border-[#2a3b73] bg-[#0d142c] hover:border-[#facc15] text-slate-200 font-pixel text-xs flex items-center gap-2 cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5 text-[#facc15]" />
                <span>SKIP SIM</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="px-3.5 py-3 bg-emerald-400 hover:bg-emerald-300 text-[#060714] font-pixel text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copied ? 'COPIED!' : 'SHARE'}</span>
                </button>
                <button
                  type="button"
                  onClick={onRestartDraft}
                  className="px-3.5 py-3 bg-[#facc15] hover:bg-yellow-300 text-[#060714] font-pixel text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESTART DRAFT</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenRack}
                  className="px-3.5 py-3 border border-[#2a3b73] bg-[#0b1024] hover:border-[#facc15] text-slate-200 font-pixel text-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5 text-[#facc15]" />
                  <span>THE RACK</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 82-Game Result Matrix */}
        <div className="mt-4 pt-3 border-t border-[#162044]">
          <div className="grid grid-cols-[repeat(41,minmax(0,1fr))] gap-1">
            {Array.from({ length: 82 }).map((_, i) => {
              const g = visibleGames[i];
              if (!g) {
                return <div key={i} className="h-2.5 bg-[#121936]" />;
              }
              return (
                <div
                  key={i}
                  title={`G${g.gameNumber}: ${g.isHome ? 'vs' : '@'} ${g.oppFullName} (${g.won ? 'W' : 'L'} ${g.teamScore}-${g.oppScore})`}
                  className={`h-2.5 ${g.won ? 'bg-emerald-400' : 'bg-rose-500'}`}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Ring Run Playoff Bracket Readout */}
      {isSeasonDone && simResult.mode === GAME_MODES.RING_RUN && simResult.playoffs && (
        <div className="border-2 border-[#2a3b73] bg-[#080c1d]/95 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#192347] pb-2.5">
            <div className="flex items-center gap-2 font-pixel text-xs text-[#facc15]">
              <Crown className="w-4 h-4" />
              <span>NBA PLAYOFFS BRACKET • RING RUN</span>
            </div>
            <span className="text-[11px] font-mono-num text-slate-400">
              {simResult.teamOvr < 96
                ? 'Sub-96 OVR teams face heavy Finals resistance'
                : '96+ Elite Contender'}
            </span>
          </div>

          {!simResult.playoffs.qualified ? (
            <div className="p-4 border border-rose-500/40 bg-rose-500/10 text-xs font-mono-num text-rose-300 flex items-center gap-2">
              <XCircle className="w-4 h-4 shrink-0" />
              <span>{simResult.playoffs.summary}</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {['First Round', 'Conf Semis', 'Conf Finals', 'NBA Finals'].map((rName, idx) => {
                const series = simResult.playoffs.rounds[idx];
                const revealed = idx < playoffStep;

                if (!series || !revealed) {
                  return (
                    <div
                      key={rName}
                      className="border border-[#192347] bg-[#050711] p-3 opacity-60 flex flex-col justify-between min-h-[112px]"
                    >
                      <div className="font-pixel text-[10px] text-slate-500 uppercase">
                        {rName}
                      </div>
                      <div className="text-[11px] font-mono-num text-slate-600">
                        {!series && isPlayoffsDone ? 'Not Reached' : 'Simulating...'}
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={rName}
                    className={`border-2 p-3 flex flex-col justify-between min-h-[112px] ${
                      series.wonSeries
                        ? 'border-emerald-400/70 bg-emerald-500/10'
                        : 'border-rose-500/70 bg-rose-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-pixel text-[10px] text-[#facc15] uppercase">
                        {series.name}
                      </span>
                      <span
                        className={`font-pixel text-xs ${
                          series.wonSeries ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {series.teamWins}-{series.oppWins}
                      </span>
                    </div>

                    <div className="my-2 flex items-center gap-2">
                      <span
                        className="px-1.5 py-0.5 text-[10px] font-pixel text-white border border-white/25"
                        style={{ backgroundColor: series.oppTeam.primary }}
                      >
                        {series.oppTeam.id}
                      </span>
                      <div className="min-w-0">
                        <div className="font-pixel text-[11px] text-white truncate">
                          vs {series.oppTeam.shortName}
                        </div>
                        <div className="text-[10px] font-mono-num text-slate-400">
                          Opp {series.oppOvr} OVR
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {series.games.map((res, gIdx) => (
                        <span
                          key={gIdx}
                          className={`w-4 h-4 flex items-center justify-center text-[9px] font-mono-num font-bold ${
                            res === 'W'
                              ? 'bg-emerald-400 text-[#060714]'
                              : 'bg-rose-500 text-white'
                          }`}
                        >
                          {res}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Campaign Unlock Banner */}
      {isAllDone && simResult.mode !== GAME_MODES.QUICK_PLAY && (
        <div
          className={`border-2 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            simResult.campaignUnlocked
              ? simResult.mode === GAME_MODES.RAINBOW_RUN
                ? 'rainbow-card'
                : 'border-[#facc15] bg-[#12162b]'
              : 'border-[#253566] bg-[#080c1d]'
          }`}
        >
          <div className="flex items-center gap-3">
            {simResult.campaignUnlocked ? (
              simResult.mode === GAME_MODES.RAINBOW_RUN ? (
                <Sparkles className="w-6 h-6 text-pink-400 shrink-0" />
              ) : simResult.mode === GAME_MODES.RING_RUN ? (
                <Crown className="w-6 h-6 text-[#facc15] shrink-0" />
              ) : (
                <Trophy className="w-6 h-6 text-emerald-400 shrink-0" />
              )
            ) : (
              <XCircle className="w-6 h-6 text-slate-500 shrink-0" />
            )}
            <div>
              <div className="font-pixel text-xs sm:text-sm text-white">
                {simResult.campaignUnlocked
                  ? `${modeMeta.label.toUpperCase()} UNLOCKED IN THE RACK!`
                  : `${modeMeta.label.toUpperCase()} INCOMPLETE`}
              </div>
              <div className="text-xs font-mono-num text-slate-300 mt-0.5">
                {simResult.mode === GAME_MODES.PERFECT_RUN &&
                  (simResult.campaignUnlocked
                    ? `${targetTeam?.name} completed an undefeated 82-0 season!`
                    : `Finished ${simResult.wins}-${simResult.losses}. You need 82-0 to clear Perfect Run.`)}
                {simResult.mode === GAME_MODES.RING_RUN && simResult.playoffs?.summary}
                {simResult.mode === GAME_MODES.RAINBOW_RUN &&
                  (simResult.campaignUnlocked
                    ? `82-0 + All 5 Year Eras + ${simResult.rainbowStatus.divisionCount} Divisions cleared!`
                    : `Record: ${simResult.wins}-${simResult.losses} • Eras: ${simResult.rainbowStatus.erasCovered.length}/5 • Divisions: ${simResult.rainbowStatus.divisionCount}/4.`)}
              </div>
            </div>
          </div>

          {!simResult.campaignUnlocked && (
            <button
              type="button"
              onClick={onRestartDraft}
              className="px-4 py-2 bg-[#facc15] hover:bg-yellow-300 text-[#060714] font-pixel text-xs font-bold shrink-0 cursor-pointer"
            >
              GRIND AGAIN ↻
            </button>
          )}
        </div>
      )}

      {/* 3 Retro Tabs Matching Screenshot 3 */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'optimal', label: 'Vs the optimal' },
          { id: 'picks', label: 'Pick by pick' },
          { id: 'schedule', label: 'The schedule' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 font-pixel text-xs border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#facc15] border-[#facc15] text-[#060714] font-bold'
                  : 'bg-[#090d20] border-[#1f2c59] text-slate-300 hover:border-slate-400'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VS THE OPTIMAL */}
      {activeTab === 'optimal' && optimal && (
        <div className="border-2 border-[#1b2750] bg-[#080c1d]/95 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-500/70">
            <div>
              <div className="text-[11px] font-mono-num uppercase tracking-[0.18em] text-[#facc15] mb-1">
                YOUR DRAFT VS. THE OPTIMAL
              </div>
              <h3 className="font-pixel text-sm sm:text-base text-white">
                The best roster your dealt teams could have made
              </h3>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="font-pixel text-xl sm:text-2xl text-white leading-none">
                {optimal.percentOfOptimal}%
              </div>
              <div className="text-[10px] font-mono-num uppercase tracking-widest text-slate-400 mt-1">
                OF OPTIMAL
              </div>
            </div>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[11px] font-mono-num uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3 w-14">POS</th>
                  <th className="py-2.5 px-2">YOUR PICK</th>
                  <th className="py-2.5 px-2 text-right w-16">OVR</th>
                  <th className="py-2.5 pl-6 pr-2">OPTIMAL PICK</th>
                  <th className="py-2.5 px-2 text-right w-16">OVR</th>
                  <th className="py-2.5 pl-3 text-right w-16">Δ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151e3e]">
                {optimal.rows.map((row) => {
                  const userTeam = TEAM_BY_ID[row.userPick.teamId];
                  const optTeam = TEAM_BY_ID[row.optimalPick.teamId];
                  const deltaPositiveOrZero = row.delta >= 0;

                  return (
                    <tr key={row.slotId} className="text-xs sm:text-sm">
                      <td className="py-3.5 pr-3 font-pixel text-xs text-[#facc15]">
                        {row.slotId}
                      </td>

                      <td className="py-3.5 px-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block px-1.5 py-0.5 text-[10px] font-pixel text-white border border-white/25 shrink-0"
                            style={{ backgroundColor: userTeam.primary }}
                          >
                            {userTeam.id}
                          </span>
                          <span className="font-pixel text-xs sm:text-sm text-white truncate max-w-[160px] sm:max-w-none">
                            {row.userPick.player.name}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-2 text-right font-mono-num font-bold text-slate-200">
                        {row.userPick.rating}
                      </td>

                      <td className="py-3.5 pl-6 pr-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-block px-1.5 py-0.5 text-[10px] font-pixel text-white border border-white/25 shrink-0"
                            style={{ backgroundColor: optTeam.primary }}
                          >
                            {optTeam.id}
                          </span>
                          <span className="font-pixel text-xs sm:text-sm text-slate-200 truncate max-w-[160px] sm:max-w-none">
                            {row.optimalPick.player.name}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-2 text-right font-mono-num font-bold text-slate-200">
                        {row.optimalPick.rating}
                      </td>

                      <td
                        className={`py-3.5 pl-3 text-right font-mono-num font-bold ${
                          deltaPositiveOrZero ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {row.delta > 0 ? `+${row.delta}` : row.delta === 0 ? '0' : row.delta}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: PICK BY PICK */}
      {activeTab === 'picks' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border-2 border-[#facc15]/50 bg-[#0b1024] p-4">
              <div className="flex items-center gap-2 text-[#facc15] font-pixel text-xs mb-2">
                <Crown className="w-4 h-4" />
                <span>TEAM MVP</span>
              </div>
              <div className="font-pixel text-lg text-white">{simResult.mvp.player.name}</div>
              <div className="text-xs font-mono-num text-slate-400 mt-0.5">
                {TEAM_BY_ID[simResult.mvp.teamId].name} • {simResult.mvp.slotId} • {simResult.mvp.rating} OVR
              </div>
              <div className="mt-3 flex gap-2 text-xs font-mono-num text-slate-200">
                <span className="px-2 py-1 border border-[#1d2b53] bg-[#060714]">{simResult.mvp.ppg} PPG</span>
                <span className="px-2 py-1 border border-[#1d2b53] bg-[#060714]">{simResult.mvp.rpg} RPG</span>
                <span className="px-2 py-1 border border-[#1d2b53] bg-[#060714]">{simResult.mvp.apg} APG</span>
              </div>
            </div>

            <div className="border-2 border-[#1b2750] bg-[#080c1d] p-4">
              <div className="font-pixel text-xs text-sky-300 mb-2">ROSTER CHEMISTRY</div>
              <div className="space-y-1.5 text-xs font-mono-num">
                <div className="flex justify-between">
                  <span className="text-slate-400">Natural Fits</span>
                  <span className="text-white font-bold">{simResult.naturalFitCount}/5 Starters</span>
                </div>
                {simResult.balanceNotes.map((note, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="text-slate-400">{note.label}</span>
                    <span className={note.positive ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                      {note.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-2 border-[#1b2750] bg-[#080c1d] p-4 sm:p-5 overflow-x-auto">
            <table className="w-full text-left text-xs font-mono-num">
              <thead>
                <tr className="text-slate-400 border-b border-[#1d2b53]">
                  <th className="pb-2">SLOT</th>
                  <th className="pb-2">TEAM</th>
                  <th className="pb-2">PLAYER</th>
                  <th className="pb-2">YEARS</th>
                  <th className="pb-2 text-right">OVR</th>
                  <th className="pb-2 text-right">PPG</th>
                  <th className="pb-2 text-right">RPG</th>
                  <th className="pb-2 text-right">APG</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#151e3e]">
                {simResult.playerStats.map((ps) => {
                  const t = TEAM_BY_ID[ps.teamId];
                  const stint = ps.player.teams.find((x) => x.teamId === ps.teamId);
                  return (
                    <tr key={ps.slotId} className="text-slate-200">
                      <td className="py-3 font-pixel text-[#facc15]">{ps.slotId}</td>
                      <td className="py-3">
                        <span
                          className="px-1.5 py-0.5 text-[10px] font-pixel text-white border border-white/20"
                          style={{ backgroundColor: t.primary }}
                        >
                          {t.id}
                        </span>
                      </td>
                      <td className="py-3 font-pixel text-white">{ps.player.name}</td>
                      <td className="py-3 text-slate-400">{formatStintYears(stint)}</td>
                      <td className="py-3 text-right font-bold text-[#facc15]">{ps.rating}</td>
                      <td className="py-3 text-right font-bold">{ps.ppg}</td>
                      <td className="py-3 text-right text-slate-300">{ps.rpg}</td>
                      <td className="py-3 text-right text-slate-300">{ps.apg}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: THE SCHEDULE */}
      {activeTab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="border-2 border-[#1b2750] bg-[#080c1d] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#1d2b53] pb-2">
              <h3 className="font-pixel text-xs text-[#facc15]">NOTABLE GAMES</h3>
              <span className="text-[11px] font-mono-num text-slate-400">
                HOME {simResult.homeRecord} • AWAY {simResult.awayRecord} • STREAK {simResult.bestStreak}W
              </span>
            </div>

            <div className="space-y-2.5">
              {simResult.notableGames.map((g, idx) => (
                <div
                  key={idx}
                  className="p-3 border border-[#1a264d] bg-[#050711] flex items-start justify-between gap-3"
                >
                  <div>
                    <span
                      className={`inline-block text-[10px] font-pixel px-1.5 py-0.5 mb-1 ${
                        g.won ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {g.tag} • G{g.gameNumber}
                    </span>
                    <p className="text-xs font-mono-num text-slate-300 leading-relaxed">{g.summary}</p>
                  </div>
                  <span className={`font-pixel text-xs shrink-0 ${g.won ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {g.won ? 'W' : 'L'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-2 border-[#1b2750] bg-[#080c1d] p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between border-b border-[#1d2b53] pb-2 mb-3">
                <span className="font-pixel text-xs text-emerald-400">SPOILER-FREE SHARE CARD</span>
                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="text-xs font-pixel text-[#facc15] hover:text-yellow-300 flex items-center gap-1 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{copied ? 'COPIED' : 'COPY'}</span>
                </button>
              </div>
              <pre className="text-xs font-mono-num text-slate-300 bg-[#050711] p-3.5 border border-[#1a264d] whitespace-pre-wrap leading-relaxed">
                {sharePreview}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
