import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  PackageCheck,
  ArrowRight,
  PlusCircle,
  Cpu,
} from 'lucide-react';
import { REPORT_STATUSES, CLAIM_STATUSES } from '../shared/constants.js';

export default function DashboardOverview({
  items,
  matches,
  claims,
  onNavigate,
  onSelectMatch,
}) {
  const lostCount = items.filter((i) => i.type === 'lost' && i.status !== REPORT_STATUSES.RECOVERED).length;
  const foundCount = items.filter((i) => i.type === 'found' && i.status !== REPORT_STATUSES.RECOVERED).length;
  const recoveredCount = claims.filter((c) => c.status === CLAIM_STATUSES.RECOVERED).length;

  const activeMatches = matches
    .filter((m) => {
      const lost = items.find((i) => i.id === m.lostItemId);
      const found = items.find((i) => i.id === m.foundItemId);
      return (
        lost &&
        found &&
        lost.status !== REPORT_STATUSES.RECOVERED &&
        found.status !== REPORT_STATUSES.RECOVERED &&
        lost.status !== REPORT_STATUSES.CLOSED &&
        found.status !== REPORT_STATUSES.CLOSED
      );
    })
    .sort((a, b) => b.score - a.score);

  const cards = [
    {
      label: 'Open Lost Reports',
      value: lostCount,
      sub: 'Unresolved search targets',
      icon: AlertCircle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10 border-rose-500/20',
      target: 'feed',
    },
    {
      label: 'Open Found Reports',
      value: foundCount,
      sub: 'Awaiting owner match',
      icon: CheckCircle2,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/20',
      target: 'feed',
    },
    {
      label: 'Active Matches',
      value: activeMatches.length,
      sub: 'Excludes recovered items',
      icon: Sparkles,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 border-indigo-500/20',
      target: 'matches',
    },
    {
      label: 'Items Recovered',
      value: recoveredCount,
      sub: `${claims.length} total claim(s)`,
      icon: PackageCheck,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      target: 'recovery',
    },
  ];

  const topMatches = activeMatches.slice(0, 4);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-500/25">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Detective Command Center
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            Report a lost or found item to run campus-scoped matching, private verification, and secure handover.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-sm font-semibold transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" /> Report Lost
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" /> Report Found
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.target)}
              className="glass-card glass-card-hover rounded-2xl p-5 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.bg}`}>
                  <Icon className={`w-5 h-5 ${card.color}`} aria-hidden="true" />
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              </div>
              <p className="text-3xl font-display font-bold text-white mt-4">{card.value}</p>
              <p className="text-sm font-semibold text-slate-100 mt-0.5">{card.label}</p>
              <p className="text-xs text-slate-300 mt-1">{card.sub}</p>
            </button>
          );
        })}
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" aria-hidden="true" /> Top Active Matches
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="text-xs text-sky-300 hover:text-sky-200 font-semibold cursor-pointer"
          >
            View All Active Matches
          </button>
        </div>

        {topMatches.length === 0 ? (
          <p className="text-sm text-slate-300 py-8 text-center">
            No active matches right now. Report a Lost or Found item to run matching.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {topMatches.map((match) => {
              const lostItem = items.find((i) => i.id === match.lostItemId);
              const foundItem = items.find((i) => i.id === match.foundItemId);
              if (!lostItem || !foundItem) return null;

              return (
                <button
                  key={match.id}
                  type="button"
                  onClick={() => onSelectMatch(match)}
                  className="w-full text-left rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-sky-500/40 p-3.5 flex items-center justify-between gap-4 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={foundItem.imageUrl}
                      alt={`Found item: ${foundItem.title}`}
                      className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{lostItem.title}</p>
                      <p className="text-xs text-slate-300 truncate">
                        Matched with: {foundItem.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                          <Cpu className="w-3 h-3 text-sky-400" aria-hidden="true" />
                          {match.engine === 'ai-assisted' ? 'AI-assisted' : 'Rule-based'}
                        </span>
                        <span className="text-[11px] text-slate-300 truncate">{foundItem.location}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {match.score}% Score
                    </span>
                    <p className="text-[11px] text-sky-300 mt-1 font-medium">Inspect →</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
