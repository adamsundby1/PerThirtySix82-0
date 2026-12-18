import { HelpCircle, RotateCcw, ShieldAlert } from 'lucide-react';

export default function Header({
  round,
  isComplete,
  strikeRuleEnabled,
  onToggleStrikeRule,
  onOpenHelp,
  onRestart,
}) {
  return (
    <header className="border-b border-[#192347] bg-[#060714]/95 sticky top-0 z-30">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Left Title */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onRestart}
            className="font-pixel text-xs sm:text-sm tracking-wider text-slate-300 hover:text-yellow-300 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <span className="text-yellow-400">◄</span>
            <span>82-0 HOME</span>
          </button>

          <span className="hidden sm:inline-block text-[11px] font-mono-num uppercase tracking-widest text-slate-400 border-l border-[#1d2b53] pl-4">
            {isComplete ? 'SEASON COMPLETE' : `PICK ${Math.min(round, 6)} OF 6`}
          </span>
        </div>

        {/* Right Controls (17-0 style sharp bordered buttons) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleStrikeRule}
            title="Toggle 3-Strike Skip Rule"
            className={`px-2.5 py-1.5 border text-[11px] font-pixel tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5 ${
              strikeRuleEnabled
                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                : 'bg-[#0b0f22] border-[#253566] text-slate-300 hover:border-slate-400'
            }`}
          >
            <ShieldAlert className="w-3 h-3" />
            <span className="hidden sm:inline">3-STRIKE:</span>
            <span>{strikeRuleEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="px-3 py-1.5 border border-[#253566] bg-[#0b0f22] hover:border-slate-400 text-[11px] font-pixel tracking-wider uppercase text-slate-200 transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5 text-yellow-400" />
            <span className="hidden sm:inline">HOW TO PLAY</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="px-3 py-1.5 bg-[#facc15] hover:bg-yellow-300 text-[#060714] text-[11px] font-pixel font-bold tracking-wider uppercase transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <RotateCcw className="w-3 h-3 stroke-[2.5]" />
            <span>NEW DRAFT</span>
          </button>
        </div>
      </div>
    </header>
  );
}
