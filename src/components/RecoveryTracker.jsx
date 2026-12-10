import {
  PackageCheck,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  KeyRound,
  MapPin,
} from 'lucide-react';
import { RECOVERY_STAGES } from '../agents/recoveryAgent';

export default function RecoveryTracker({ claims, items, onAdvanceClaim }) {
  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-emerald-400" /> Claim Approval &amp; Recovery Tracker
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Managed by the Recovery Agent — review ownership answers, approve claims, issue handoff codes, and confirm item recovery.
        </p>
      </div>

      {claims.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          No active claims yet. Open an AI Match and click &quot;Verify Ownership &amp; Claim&quot; to start recovery.
        </div>
      ) : (
        <div className="space-y-5">
          {claims.map((claim) => {
            const lostItem = items.find((i) => i.id === claim.lostItemId);
            const foundItem = items.find((i) => i.id === claim.foundItemId);
            const currentStageIdx = RECOVERY_STAGES.findIndex((s) => s.key === claim.status);

            return (
              <div key={claim.id} className="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display font-bold text-white text-base">
                        {lostItem?.title || 'Claimed Item'}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          claim.status === 'recovered'
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : claim.status === 'rejected'
                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                            : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                        }`}
                      >
                        {claim.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Claimant: <span className="text-slate-200 font-medium">{claim.claimantName}</span> •
                      Verification Score:{' '}
                      <span className="text-emerald-400 font-semibold">{claim.verificationScore}%</span>
                    </p>
                  </div>

                  {claim.handoffCode && (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                      <KeyRound className="w-4 h-4 text-emerald-400" />
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
                          Handoff Code
                        </p>
                        <p className="text-sm font-mono font-bold text-white">{claim.handoffCode}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Progress Stepper */}
                {claim.status !== 'rejected' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {RECOVERY_STAGES.map((stage, idx) => {
                      const done = currentStageIdx >= idx;
                      return (
                        <div
                          key={stage.key}
                          className={`rounded-xl p-3 border text-xs flex items-center gap-2 ${
                            done
                              ? 'bg-blue-600/15 border-blue-500/40 text-sky-200'
                              : 'bg-slate-950/50 border-slate-800 text-slate-500'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${done ? 'text-sky-400' : 'text-slate-600'}`}
                          />
                          <span className="font-semibold">{stage.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Submitted Verification Q&A */}
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-sky-400" /> Verification Answers Submitted
                  </p>
                  <div className="grid md:grid-cols-3 gap-3">
                    {claim.questions?.map((q, idx) => (
                      <div key={q.id || idx} className="rounded-lg bg-slate-900/90 border border-slate-800 p-3 space-y-1">
                        <p className="text-[11px] text-slate-400 line-clamp-2">{q.question}</p>
                        <p className="text-xs text-white font-medium">&ldquo;{q.userAnswer}&rdquo;</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Handoff Location & Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <MapPin className="w-4 h-4 text-sky-400" />
                    <span>Pickup Spot: {claim.handoffLocation || foundItem?.location}</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {claim.status === 'under_review' && (
                      <>
                        <button
                          onClick={() => onAdvanceClaim(claim.id, 'approved')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve Claim
                        </button>
                        <button
                          onClick={() => onAdvanceClaim(claim.id, 'rejected')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                    {claim.status === 'approved' && (
                      <button
                        onClick={() => onAdvanceClaim(claim.id, 'handoff_scheduled')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" /> Schedule Pickup Handoff
                      </button>
                    )}
                    {claim.status === 'handoff_scheduled' && (
                      <button
                        onClick={() => onAdvanceClaim(claim.id, 'recovered')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Confirm Physical Recovery
                      </button>
                    )}
                  </div>
                </div>

                {/* Timeline Audit */}
                <div className="pt-3 border-t border-slate-800/80 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recovery Audit Trail
                  </p>
                  <div className="space-y-1.5">
                    {claim.timeline?.map((ev, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                        <span className="text-sky-400 font-semibold">[{ev.agent}]</span>
                        <span className="font-medium text-white">{ev.step}:</span>
                        <span className="text-slate-400">{ev.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
