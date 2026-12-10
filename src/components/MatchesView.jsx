import { Sparkles, Cpu, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { REPORT_STATUSES } from '../shared/constants.js';

export default function MatchesView({ matches, items, claims, onSelectMatch }) {
  // Exclude recovered/closed items from active matches
  const activeMatches = [...matches]
    .filter((m) => {
      const lost = items.find((i) => i.id === m.lostItemId);
      const found = items.find((i) => i.id === m.foundItemId);
      if (!lost || !found) return false;
      if (
        lost.status === REPORT_STATUSES.RECOVERED ||
        found.status === REPORT_STATUSES.RECOVERED ||
        lost.status === REPORT_STATUSES.CLOSED ||
        found.status === REPORT_STATUSES.CLOSED
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-400" aria-hidden="true" /> Active Matches
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Scored across description keywords, category, location, timestamp, and colour similarity. Recovered items are excluded.
          </p>
        </div>
        <span className="text-xs text-slate-200 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg self-start">
          {activeMatches.length} Active Match(es)
        </span>
      </div>

      {activeMatches.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-300 text-sm">
          No active unresolved matches right now. Report a Lost or Found item to run matching.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {activeMatches.map((match) => {
            const lostItem = items.find((i) => i.id === match.lostItemId);
            const foundItem = items.find((i) => i.id === match.foundItemId);
            const existingClaim = claims.find((c) => c.matchId === match.id);

            return (
              <article key={match.id} className="glass-card glass-card-hover rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-200">
                    <Cpu className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                    {match.engine === 'ai-assisted' ? 'AI-assisted matching' : 'Rule-based matching'}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      match.score >= 85
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-sky-500/15 text-sky-200 border-sky-500/30'
                    }`}
                  >
                    {match.score}% Match Score
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-950/75 border border-rose-500/20 p-3 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300">Lost</span>
                    <img
                      src={lostItem.imageUrl}
                      alt={`Lost item: ${lostItem.title}`}
                      className="w-full h-24 object-cover rounded-lg border border-slate-800"
                    />
                    <p className="text-xs font-semibold text-white line-clamp-1">{lostItem.title}</p>
                    <p className="text-[11px] text-slate-300 line-clamp-1">{lostItem.location}</p>
                  </div>

                  <div className="rounded-xl bg-slate-950/75 border border-sky-500/20 p-3 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Found</span>
                    <img
                      src={foundItem.imageUrl}
                      alt={`Found item: ${foundItem.title}`}
                      className="w-full h-24 object-cover rounded-lg border border-slate-800"
                    />
                    <p className="text-xs font-semibold text-white line-clamp-1">{foundItem.title}</p>
                    <p className="text-[11px] text-slate-300 line-clamp-1">{foundItem.location}</p>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-slate-300">
                  {match.reasons.slice(0, 3).map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  {existingClaim ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 capitalize">
                      <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Claim: {existingClaim.status.replace('_', ' ')}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-300">Ownership verification ready</span>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectMatch(match)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {existingClaim ? 'View Details' : 'Verify & Claim'}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
