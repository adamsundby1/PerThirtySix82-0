import { Check, Crown, Play, Shuffle, Sparkles, Trophy } from 'lucide-react';
import { NBA_DIVISIONS, NBA_TEAMS } from '../data/nbaTeams';
import { GAME_MODES, MODE_META } from '../utils/campaigns';

function DifficultyBar({ difficulty }) {
  // 10-pip meter: green (easy) -> amber (medium) -> red (tough)
  return (
    <div className="flex items-center justify-center gap-0.5 mt-2" title={`Franchise Difficulty: ${difficulty}/10`}>
      {Array.from({ length: 10 }).map((_, idx) => {
        const filled = idx < difficulty;
        let colorClass = 'bg-[#1a2448]';
        if (filled) {
          if (difficulty <= 3) colorClass = 'bg-emerald-400';
          else if (difficulty <= 6) colorClass = 'bg-amber-400';
          else colorClass = 'bg-rose-500';
        }
        return <span key={idx} className={`w-2 h-1.5 ${colorClass}`} />;
      })}
    </div>
  );
}

export default function CampaignHub({
  selectedCampaignMode,
  onSelectCampaignMode,
  progress,
  onLaunchTeam,
  onLaunchQuickPlay,
}) {
  const activeCampaign =
    selectedCampaignMode === GAME_MODES.QUICK_PLAY
      ? GAME_MODES.PERFECT_RUN
      : selectedCampaignMode;

  const perfectCount = progress.perfect.length;
  const rainbowCount = progress.rainbow.length;
  const ringCount = progress.ring.length;

  const campaignCards = [
    {
      id: GAME_MODES.PERFECT_RUN,
      title: 'Perfect Run',
      count: perfectCount,
      desc: 'Go 82-0 with every franchise (Round 1 locked to your team).',
      icon: Check,
      barType: 'perfect',
      badgeColor: 'text-emerald-400',
    },
    {
      id: GAME_MODES.RING_RUN,
      title: 'Ring Run',
      count: ringCount,
      desc: 'Qualify & win 4 tough Best-of-7 playoff rounds to claim the Ring.',
      icon: Crown,
      barType: 'ring',
      badgeColor: 'text-[#facc15]',
    },
    {
      id: GAME_MODES.RAINBOW_RUN,
      title: 'Rainbow Run',
      count: rainbowCount,
      desc: 'Hit all 5 year buckets (Pre-1990 through 2020s) + 4+ divisions and finish 82-0.',
      icon: Sparkles,
      barType: 'rainbow',
      badgeColor: 'text-pink-400',
    },
  ];

  const handleRandomUndone = () => {
    const completedList =
      activeCampaign === GAME_MODES.PERFECT_RUN
        ? progress.perfect
        : activeCampaign === GAME_MODES.RAINBOW_RUN
          ? progress.rainbow
          : progress.ring;
    const undone = NBA_TEAMS.filter((t) => !completedList.includes(t.id));
    const pool = undone.length > 0 ? undone : NBA_TEAMS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onLaunchTeam(pick, activeCampaign);
  };

  return (
    <div className="space-y-6">
      {/* Hero Header (matches Screenshot 1 & 2) */}
      <div className="text-center space-y-2 pt-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 border border-[#253566] bg-[#090d20] text-[10px] font-mono-num uppercase tracking-[0.22em] text-[#facc15]">
          <Trophy className="w-3.5 h-3.5" />
          <span>THE RACK • CAMPAIGN LOCKER</span>
        </div>
        <h1 className="font-pixel text-2xl sm:text-4xl text-white tracking-wide">
          Select Your Franchise
        </h1>
        <p className="text-[11px] sm:text-xs font-mono-num uppercase tracking-wider text-slate-400">
          A TOUGHER FRANCHISE (REDDER BAR) IS HARDER TO RUN THE TABLE. PICK YOUR FIGHTER.
        </p>
      </div>

      {/* Persistent Counters Bar */}
      <div className="grid grid-cols-3 gap-2.5 max-w-3xl mx-auto">
        <div className="border border-[#1d2b53] bg-[#080c1d] px-3 py-2.5 text-center">
          <div className="text-[10px] font-mono-num uppercase text-slate-400">Perfect Runs</div>
          <div className="font-pixel text-sm sm:text-base text-emerald-400 mt-0.5">
            {perfectCount}/30
          </div>
        </div>
        <div className="border border-[#1d2b53] bg-[#080c1d] px-3 py-2.5 text-center">
          <div className="text-[10px] font-mono-num uppercase text-slate-400">Rainbow Runs</div>
          <div className="font-pixel text-sm sm:text-base text-pink-400 mt-0.5">
            {rainbowCount}/30
          </div>
        </div>
        <div className="border border-[#1d2b53] bg-[#080c1d] px-3 py-2.5 text-center">
          <div className="text-[10px] font-mono-num uppercase text-slate-400">Rings</div>
          <div className="font-pixel text-sm sm:text-base text-[#facc15] mt-0.5">
            {ringCount}/30
          </div>
        </div>
      </div>

      {/* 3 Campaign Mode Cards (matching PerThirtySix Screenshot) */}
      <div className="space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {campaignCards.map((card) => {
            const Icon = card.icon;
            const isSelected = activeCampaign === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectCampaignMode(card.id)}
                className={`text-left border-2 bg-[#080c1d] transition-all cursor-pointer overflow-hidden ${
                  isSelected
                    ? 'border-[#facc15] shadow-[0_0_24px_-8px_rgba(250,204,21,0.5)]'
                    : 'border-[#1c2852] hover:border-[#395099]'
                }`}
              >
                {/* Segmented Top Bar */}
                {card.barType === 'rainbow' ? (
                  <div className="h-2 w-full rainbow-segment-bar" />
                ) : card.barType === 'ring' ? (
                  <div className="h-2 w-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500" />
                ) : (
                  <div className="h-2 w-full bg-gradient-to-r from-emerald-500 via-green-400 to-emerald-500" />
                )}

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${card.badgeColor}`} />
                      <span className="font-pixel text-sm text-white">{card.title}</span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-slate-300">
                      {card.count}/30
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-[#111936] overflow-hidden">
                    <div
                      className={`h-full ${
                        card.barType === 'rainbow'
                          ? 'rainbow-segment-bar'
                          : card.barType === 'ring'
                            ? 'bg-[#facc15]'
                            : 'bg-emerald-400'
                      }`}
                      style={{ width: `${(card.count / 30) * 100}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Subtitle + Action Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs font-mono-num text-slate-300">
            <span className="text-[#facc15] font-bold mr-2">
              {MODE_META[activeCampaign].label.toUpperCase()}:
            </span>
            {campaignCards.find((c) => c.id === activeCampaign)?.desc}
          </p>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onLaunchQuickPlay}
              className="text-[11px] font-pixel text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3 h-3" />
              <span>QUICK PLAY</span>
            </button>

            <button
              type="button"
              onClick={handleRandomUndone}
              className="text-[11px] font-pixel text-[#facc15] hover:text-yellow-300 flex items-center gap-1 cursor-pointer"
            >
              <Shuffle className="w-3 h-3" />
              <span>RANDOM UNDONE ▸</span>
            </button>
          </div>
        </div>
      </div>

      {/* 30-Team Grid Grouped by 6 NBA Divisions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
        {NBA_DIVISIONS.map((div) => {
          const divTeams = NBA_TEAMS.filter((t) => t.division === div.id);
          return (
            <div key={div.id} className="space-y-2">
              <div className="flex items-center justify-between border-b border-[#192347] pb-1">
                <span className="font-pixel text-[11px] tracking-wider uppercase text-[#facc15]">
                  {div.name}
                </span>
                <span className="text-[10px] font-mono-num uppercase text-slate-500">
                  {div.conference}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {divTeams.map((team) => {
                  const hasPerfect = progress.perfect.includes(team.id);
                  const hasRainbow = progress.rainbow.includes(team.id);
                  const hasRing = progress.ring.includes(team.id);

                  // Card border priority: Rainbow prismatic > Gold Ring > Perfect Emerald > Default
                  let cardClass =
                    'border-2 border-[#1a264d] bg-[#080c1d]/95 hover:border-[#4b67bd]';
                  if (hasRainbow) {
                    cardClass = 'rainbow-card hover:brightness-110';
                  } else if (hasRing) {
                    cardClass =
                      'border-2 border-[#facc15] bg-[#0e1222] shadow-[0_0_16px_-6px_rgba(250,204,21,0.45)]';
                  } else if (hasPerfect) {
                    cardClass =
                      'border-2 border-emerald-400/80 bg-[#091522]';
                  }

                  return (
                    <button
                      key={team.id}
                      type="button"
                      onClick={() => onLaunchTeam(team, activeCampaign)}
                      className={`relative p-3 text-center transition-all cursor-pointer flex flex-col items-center justify-between min-h-[108px] ${cardClass}`}
                    >
                      {/* Top-right Earned Badges */}
                      <div className="w-full flex items-center justify-between min-h-[16px]">
                        <span className="text-[9px] font-mono-num text-slate-500">
                          {team.id}
                        </span>
                        <div className="flex items-center gap-1">
                          {hasPerfect && (
                            <span
                              title="Perfect Run (82-0)"
                              className="w-4 h-4 flex items-center justify-center bg-emerald-500/20 border border-emerald-400 text-emerald-300"
                            >
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                          {hasRainbow && (
                            <span
                              title="Rainbow Run"
                              className="w-4 h-4 flex items-center justify-center bg-pink-500/20 border border-pink-400 text-pink-300"
                            >
                              <Sparkles className="w-2.5 h-2.5" />
                            </span>
                          )}
                          {hasRing && (
                            <span
                              title="NBA Finals Ring"
                              className="w-4 h-4 flex items-center justify-center bg-[#facc15]/20 border border-[#facc15] text-[#facc15]"
                            >
                              <Crown className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Team Emblem */}
                      <div
                        className="w-10 h-10 flex items-center justify-center font-pixel text-xs font-bold text-white border-2 my-1"
                        style={{
                          backgroundColor: team.primary,
                          borderColor: team.secondary,
                        }}
                      >
                        {team.id}
                      </div>

                      <div className="font-pixel text-[11px] text-white truncate max-w-full">
                        {team.shortName}
                      </div>

                      <DifficultyBar difficulty={team.difficulty} />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
