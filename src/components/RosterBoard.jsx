import { ROSTER_SLOTS, TEAM_BY_ID } from '../data/nbaTeams';

const SLOT_HOTKEYS = {
  PG: '1',
  SG: '2',
  SF: '3',
  PF: '4',
  C: '5',
  '6TH': '6',
};

export default function RosterBoard({
  roster,
  selectedSlot,
  onSelectSlot,
  isSpinning,
  isComplete,
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
      {ROSTER_SLOTS.map((slot) => {
        const pick = roster[slot.id];
        const team = pick ? TEAM_BY_ID[pick.teamId] : null;
        const isSelected = !pick && selectedSlot === slot.id && !isComplete;

        return (
          <button
            key={slot.id}
            type="button"
            disabled={!!pick || isComplete || isSpinning}
            onClick={() => !pick && !isComplete && !isSpinning && onSelectSlot(slot.id)}
            style={
              pick && team
                ? {
                    backgroundColor: `${team.primary}28`,
                    borderColor: `${team.primary}`,
                  }
                : undefined
            }
            className={`relative min-h-[108px] px-3 py-3 border-2 transition-all flex flex-col items-center justify-center text-center ${
              pick
                ? 'cursor-default'
                : isSelected
                  ? 'bg-[#0b1128] border-[#facc15] shadow-[0_0_20px_-6px_rgba(250,204,21,0.55)] cursor-pointer'
                  : 'bg-[#080c1d]/95 border-[#1a264d] hover:border-[#395099] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
            }`}
          >
            {/* Top-right Hotkey Keycap */}
            <span
              className={`absolute top-2 right-2 w-5 h-5 flex items-center justify-center text-[10px] font-mono-num font-bold border ${
                pick
                  ? 'border-white/25 text-white/60 bg-black/25'
                  : isSelected
                    ? 'bg-[#facc15] border-[#facc15] text-[#060714]'
                    : 'border-[#253566] text-slate-400 bg-[#0b1024]'
              }`}
            >
              {SLOT_HOTKEYS[slot.id]}
            </span>

            {/* Slot Label */}
            <div
              className={`font-pixel text-xs tracking-wider uppercase ${
                pick
                  ? 'text-white/80'
                  : isSelected
                    ? 'text-white'
                    : 'text-[#facc15]'
              }`}
            >
              {slot.label}
            </div>

            {/* Slot Body: NO player OVR shown during draft! */}
            {pick ? (
              <div className="mt-2 w-full">
                <div className="inline-flex items-center justify-center gap-1.5 mb-1">
                  <span
                    className="text-[10px] font-pixel px-1.5 py-0.5 text-white border border-white/25"
                    style={{ backgroundColor: team.primary }}
                  >
                    {team.id}
                  </span>
                  <span className="text-[10px] font-mono-num text-slate-300">
                    {pick.player.positions.join('/')}
                  </span>
                </div>
                <div className="font-pixel text-[11px] sm:text-xs text-white truncate px-1">
                  {pick.player.name}
                </div>
                <div className="text-[9px] font-mono-num uppercase tracking-widest text-slate-400 mt-1">
                  OVR HIDDEN
                </div>
              </div>
            ) : isSelected ? (
              <div className="mt-3 text-xs font-mono-num text-amber-300 flex items-center">
                <span>naming</span>
                <span className="animate-cursor font-bold">_</span>
              </div>
            ) : (
              <div className="mt-2 flex flex-col items-center gap-1">
                {slot.acceptsAny && (
                  <span className="text-[9px] font-pixel uppercase px-1.5 py-0.5 bg-sky-400/20 text-sky-300 border border-sky-400/40">
                    ANY POS
                  </span>
                )}
                <span className="text-xs font-mono-num text-slate-400 mt-0.5">
                  + pick
                </span>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
