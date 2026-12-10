import { useEffect, useState } from 'react';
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
import {
  generateVerificationQuestions,
  evaluateVerificationAnswers,
} from '../agents/verificationAgent';

export default function MatchDetailModal({
  match,
  lostItem,
  foundItem,
  existingClaim,
  aiMode,
  onClose,
  onSubmitClaim,
  onGoToRecovery,
}) {
  const [step, setStep] = useState('overview'); // 'overview' | 'verify'
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [questionEngine, setQuestionEngine] = useState('rule-based');
  const [claimantName, setClaimantName] = useState(lostItem?.reporterName || '');

  useEffect(() => {
    setStep('overview');
    setQuestions([]);
  }, [match?.id]);

  if (!match || !lostItem || !foundItem) return null;

  const startVerification = async () => {
    setStep('verify');
    setLoadingQuestions(true);
    try {
      const res = await generateVerificationQuestions(lostItem, foundItem, aiMode !== 'offline');
      setQuestions(res.questions);
      setQuestionEngine(res.engine);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleAnswerChange = (id, value) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, userAnswer: value } : q)));
  };

  const handleClaimSubmit = (e) => {
    e.preventDefault();
    const evalRes = evaluateVerificationAnswers(questions);
    onSubmitClaim({
      match,
      lostItem,
      foundItem,
      claimantName: claimantName.trim() || lostItem.reporterName,
      questions,
      verificationScore: evalRes.score,
    });
  };

  const breakdownRows = [
    { label: 'Description & Semantics', value: match.breakdown?.text ?? 0 },
    { label: 'Category Match', value: match.breakdown?.category ?? 0 },
    { label: 'Location Proximity', value: match.breakdown?.location ?? 0 },
    { label: 'Timestamp Alignment', value: match.breakdown?.date ?? 0 },
    { label: 'Visual Color Signature', value: match.breakdown?.image ?? 0 },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="glass-card rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-blue-500/30 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#0A1124]/95 backdrop-blur-md px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {match.score}% Match Confidence
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 rounded-full">
              <Cpu className="w-3.5 h-3.5" />
              {match.engine === 'ai-powered' ? 'AI-Powered' : 'Rule-Based Fallback'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {step === 'overview' ? (
            <>
              {/* Side-by-side Comparison */}
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { label: 'Lost Report', item: lostItem, accent: 'border-rose-500/30 text-rose-400' },
                  { label: 'Found Report', item: foundItem, accent: 'border-sky-500/30 text-sky-400' },
                ].map(({ label, item, accent }) => (
                  <div key={item.id} className={`rounded-xl bg-slate-950/75 border p-4 space-y-3 ${accent.split(' ')[0]}`}>
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${accent.split(' ')[1]}`}>
                      {label}
                    </span>
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-36 object-cover rounded-lg border border-slate-800"
                    />
                    <h4 className="font-display font-semibold text-white text-sm">{item.title}</h4>
                    <p className="text-xs text-slate-400 leading-relaxed">{item.description}</p>
                    <div className="space-y-1 text-[11px] text-slate-400 pt-1">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-sky-400" /> {item.location}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-400" /> {new Date(item.date).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* 5-Signal Breakdown */}
              <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-4 space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" /> Multi-Signal Confidence Breakdown
                </h4>
                <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {breakdownRows.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400">{row.label}</span>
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

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {existingClaim ? (
                  <>
                    <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-4 h-4" />
                      Claim already submitted (Status: {existingClaim.status.replace('_', ' ')})
                    </div>
                    <button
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
                    <p className="text-xs text-slate-400">
                      Think this is your item? Answer Verification Agent questions to submit a claim.
                    </p>
                    <button
                      onClick={startVerification}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" /> Verify Ownership &amp; Claim
                    </button>
                  </>
                )}
              </div>
            </>
          ) : (
            /* Verification Step */
            <form onSubmit={handleClaimSubmit} className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-sky-400" /> Verification Agent Questionnaire
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Generated via{' '}
                    <span className="text-sky-300 font-semibold">
                      {questionEngine === 'ai-powered' ? 'AI-Powered Engine' : 'Rule-Based Verification Engine'}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('overview')}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  ← Back to Match
                </button>
              </div>

              {loadingQuestions ? (
                <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-300 text-sm">
                  <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
                  <span>Verification Agent is analyzing hidden item details...</span>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Claimant Full Name *</label>
                    <input
                      type="text"
                      value={claimantName}
                      onChange={(e) => setClaimantName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                    />
                  </div>

                  <div className="space-y-4">
                    {questions.map((q, idx) => (
                      <div key={q.id} className="rounded-xl bg-slate-950/75 border border-slate-800 p-4 space-y-2">
                        <p className="text-xs font-semibold text-sky-300">
                          Question {idx + 1} of {questions.length}
                        </p>
                        <p className="text-sm text-white font-medium">{q.question}</p>
                        <input
                          type="text"
                          value={q.userAnswer}
                          onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                          placeholder="Enter your answer..."
                          required
                          className="w-full px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 focus:border-sky-500 focus:outline-none text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep('overview')}
                      className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white text-xs font-semibold shadow-lg shadow-blue-600/25 cursor-pointer"
                    >
                      <Send className="w-4 h-4" /> Submit Claim for Review
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
