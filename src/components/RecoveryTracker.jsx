import { useState } from 'react';
import {
  PackageCheck,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  KeyRound,
  MapPin,
  Lock,
} from 'lucide-react';
import { RECOVERY_STAGES } from '../agents/recoveryAgent.js';
import { CLAIM_STATUSES, ROLES } from '../shared/constants.js';

export default function RecoveryTracker({
  claims,
  items,
  currentUser,
  onConfirmCustody,
  onReviewClaim,
  onIssueToken,
  onCompleteHandover,
}) {
  const [codeInputs, setCodeInputs] = useState({});
  const [issuedCodes, setIssuedCodes] = useState({});
  const [actionError, setActionError] = useState('');
  const isStaff = currentUser?.role === ROLES.STAFF;

  // Students only see their own claims; staff see campus claims
  const visibleClaims = isStaff
    ? claims
    : claims.filter((c) => c.claimantId === currentUser?.id);

  const handleIssue = async (claimId) => {
    setActionError('');
    try {
      const res = await onIssueToken(claimId);
      if (res?.handoverCode) {
        setIssuedCodes((prev) => ({ ...prev, [claimId]: res.handoverCode }));
      }
    } catch (err) {
      setActionError(err.message || 'Could not issue collection token.');
    }
  };

  const handleVerifyAndComplete = async (e, claimId) => {
    e.preventDefault();
    setActionError('');
    try {
      await onCompleteHandover(claimId, codeInputs[claimId] || '');
      setCodeInputs((prev) => ({ ...prev, [claimId]: '' }));
    } catch (err) {
      setActionError(err.message || 'Collection token verification failed.');
    }
  };

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
          <PackageCheck className="w-5 h-5 text-emerald-400" aria-hidden="true" /> Claim Review &amp; Recovery Tracker
        </h2>
        <p className="text-xs text-slate-300 mt-1">
          {isStaff
            ? 'Staff console: confirm physical custody, review ownership evidence, issue one-time collection tokens, and verify handover.'
            : 'Track your submitted ownership claims. Only authorized campus staff can approve claims and complete handovers.'}
        </p>
      </div>

      {actionError && (
        <div role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-medium">
          {actionError}
        </div>
      )}

      {visibleClaims.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-300 text-sm">
          No claims to display for your account yet. Inspect an active match to submit ownership evidence.
        </div>
      ) : (
        <div className="space-y-5">
          {visibleClaims.map((claim) => {
            const lostItem = items.find((i) => i.id === claim.lostItemId);
            const foundItem = items.find((i) => i.id === claim.foundItemId);
            const currentStageIdx = RECOVERY_STAGES.findIndex((s) => s.key === claim.status);
            const isOwnClaim = claim.claimantId === currentUser?.id;

            return (
              <article key={claim.id} className="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display font-bold text-white text-base">
                        {lostItem?.title || 'Claimed Item'}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          claim.status === CLAIM_STATUSES.RECOVERED
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : claim.status === CLAIM_STATUSES.REJECTED || claim.status === CLAIM_STATUSES.INSUFFICIENT_EVIDENCE
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : 'bg-sky-500/15 text-sky-200 border border-sky-500/30'
                        }`}
                      >
                        {claim.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      Claimant: <span className="text-white font-medium">{claim.claimantName}</span> •{' '}
                      Custody: <span className="font-semibold text-sky-300">{claim.custodyConfirmed ? 'Confirmed by Staff' : 'Pending Staff Custody'}</span>
                    </p>
                  </div>

                  {issuedCodes[claim.id] && claim.status === CLAIM_STATUSES.HANDOFF_SCHEDULED && (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                      <KeyRound className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
                          One-Time Token (Shown Once)
                        </p>
                        <p className="text-sm font-mono font-bold text-white">{issuedCodes[claim.id]}</p>
                      </div>
                    </div>
                  )}
                </div>

                {claim.status !== CLAIM_STATUSES.REJECTED && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {RECOVERY_STAGES.map((stage, idx) => {
                      const done = currentStageIdx >= idx;
                      return (
                        <div
                          key={stage.key}
                          className={`rounded-xl p-3 border text-xs flex items-center gap-2 ${
                            done
                              ? 'bg-blue-600/15 border-blue-500/40 text-sky-200'
                              : 'bg-slate-950/50 border-slate-800 text-slate-400'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${done ? 'text-sky-400' : 'text-slate-600'}`}
                            aria-hidden="true"
                          />
                          <span className="font-semibold">{stage.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {claim.questions?.length > 0 && (
                  <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2.5">
                    <p className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-sky-400" aria-hidden="true" /> Submitted Ownership Evidence
                    </p>
                    <p className="text-xs text-slate-300">{claim.evidenceSummary}</p>
                    <div className="grid md:grid-cols-3 gap-3">
                      {claim.questions.map((q, idx) => (
                        <div key={q.id || idx} className="rounded-lg bg-slate-900/90 border border-slate-800 p-3 space-y-1">
                          <p className="text-[11px] text-slate-400">{q.question}</p>
                          <p className="text-xs text-white font-medium">&ldquo;{q.userAnswer}&rdquo;</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <div className="flex items-center gap-2 text-xs text-slate-300">
                    <MapPin className="w-4 h-4 text-sky-400" aria-hidden="true" />
                    <span>Pickup Desk: {claim.handoffLocation || foundItem?.location}</span>
                  </div>

                  {!isStaff ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Staff authorization required for approval &amp; handover
                    </span>
                  ) : isOwnClaim ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Staff cannot approve their own claim
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {!claim.custodyConfirmed && claim.status !== CLAIM_STATUSES.RECOVERED && (
                        <button
                          type="button"
                          onClick={() => onConfirmCustody(claim.foundItemId)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white cursor-pointer"
                        >
                          Confirm Staff Custody
                        </button>
                      )}

                      {(claim.status === CLAIM_STATUSES.UNDER_REVIEW ||
                        claim.status === CLAIM_STATUSES.INSUFFICIENT_EVIDENCE) && (
                        <>
                          <button
                            type="button"
                            onClick={() => onReviewClaim(claim.id, 'approve')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Approve Claim
                          </button>
                          <button
                            type="button"
                            onClick={() => onReviewClaim(claim.id, 'reject')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-200 text-xs font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" /> Reject
                          </button>
                        </>
                      )}

                      {claim.status === CLAIM_STATUSES.APPROVED && (
                        <button
                          type="button"
                          disabled={!claim.custodyConfirmed}
                          onClick={() => handleIssue(claim.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" aria-hidden="true" /> Issue Collection Token
                        </button>
                      )}

                      {claim.status === CLAIM_STATUSES.HANDOFF_SCHEDULED && (
                        <form onSubmit={(e) => handleVerifyAndComplete(e, claim.id)} className="flex items-center gap-2">
                          <label htmlFor={`handover-code-${claim.id}`} className="sr-only">
                            Enter one-time collection token
                          </label>
                          <input
                            id={`handover-code-${claim.id}`}
                            type="text"
                            required
                            value={codeInputs[claim.id] || ''}
                            onChange={(e) =>
                              setCodeInputs((prev) => ({ ...prev, [claim.id]: e.target.value }))
                            }
                            placeholder="FND-XXXX-XXXX"
                            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono text-white w-36"
                          />
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                          >
                            <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" /> Verify &amp; Complete Handover
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/80 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Recovery Audit Trail
                  </p>
                  <div className="space-y-1.5">
                    {claim.timeline?.map((ev, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                        <span className="text-sky-300 font-semibold">[{ev.agent}]</span>
                        <span className="font-medium text-white">{ev.step}:</span>
                        <span className="text-slate-300">{ev.note}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
