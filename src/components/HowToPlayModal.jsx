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

        <div className="p-5 space-y-3.5 text-xs font-mono-num text-slate-300 leading-relaxed max-h-[75vh] overflow-y-auto">
          <p>
            Draft an all-time 6-man NBA squad across 6 random franchise spins and chase the mythical{' '}
            <span className="text-[#facc15] font-bold">82-0</span> regular season.
          </p>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] space-y-1">
            <div className="font-pixel text-[11px] text-[#facc15]">1. SPIN &amp; CHOOSE YOUR SLOT</div>
            <p className="text-slate-400">
              Each round reveals 1 of the 30 NBA franchises (historical lineages like Seattle SuperSonics → OKC, New Jersey Nets → BKN, and Vancouver Grizzlies → MEM count!). Click any open slot (<strong className="text-white">PG, SG, SF, PF, C, 6TH</strong>) — you can switch open slots freely before locking.
            </p>
          </div>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] space-y-1">
            <div className="font-pixel text-[11px] text-[#facc15]">2. DUAL-POSITION ELIGIBILITY</div>
            <p className="text-slate-400">
              Players carry 1–2 positions with their primary listed first (e.g., Michael Jordan is <strong className="text-white">SG/SF</strong>, LeBron James is <strong className="text-white">PF/SF</strong>) and can go into either slot—or <strong className="text-white">6TH</strong> (any position).
            </p>
          </div>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] space-y-1">
            <div className="font-pixel text-[11px] text-[#facc15]">3. 3-LETTER SINGLE AUTOFILL</div>
            <p className="text-slate-400">
              Type a player&apos;s name from memory. After 3+ characters, a single eligible match for that rolled team and selected slot autofills below. Hit <strong className="text-white">Lock ↵</strong> to submit.
            </p>
          </div>

          <div className="p-3 border border-[#1d2b53] bg-[#0b1024] space-y-1">
            <div className="font-pixel text-[11px] text-[#facc15]">4. BLIND OVR &amp; OPTIMAL REVEAL</div>
            <p className="text-slate-400">
              Franchise-specific overalls stay hidden until all 6 picks are locked. At the end, simulate the 82-game season and compare your squad against the <strong className="text-white">optimal roster</strong> your dealt teams could have made!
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
            START DRAFTING
          </button>
        </div>
      </div>
    </div>
  );
}
