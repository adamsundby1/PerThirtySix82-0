import { Check, Sparkles } from 'lucide-react';
import { TEAM_BY_ID } from '../data/nbaTeams';
import { NBA_ERAS, checkRainbowConstraint } from '../utils/campaigns';

export default function RainbowChecklist({ roster, slotEras = null }) {
  const status = checkRainbowConstraint(roster, TEAM_BY_ID, slotEras);

  return (
    <div className="border-2 border-[#2a3b73] bg-[#080c1d]/95 overflow-hidden">
      <div className="h-1 w-full rainbow-segment-bar" />
      <div className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Eras Checklist */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-pixel uppercase tracking-wider text-pink-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>RAINBOW CHECKLIST • 5 YEAR BUCKETS</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {NBA_ERAS.map((era) => {
              const hit = status.erasCovered.includes(era.id);
              return (
                <span
                  key={era.id}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono-num border transition-colors ${
                    hit
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-bold'
                      : 'bg-[#050711] border-[#1d2b53] text-slate-400'
                  }`}
                >
                  {hit && <Check className="w-3 h-3 text-emerald-300 stroke-[3]" />}
                  <span>{era.label}</span>
                  <span className="text-[9px] opacity-70">({era.sublabel})</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Divisions Counter */}
        <div className="sm:text-right shrink-0 border-t sm:border-t-0 sm:border-l border-[#192347] pt-2 sm:pt-0 sm:pl-4">
          <div className="text-[10px] font-mono-num uppercase text-slate-400">
            NBA DIVISIONS ({status.divisionCount}/{status.requiredDivisions}+)
          </div>
          <div className="flex items-center sm:justify-end gap-1 mt-1">
            {Array.from({ length: status.requiredDivisions }).map((_, idx) => (
              <span
                key={idx}
                className={`w-5 h-2 border ${
                  idx < status.divisionCount
                    ? 'bg-sky-400 border-sky-300'
                    : 'bg-[#050711] border-[#1d2b53]'
                }`}
              />
            ))}
          </div>
          {status.divisionsCovered.length > 0 && (
            <div className="text-[10px] font-mono-num text-sky-300/90 mt-1 truncate max-w-[210px]">
              {status.divisionsCovered.join(' • ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
