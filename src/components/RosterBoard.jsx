import { ROSTER_SLOTS, TEAM_BY_ID } from '../data/nbaTeams';
import { ERA_BY_ID, formatStintYears, stintMatchesEra } from '../utils/campaigns';
import { isPlayerEligibleForSlot } from '../utils/seasonSim';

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
  slotEras = null,
  currentTeam = null,
  allPlayers = [],
}) {
  const draftedNames = new Set(
    Object.values(roster)
      .filter(Boolean)
      .map((pick) => pick.player.name)
  );

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
      {ROSTER_SLOTS.map((slot) => {
        const pick = roster[slot.id];
        const team = pick ? TEAM_BY_ID[pick.teamId] : null;
        const pickStint = pick ? pick.player.teams.find((t) => t.teamId === pick.teamId) : null;
        const requiredEraId = slotEras ? slotEras[slot.id] : null;
        const eraMeta = requiredEraId ? ERA_BY_ID[requiredEraId] : null;

        // Check if currentTeam has >= 1 undrafted player who played for currentTeam during requiredEraId
        let noEligibleForTurn = false;
        if (!pick && !isSpinning && !isComplete && currentTeam && requiredEraId && allPlayers.length > 0) {
          noEligibleForTurn = !allPlayers.some((p) => {
            if (draftedNames.has(p.name)) return false;
            if (!isPlayerEligibleForSlot(p, slot.id)) return false;
            const stint = p.teams.find((t) => t.teamId === currentTeam.id);
            return stintMatchesEra(stint, requiredEraId);
          });
        }

        const isSelected = !pick && selectedSlot === slot.id && !isComplete && !noEligibleForTurn;

        return (
          <button
            key={slot.id}
            type="button"
            disabled={!!pick || isComplete || isSpinning || noEligibleForTurn}
            onClick={() => !pick && !isComplete && !isSpinning && !noEligibleForTurn && onSelectSlot(slot.id)}
            style={
              pick && team
                ? {
                    backgroundColor: `${team.primary}28`,
                    borderColor: `${team.primary}`,
                  }
                : undefined
            }
            className={`relative min-h-[118px] px-3 py-3 border-2 transition-all flex flex-col items-center justify-center text-center ${
              pick
                ? 'cursor-default'
                : noEligibleForTurn
                  ? 'bg-[#070a17]/70 border-[#141c38] opacity-55 cursor-not-allowed'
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
                  : noEligibleForTurn
                    ? 'text-slate-500'
                    : isSelected
                      ? 'text-white'
                      : 'text-[#facc15]'
              }`}
            >
              {slot.label}
            </div>

            {/* Year-Range Lock Pill inside Slot (Rainbow Run) */}
            {!pick && eraMeta && (
              <div className="mt-1.5 flex flex-col items-center">
                <span
                  className="px-2 py-0.5 text-[9px] font-pixel uppercase text-[#060714] font-bold"
                  style={{ backgroundColor: eraMeta.color }}
                >
                  {eraMeta.label}
                </span>
                <span
                  className="text-[10px] font-mono-num mt-0.5"
                  style={{ color: noEligibleForTurn ? '#64748b' : eraMeta.color }}
                >
                  {eraMeta.sublabel}
                </span>
              </div>
            )}

            {/* Slot Body */}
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
                  {pickStint ? `${formatStintYears(pickStint)} • ` : ''}OVR HIDDEN
                </div>
              </div>
            ) : noEligibleForTurn ? (
              <div className="mt-1.5 text-[10px] font-mono-num text-slate-500">
                locked • no {eraMeta?.label} {slot.label}
              </div>
            ) : isSelected ? (
              <div className="mt-2 text-xs font-mono-num text-amber-300 flex items-center">
                <span>naming</span>
                <span className="animate-cursor font-bold">_</span>
              </div>
            ) : (
              <div className="mt-1.5 flex flex-col items-center gap-1">
                {slot.acceptsAny && !eraMeta && (
                  <span className="text-[9px] font-pixel uppercase px-1.5 py-0.5 bg-sky-400/20 text-sky-300 border border-sky-400/40">
                    ANY POS
                  </span>
                )}
                <span className="text-xs font-mono-num text-slate-400">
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
