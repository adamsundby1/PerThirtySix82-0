import { HelpCircle, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import { GAME_MODES, MODE_META } from '../utils/campaigns';

export default function Header({
  activeMode,
  onSelectMode,
  onOpenRack,
  isInRack,
  round,
  isComplete,
  targetTeam,
  strikeRuleEnabled,
  onToggleStrikeRule,
  onOpenHelp,
  onRestartDraft,
  totalBadges,
}) {
  const modes = [
    GAME_MODES.QUICK_PLAY,
    GAME_MODES.PERFECT_RUN,
    GAME_MODES.RAINBOW_RUN,
    GAME_MODES.RING_RUN,
  ];

  return (
    <header className="border-b border-[#192347] bg-[#060714]/95 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left Brand + Context */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenRack()}
            className="font-pixel text-xs sm:text-sm tracking-wider text-slate-200 hover:text-[#facc15] transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span className="text-[#facc15]">82-0</span>
          </button>

          {!isInRack && (
            <span className="hidden md:inline-block text-[11px] font-mono-num uppercase tracking-widest text-slate-400 border-l border-[#1d2b53] pl-3">
              {isComplete
                ? 'SEASON COMPLETE'
                : `PICK ${Math.min(round, 6)} OF 6`}
              {targetTeam ? ` • ${targetTeam.id}` : ''}
            </span>
          )}
        </div>

        {/* Center Top-Level 4-Mode Switcher */}
        <nav
          aria-label="Game Modes"
          className="flex flex-wrap items-center gap-1 bg-[#090d20] border border-[#1d2b53] p-1"
        >
          {modes.map((modeId) => {
            const meta = MODE_META[modeId];
            const isActive = activeMode === modeId && !isInRack;
            const isHubActive = activeMode === modeId && isInRack;
            const highlighted = isActive || isHubActive;

            return (
              <button
                key={modeId}
                type="button"
                onClick={() => onSelectMode(modeId)}
                className={`px-2.5 py-1 text-[10px] sm:text-[11px] font-pixel tracking-wider uppercase transition-colors cursor-pointer ${
                  highlighted
                    ? 'bg-[#facc15] text-[#060714] font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-[#111938]'
                }`}
              >
                {meta.label}
              </button>
            );
          })}
        </nav>

        {/* Right Actions: The Rack, 3-Strike, Help, Fast Restart */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenRack}
            className={`px-2.5 py-1.5 border text-[10px] sm:text-[11px] font-pixel tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5 ${
              isInRack
                ? 'bg-[#facc15]/20 border-[#facc15] text-[#facc15]'
                : 'bg-[#0b0f22] border-[#253566] text-slate-200 hover:border-slate-400'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-[#facc15]" />
            <span>THE RACK</span>
            <span className="text-[10px] font-mono-num text-slate-400">({totalBadges})</span>
          </button>

          <button
            type="button"
            onClick={onToggleStrikeRule}
            title="Toggle 3-Strike Skip Rule"
            className={`hidden sm:flex px-2.5 py-1.5 border text-[10px] sm:text-[11px] font-pixel tracking-wider uppercase transition-colors cursor-pointer items-center gap-1 ${
              strikeRuleEnabled
                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                : 'bg-[#0b0f22] border-[#253566] text-slate-300 hover:border-slate-400'
            }`}
          >
            <ShieldAlert className="w-3 h-3" />
            <span>3-STRIKE:{strikeRuleEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            title="How to Play"
            className="px-2.5 py-1.5 border border-[#253566] bg-[#0b0f22] hover:border-slate-400 text-[10px] sm:text-[11px] font-pixel tracking-wider uppercase text-slate-200 transition-colors cursor-pointer flex items-center gap-1"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#facc15]" />
            <span className="hidden lg:inline">HELP</span>
          </button>

          {!isInRack && (
            <button
              type="button"
              onClick={onRestartDraft}
              title="Fast Restart Draft"
              className="px-2.5 sm:px-3 py-1.5 bg-[#facc15] hover:bg-yellow-300 text-[#060714] text-[10px] sm:text-[11px] font-pixel font-bold tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3 stroke-[2.5]" />
              <span>RESTART</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
