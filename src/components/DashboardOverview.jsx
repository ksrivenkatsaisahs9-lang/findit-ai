import {
  AlertCircle,
  CheckCircle2,
  Sparkles,
  PackageCheck,
  ArrowRight,
  Activity,
  PlusCircle,
  Cpu,
} from 'lucide-react';

export default function DashboardOverview({
  items,
  matches,
  claims,
  agentLogs,
  onNavigate,
  onSelectMatch,
}) {
  const lostCount = items.filter((i) => i.type === 'lost').length;
  const foundCount = items.filter((i) => i.type === 'found').length;
  const recoveredCount = claims.filter((c) => c.status === 'recovered').length;

  const cards = [
    {
      label: 'Lost Reports',
      value: lostCount,
      sub: 'Active search targets',
      icon: AlertCircle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10 border-rose-500/20',
      target: 'feed',
    },
    {
      label: 'Found Reports',
      value: foundCount,
      sub: 'Indexed by Detective AI',
      icon: CheckCircle2,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/20',
      target: 'feed',
    },
    {
      label: 'AI Matches',
      value: matches.length,
      sub: 'Confidence >= 52%',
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

  const topMatches = [...matches].sort((a, b) => b.score - a.score).slice(0, 4);

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Quick Actions Banner */}
      <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-500/25">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Detective Command Center
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Report a lost or found item to automatically trigger the 4-agent matching &amp; verification pipeline.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate('report-lost')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-sm font-semibold transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Report Lost
          </button>
          <button
            onClick={() => onNavigate('report-found')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Report Found
          </button>
        </div>
      </div>

      {/* Interactive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              onClick={() => onNavigate(card.target)}
              className="glass-card glass-card-hover rounded-2xl p-5 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className={`w-10 h-10 rounded-xl border flex items-center justify-center ${card.bg}`}>
                  <Icon className={`w-5 h-5 ${card.color}`} />
                </span>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </div>
              <p className="text-3xl font-display font-bold text-white mt-4">{card.value}</p>
              <p className="text-sm font-semibold text-slate-200 mt-0.5">{card.label}</p>
              <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Main Grid: Top Matches + Agent Activity Log */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-400" /> Top Confidence Matches
            </h3>
            <button
              onClick={() => onNavigate('matches')}
              className="text-xs text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          {topMatches.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">
              No matches detected yet. Report a Lost or Found item to run the Matching Agent.
            </p>
          ) : (
            <div className="space-y-3">
              {topMatches.map((match) => {
                const lostItem = items.find((i) => i.id === match.lostItemId);
                const foundItem = items.find((i) => i.id === match.foundItemId);
                if (!lostItem || !foundItem) return null;

                return (
                  <div
                    key={match.id}
                    onClick={() => onSelectMatch(match)}
                    className="rounded-xl bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 hover:border-sky-500/40 p-3.5 flex items-center justify-between gap-4 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={foundItem.imageUrl}
                        alt={foundItem.title}
                        className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{lostItem.title}</p>
                        <p className="text-xs text-slate-400 truncate">
                          Matched with: {foundItem.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                            <Cpu className="w-3 h-3 text-sky-400" />
                            {match.engine === 'ai-powered' ? 'AI-Powered' : 'Rule-Based'}
                          </span>
                          <span className="text-[11px] text-slate-400 truncate">{foundItem.location}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        {match.score}%
                      </span>
                      <p className="text-[11px] text-sky-400 mt-1 font-medium">Inspect →</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Agent Activity Stream */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-400" /> Agentic Workflow Log
            </h3>
            <span className="text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
              Active
            </span>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {agentLogs.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className="rounded-xl bg-slate-950/70 border border-slate-800/80 p-3 space-y-1"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-sky-400">{log.agent}</span>
                  <span className="text-slate-500">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{log.action}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
