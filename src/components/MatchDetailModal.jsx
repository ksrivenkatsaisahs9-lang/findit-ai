import { useState } from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  MapPin,
  Calendar,
  Cpu,
  CheckCircle2,
  Loader2,
  Send,
} from 'lucide-react';
import AccessibleDialog from './AccessibleDialog.jsx';
import {
  generateVerificationQuestions,
  prepareEvidenceSubmission,
} from '../agents/verificationAgent.js';

export default function MatchDetailModal({
  match,
  lostItem,
  foundItem,
  existingClaim,
  onClose,
  onSubmitClaim,
  onGoToRecovery,
}) {
  const [step, setStep] = useState('overview');
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questions, setQuestions] = useState([]);

  if (!match || !lostItem || !foundItem) return null;

  const startVerification = async () => {
    setStep('verify');
    setLoadingQuestions(true);
    try {
      const res = await generateVerificationQuestions(foundItem);
      setQuestions(res.questions);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleAnswerChange = (id, value) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, userAnswer: value } : q)));
  };

  const handleClaimSubmit = (e) => {
    e.preventDefault();
    const prep = prepareEvidenceSubmission(questions);
    onSubmitClaim({
      match,
      lostItem,
      foundItem,
      questions,
      status: prep.status,
      summary: prep.summary,
    });
  };

  const breakdownRows = [
    { label: 'Description Keywords', value: match.breakdown?.text ?? 0 },
    { label: 'Category Match', value: match.breakdown?.category ?? 0 },
    { label: 'Location Proximity', value: match.breakdown?.location ?? 0 },
    { label: 'Timestamp Alignment', value: match.breakdown?.date ?? 0 },
    { label: 'Colour Similarity', value: match.breakdown?.image ?? 0 },
  ];

  return (
    <AccessibleDialog open={Boolean(match)} onClose={onClose} titleId="match-dialog-title">
      <div className="sticky top-0 z-10 bg-[#0A1124]/95 backdrop-blur-md px-6 py-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 id="match-dialog-title" className="font-display font-bold text-white text-base">
            Match Inspection ({match.score}% Score)
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-sky-200 bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 rounded-full">
            <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
            {match.engine === 'ai-assisted' ? 'AI-assisted matching' : 'Rule-based matching'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          aria-label="Close match inspection dialog"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {step === 'overview' ? (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { label: 'Lost Report', item: lostItem, accent: 'border-rose-500/30 text-rose-300' },
                { label: 'Found Report', item: foundItem, accent: 'border-sky-500/30 text-sky-300' },
              ].map(({ label, item, accent }) => (
                <div key={item.id} className={`rounded-xl bg-slate-950/75 border p-4 space-y-3 ${accent.split(' ')[0]}`}>
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${accent.split(' ')[1]}`}>
                    {label}
                  </span>
                  <img
                    src={item.imageUrl}
                    alt={`${label}: ${item.title}`}
                    className="w-full h-36 object-cover rounded-lg border border-slate-800"
                  />
                  <h3 className="font-display font-semibold text-white text-sm">{item.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>
                  <div className="space-y-1 text-[11px] text-slate-300 pt-1">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" /> {item.location}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />{' '}
                      {new Date(item.date || item.occurredAt).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-400" aria-hidden="true" /> Multi-Signal Score Breakdown
              </h3>
              <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {breakdownRows.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">{row.label}</span>
                      <span className="text-sky-300 font-semibold">{row.value}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                        style={{ width: `${row.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {existingClaim ? (
                <>
                  <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Claim submitted (Status: {existingClaim.status.replace('_', ' ')})
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToRecovery();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Recovery Tracker →
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-slate-300">
                    Submit private ownership evidence for authorized staff review.
                  </p>
                  <button
                    type="button"
                    onClick={startVerification}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Submit Ownership Evidence
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <form onSubmit={handleClaimSubmit} className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-sky-400" aria-hidden="true" /> Private Ownership Verification
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  Your answers are reviewed only by authorized campus staff. Expected clues are never exposed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('overview')}
                className="text-xs text-sky-300 hover:text-white cursor-pointer"
              >
                ← Back to Match
              </button>
            </div>

            {loadingQuestions ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300 text-sm">
                <Loader2 className="w-6 h-6 text-sky-400 animate-spin" aria-hidden="true" />
                <span>Preparing non-leading verification questions...</span>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="rounded-xl bg-slate-950/75 border border-slate-800 p-4 space-y-2">
                      <label htmlFor={`verify-answer-${q.id}`} className="block space-y-1">
                        <span className="text-xs font-semibold text-sky-300 block">
                          Question {idx + 1} of {questions.length}
                        </span>
                        <span className="text-sm text-white font-medium block">{q.question}</span>
                      </label>
                      <input
                        id={`verify-answer-${q.id}`}
                        type="text"
                        value={q.userAnswer}
                        onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                        placeholder="Provide specific private details..."
                        required
                        className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('overview')}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" /> Submit Claim for Staff Review
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </AccessibleDialog>
  );
}
