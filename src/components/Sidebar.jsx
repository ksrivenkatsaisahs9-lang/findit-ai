import {
  LayoutDashboard,
  Search,
  AlertCircle,
  CheckCircle,
  Sparkles,
  Bell,
  PackageCheck,
  RotateCcw,
  Home,
  Cpu,
  WifiOff,
  X,
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  setActiveTab,
  unreadCount,
  matchCount,
  aiMode,
  onToggleAiMode,
  onResetDemo,
  onGoLanding,
  mobileOpen,
  setMobileOpen,
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'feed', label: 'Lost & Found Feed', icon: Search },
    { id: 'report-lost', label: 'Report Lost Item', icon: AlertCircle },
    { id: 'report-found', label: 'Report Found Item', icon: CheckCircle },
    { id: 'matches', label: 'AI Matches', icon: Sparkles, badge: matchCount },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount, highlight: unreadCount > 0 },
    { id: 'recovery', label: 'Recovery Tracker', icon: PackageCheck },
  ];

  const handleSelect = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
  };

  const content = (
    <div className="flex flex-col h-full bg-[#080F22] border-r border-slate-800/80 w-68 p-4">
      <div className="flex items-center justify-between px-2 pb-5 border-b border-slate-800/80">
        <button
          onClick={onGoLanding}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
          title="Back to Landing Page"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-sky-400 flex items-center justify-center shadow-md shadow-blue-500/25">
            <Search className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="font-display font-bold text-white text-sm leading-tight group-hover:text-sky-300 transition">
              FindIt AI
            </p>
            <p className="text-[10px] text-sky-400 font-medium uppercase tracking-wider">Detective Hub</p>
          </div>
        </button>

        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                isActive
                  ? 'bg-blue-600/20 text-sky-300 border border-blue-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                {item.label}
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                    item.highlight
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-800 text-sky-300 border border-slate-700'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Engine Mode & Demo Controls */}
      <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
        <button
          onClick={onToggleAiMode}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-sky-500/40 transition text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            {aiMode === 'auto' ? (
              <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
            ) : (
              <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <div>
              <p className="text-xs font-semibold text-slate-200">
                {aiMode === 'auto' ? 'AI + Fallback' : 'Offline Rule-Based'}
              </p>
              <p className="text-[10px] text-slate-400">
                {aiMode === 'auto' ? 'Uses /api/ai-match if configured' : '100% local heuristic scoring'}
              </p>
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onGoLanding}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" /> Home
          </button>
          <button
            onClick={onResetDemo}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/65 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
