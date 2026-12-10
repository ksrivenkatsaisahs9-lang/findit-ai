import {
  Search,
  Sparkles,
  ShieldCheck,
  BellRing,
  PackageCheck,
  ArrowRight,
  Cpu,
  MapPin,
  Clock,
  CheckCircle2,
  Radar,
} from 'lucide-react';

export default function LandingPage({ onEnterApp, stats }) {
  const agents = [
    {
      name: 'Matching Service',
      icon: Radar,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/25',
      desc: 'Computes a weighted match score across description keywords, category, campus location, timestamps, and colour similarity, with optional AI-assisted semantic comparison.',
    },
    {
      name: 'Verification Service',
      icon: ShieldCheck,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 border-blue-500/25',
      desc: 'Generates non-leading ownership questions from isolated private clues without exposing expected answers to the browser.',
    },
    {
      name: 'Notification Service',
      icon: BellRing,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 border-indigo-500/25',
      desc: 'Dispatches deduplicated in-app alerts to the report owner when a possible match exceeds the score threshold.',
    },
    {
      name: 'Recovery & Handover',
      icon: PackageCheck,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/25',
      desc: 'Enforces staff custody confirmation, cryptographic one-time collection tokens, and atomic closure of matched reports.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#060B19] text-slate-100 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[820px] h-[420px] rounded-full bg-blue-600/20 blur-[140px]" />

      <header className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-sky-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Search className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display font-bold text-lg tracking-tight text-white">FindIt AI</span>
            <p className="text-[11px] text-sky-400 font-medium tracking-wide uppercase">
              The Lost &amp; Found Detective
            </p>
          </div>
        </div>

        <nav aria-label="Primary landing actions" className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onEnterApp('report-lost')}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition cursor-pointer"
          >
            Report Lost
          </button>
          <button
            type="button"
            onClick={() => onEnterApp('report-found')}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition cursor-pointer"
          >
            Report Found
          </button>
          <button
            type="button"
            onClick={() => onEnterApp('dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-600/30 transition cursor-pointer"
          >
            Sign In / Open App
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </nav>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-400/25 text-sky-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              Role-Based Campus Recovery Workflow
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
              Lost something?{' '}
              <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                Let AI find it.
              </span>
            </h1>

            <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              FindIt AI connects lost and found reports across descriptions, locations, timestamps, and
              colour similarity — then protects ownership with private evidence checks and staff-verified
              one-time collection tokens.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onEnterApp('dashboard')}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white font-semibold shadow-xl shadow-blue-600/30 transition cursor-pointer"
              >
                Open Detective Hub
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onEnterApp('report-lost')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-slate-100 font-semibold transition cursor-pointer"
              >
                I Lost Something
              </button>
              <button
                type="button"
                onClick={() => onEnterApp('report-found')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-sky-500/30 text-sky-300 font-semibold transition cursor-pointer"
              >
                I Found Something
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
              <div className="glass-card rounded-xl p-3.5">
                <p className="text-2xl font-display font-bold text-white">{stats.totalItems}</p>
                <p className="text-xs text-slate-400">Demo Reports</p>
              </div>
              <div className="glass-card rounded-xl p-3.5">
                <p className="text-2xl font-display font-bold text-sky-400">{stats.activeMatches}</p>
                <p className="text-xs text-slate-400">Active Matches</p>
              </div>
              <div className="glass-card rounded-xl p-3.5">
                <p className="text-2xl font-display font-bold text-emerald-400">{stats.recoveredCount}</p>
                <p className="text-xs text-slate-400">Items Recovered</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="glass-card rounded-2xl p-5 sm:p-6 animate-pulse-glow space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 bg-sky-500/10 border border-sky-500/25 px-2.5 py-1 rounded-full">
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" /> Rule-Based Matching Preview
                </span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 rounded-full">
                  94% Match Score
                </span>
              </div>

              <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-rose-400 font-semibold">Sample Lost Report</p>
                    <h2 className="font-semibold text-white text-base">MacBook Pro 14&quot; Space Black</h2>
                  </div>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">Electronics</span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" /> Main Campus Library - 2nd Floor
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" /> +95m delta
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-300">Multi-Signal Score Breakdown</p>
                {[
                  { label: 'Keyword & Category Overlap', val: 92 },
                  { label: 'Location Zone', val: 100 },
                  { label: 'Colour Similarity', val: 95 },
                  { label: 'Timestamp Alignment', val: 96 },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>{row.label}</span>
                      <span className="text-sky-300 font-semibold">{row.val}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                        style={{ width: `${row.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Private Verification Required
                </span>
                <button
                  type="button"
                  onClick={() => onEnterApp('matches')}
                  className="text-sky-400 hover:text-sky-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  Sign In to Inspect <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">Workflow Architecture</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Four specialized modules, one verified recovery
              </h2>
            </div>
            <span className="text-xs text-slate-400 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-lg">
              Server-side AI-assisted matching + Deterministic rule-based fallback
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {agents.map((agent) => {
              const Icon = agent.icon;
              return (
                <div key={agent.name} className="glass-card glass-card-hover rounded-2xl p-5 space-y-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${agent.bg}`}>
                    <Icon className={`w-5 h-5 ${agent.color}`} aria-hidden="true" />
                  </div>
                  <h3 className="font-display font-semibold text-white text-base">{agent.name}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{agent.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
