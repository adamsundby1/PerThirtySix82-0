import { useEffect, useState } from 'react';
import { History, Lock } from 'lucide-react';
import { NBA_TEAMS } from '../data/nbaTeams';
import { GAME_MODES, MODE_META } from '../utils/campaigns';

export default function TeamSpinner({
  currentTeam,
  isSpinning,
  round,
  filledCount,
  activeMode,
  isRound1Locked,
  rainbowProgressCount = 0,
}) {
  const [cycleTeam, setCycleTeam] = useState(currentTeam);

  useEffect(() => {
    if (!isSpinning) {
      return;
    }
    let idx = Math.floor(Math.random() * NBA_TEAMS.length);
    const interval = setInterval(() => {
      idx = (idx + 3) % NBA_TEAMS.length;
      setCycleTeam(NBA_TEAMS[idx]);
    }, 65);

    return () => clearInterval(interval);
  }, [isSpinning]);

  const displayTeam = isSpinning ? cycleTeam || currentTeam : currentTeam;
  if (!displayTeam) return null;

  const modeLabel = MODE_META[activeMode]?.label || 'Quick Play';

  return (
    <div className="w-full">
      {/* Rainbow Run Header Strip (matches screenshot: RAINBOW RUN • X/30 • A SLOT FOR EACH ERA) */}
      {activeMode === GAME_MODES.RAINBOW_RUN && (
        <div className="bg-[#18150c] border-x border-t border-[#3b3117] px-4 py-1.5 text-center">
          <span className="font-pixel text-[10px] sm:text-[11px] tracking-[0.18em] text-[#facc15] uppercase">
            RAINBOW RUN • {rainbowProgressCount}/30 • A SLOT FOR EACH ERA
          </span>
        </div>
      )}

      <div
        className="relative w-full px-5 sm:px-7 py-4 sm:py-5 border-b-[3px] banner-stripes transition-colors duration-200 shadow-lg"
        style={{
          backgroundColor: displayTeam.primary,
          borderBottomColor: displayTeam.secondary,
        }}
      >
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Team Emblem */}
          <div
            className="w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center font-pixel text-lg sm:text-xl font-bold shrink-0 border-2 shadow-md"
            style={{
              backgroundColor: 'rgba(6, 7, 20, 0.35)',
              borderColor: displayTeam.secondary,
              color: '#ffffff',
              textShadow: '0 2px 4px rgba(0,0,0,0.6)',
            }}
          >
            {displayTeam.id}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="text-[11px] font-mono-num uppercase tracking-[0.22em] text-white/80 leading-none">
                {displayTeam.city} • {displayTeam.division}
              </div>
              {activeMode !== GAME_MODES.QUICK_PLAY && (
                <span className="text-[10px] font-pixel uppercase px-2 py-0.5 bg-black/40 border border-white/25 text-[#facc15] shrink-0">
                  {modeLabel}
                </span>
              )}
            </div>

            <div className="font-pixel text-2xl sm:text-3xl font-bold text-white tracking-tight truncate leading-tight drop-shadow">
              {displayTeam.shortName}
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-2">
              <div className="flex items-center gap-1">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const isFilled = idx < filledCount;
                  const isCurrent = idx === round - 1 && !isFilled;
                  return (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 border ${
                        isFilled
                          ? 'bg-white border-white'
                          : isCurrent
                            ? 'bg-yellow-300 border-yellow-300 animate-pulse'
                            : 'bg-transparent border-white/50'
                      }`}
                    />
                  );
                })}
              </div>

              {isRound1Locked ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono-num uppercase tracking-wider text-yellow-200 font-bold">
                  <Lock className="w-3 h-3" />
                  <span>CAMPAIGN LOCK • ROUND 1</span>
                </span>
              ) : (
                <span className="text-[11px] font-mono-num uppercase tracking-wider text-white/85">
                  {isSpinning ? 'SPINNING FRANCHISE...' : 'YOUR TEAM'}
                </span>
              )}

              {!isSpinning && displayTeam.lineages.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono-num uppercase tracking-wide bg-black/35 text-white/90 px-2 py-0.5 border border-white/20">
                  <History className="w-3 h-3 text-yellow-300" />
                  <span>Incl. {displayTeam.lineages.join(' / ')}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
