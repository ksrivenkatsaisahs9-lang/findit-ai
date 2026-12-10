import { X, CheckCircle2, Clock, Sparkles, ArrowRight } from 'lucide-react';

export default function WorkflowResultModal({ result, onClose, onInspectMatch }) {
  if (!result) return null;
  const { item, trace, newMatches } = result;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="glass-card rounded-2xl w-full max-w-xl border border-blue-500/35 shadow-2xl overflow-hidden animate-slide-up">
        <div className="px-6 py-4 bg-[#0A1124] border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sky-400" />
            <h3 className="font-display font-bold text-white text-base">
              Agentic Workflow Executed
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-sky-400 font-semibold">
              Report Registered ({item.type})
            </p>
            <p className="text-sm font-semibold text-white mt-0.5">{item.title}</p>
          </div>

          <div className="space-y-2.5">
            {trace.map((step, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 flex items-start gap-3"
              >
                {step.status === 'completed' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-bold text-white">{step.agent}</p>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{step.detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Continue to Feed
            </button>
            {newMatches.length > 0 && (
              <button
                onClick={() => onInspectMatch(newMatches[0])}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 cursor-pointer"
              >
                Inspect {newMatches[0].score}% Match <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
