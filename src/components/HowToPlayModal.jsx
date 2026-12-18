import { X } from 'lucide-react';

export default function HowToPlayModal({
  isOpen,
  onClose,
  strikeRuleEnabled,
  onToggleStrikeRule,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border-2 border-[#2a3b73] bg-[#080c1d] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[#1c2852] bg-[#0b1026] flex items-center justify-between">
          <h2 className="font-pixel text-sm sm:text-base text-[#facc15] tracking-wider">
            HOW TO PLAY 82-0
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs font-mono-num text-slate-300 leading-relaxed max-h-[75vh] overflow-y-auto">
          <p>
            Draft an all-time 6-man NBA squad across 6 franchise turns (PG, SG, SF, PF, C, 6TH) and chase <span className="text-[#facc15] font-bold">82-0</span> or an NBA Championship.
          </p>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] space-y-1">
            <div className="font-pixel text-[11px] text-[#facc15]">4 GAME MODES</div>
            <ul className="text-slate-400 space-y-1">
              <li><strong className="text-sky-300">Quick Play:</strong> 6 random spins. No duplicates.</li>
              <li><strong className="text-emerald-300">Perfect Run:</strong> Pick a team (Round 1 locked) and go 82-0.</li>
              <li><strong className="text-pink-300">Rainbow Run:</strong> Go 82-0 with 5 year-locked slots (Pre-1990, &apos;90s, 2000s, 2010s, 2020s — matching each player&apos;s years on that team) &amp; 4+ NBA Divisions.</li>
              <li><strong className="text-[#facc15]">Ring Run:</strong> Qualify for the playoffs &amp; win 4 tough Best-of-7 series to claim the Ring.</li>
            </ul>
          </div>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] space-y-1">
            <div className="font-pixel text-[11px] text-[#facc15]">DRAFTING &amp; LINEAGES</div>
            <p className="text-slate-400">
              Historical lineages count (OKC/SEA, BKN/NJN, MEM/VAN, LAL/MIN, etc.). Players carry 1–2 positions (primary first) and can go into either slot or <strong className="text-white">6TH</strong>. Overalls stay hidden until all 6 picks lock, then compare against the <strong className="text-white">Optimal Roster</strong>!
            </p>
          </div>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] flex items-center justify-between gap-3">
            <div>
              <div className="font-pixel text-[11px] text-rose-300">3-STRIKE SKIP RULE</div>
              <p className="text-slate-400 mt-0.5">
                When ON, 3 invalid picks in a round auto-spins a new franchise.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleStrikeRule}
              className={`px-3 py-1.5 border font-pixel text-[11px] cursor-pointer shrink-0 ${
                strikeRuleEnabled
                  ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                  : 'bg-[#060714] border-[#253566] text-slate-400'
              }`}
            >
              {strikeRuleEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[#1c2852] bg-[#0b1026] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#facc15] hover:bg-yellow-300 text-[#060714] font-pixel text-xs font-bold cursor-pointer"
          >
            LET&apos;S DRAFT
          </button>
        </div>
      </div>
    </div>
  );
}
