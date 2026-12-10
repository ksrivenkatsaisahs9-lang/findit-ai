import { Sparkles, Cpu, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';

export default function MatchesView({ matches, items, claims, onSelectMatch }) {
  const sorted = [...matches].sort((a, b) => b.score - a.score);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-400" /> AI-Detected Matches
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Automatically scored across description, category, location, timestamp, and visual signature.
          </p>
        </div>
        <span className="text-xs text-slate-300 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg self-start">
          {sorted.length} Active Match(es)
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          No matches found yet. Report a Lost or Found item to trigger the Matching Agent.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {sorted.map((match) => {
            const lostItem = items.find((i) => i.id === match.lostItemId);
            const foundItem = items.find((i) => i.id === match.foundItemId);
            if (!lostItem || !foundItem) return null;

            const existingClaim = claims.find((c) => c.matchId === match.id);

            return (
              <div key={match.id} className="glass-card glass-card-hover rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
                    <Cpu className="w-3.5 h-3.5 text-sky-400" />
                    {match.engine === 'ai-powered' ? 'AI-Powered Semantic' : 'Rule-Based Multi-Signal'}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${
                      match.score >= 85
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                    }`}
                  >
                    {match.score}% Confidence
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-950/75 border border-rose-500/20 p-3 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400">Lost</span>
                    <img
                      src={lostItem.imageUrl}
                      alt={lostItem.title}
                      className="w-full h-24 object-cover rounded-lg border border-slate-800"
                    />
                    <p className="text-xs font-semibold text-white line-clamp-1">{lostItem.title}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{lostItem.location}</p>
                  </div>

                  <div className="rounded-xl bg-slate-950/75 border border-sky-500/20 p-3 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">Found</span>
                    <img
                      src={foundItem.imageUrl}
                      alt={foundItem.title}
                      className="w-full h-24 object-cover rounded-lg border border-slate-800"
                    />
                    <p className="text-xs font-semibold text-white line-clamp-1">{foundItem.title}</p>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{foundItem.location}</p>
                  </div>
                </div>

                <ul className="space-y-1 text-xs text-slate-300">
                  {match.reasons.slice(0, 3).map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  {existingClaim ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 capitalize">
                      <ShieldCheck className="w-4 h-4" /> Claim: {existingClaim.status.replace('_', ' ')}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Ownership verification ready</span>
                  )}

                  <button
                    onClick={() => onSelectMatch(match)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {existingClaim ? 'View Details' : 'Verify & Claim'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
