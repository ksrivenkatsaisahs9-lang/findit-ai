import { useEffect, useState } from 'react';
import { Bell, Menu, PlusCircle } from 'lucide-react';
import { loadState, saveState, resetState } from './utils/storage';
import { executeReportingWorkflow } from './agents/workflowOrchestrator';
import { createClaimRecord, advanceClaimStatus } from './agents/recoveryAgent';
import { createClaimNotification } from './agents/notificationAgent';

import LandingPage from './components/LandingPage';
import Sidebar from './components/Sidebar';
import DashboardOverview from './components/DashboardOverview';
import ItemFeed from './components/ItemFeed';
import ReportForm from './components/ReportForm';
import MatchesView from './components/MatchesView';
import NotificationsPanel from './components/NotificationsPanel';
import RecoveryTracker from './components/RecoveryTracker';
import MatchDetailModal from './components/MatchDetailModal';
import WorkflowResultModal from './components/WorkflowResultModal';

const TAB_TITLES = {
  dashboard: 'Dashboard Overview',
  feed: 'Lost & Found Feed',
  'report-lost': 'Report Lost Item',
  'report-found': 'Report Found Item',
  matches: 'AI-Detected Matches',
  notifications: 'Notification Inbox',
  recovery: 'Recovery Tracker',
};

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [view, setView] = useState('landing'); // 'landing' | 'app'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [workflowResult, setWorkflowResult] = useState(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const unreadCount = state.notifications.filter((n) => !n.read).length;
  const recoveredCount = state.claims.filter((c) => c.status === 'recovered').length;

  const handleEnterApp = (tab = 'dashboard') => {
    setActiveTab(tab);
    setView('app');
  };

  const handleToggleAiMode = () => {
    setState((prev) => ({
      ...prev,
      aiMode: prev.aiMode === 'auto' ? 'offline' : 'auto',
    }));
  };

  const handleResetDemo = () => {
    const fresh = resetState();
    setState(fresh);
    setSelectedMatch(null);
    setWorkflowResult(null);
  };

  const handleReportSubmit = async (newItem) => {
    const wf = await executeReportingWorkflow(newItem, state);

    setState((prev) => {
      const matchedIds = new Set();
      for (const m of wf.newMatches) {
        matchedIds.add(m.lostItemId);
        matchedIds.add(m.foundItemId);
      }
      const updatedNewItem = matchedIds.has(newItem.id)
        ? { ...newItem, status: 'matched' }
        : newItem;

      const updatedExisting = prev.items.map((it) =>
        matchedIds.has(it.id) && it.status === 'open' ? { ...it, status: 'matched' } : it
      );

      return {
        ...prev,
        items: [updatedNewItem, ...updatedExisting],
        matches: [...wf.newMatches, ...prev.matches],
        notifications: [...wf.newNotifications, ...prev.notifications],
        agentLogs: [...wf.newLogs, ...prev.agentLogs],
      };
    });

    setWorkflowResult({
      item: newItem,
      trace: wf.trace,
      newMatches: wf.newMatches,
    });
    setActiveTab('feed');
  };

  const handleClaimSubmit = ({
    match,
    lostItem,
    foundItem,
    claimantName,
    questions,
    verificationScore,
  }) => {
    const newClaim = createClaimRecord({
      match,
      lostItem,
      foundItem,
      claimantName,
      questions,
      verificationScore,
    });

    const notif = createClaimNotification({
      agent: 'Verification Agent',
      title: `Claim Submitted: ${lostItem.title}`,
      message: `${claimantName} completed ownership verification (${verificationScore}% score). Ready for approval in Recovery Tracker.`,
      matchId: match.id,
      severity: 'high',
    });

    setState((prev) => ({
      ...prev,
      claims: [newClaim, ...prev.claims],
      notifications: [notif, ...prev.notifications],
      agentLogs: [
        {
          id: `log-${Date.now().toString(36)}`,
          agent: 'Verification Agent',
          action: `Evaluated claim for "${lostItem.title}" at ${verificationScore}% verification score.`,
          timestamp: new Date().toISOString(),
        },
        ...prev.agentLogs,
      ],
    }));

    setSelectedMatch(null);
    setActiveTab('recovery');
  };

  const handleAdvanceClaim = (claimId, nextStatus) => {
    setState((prev) => {
      const target = prev.claims.find((c) => c.id === claimId);
      if (!target) return prev;

      const updatedClaim = advanceClaimStatus(target, nextStatus);
      const lostItem = prev.items.find((i) => i.id === target.lostItemId);

      const notif = createClaimNotification({
        agent: 'Recovery Agent',
        title: `Claim ${nextStatus.replace('_', ' ')}: ${lostItem?.title || 'Item'}`,
        message:
          nextStatus === 'approved'
            ? `Approved! Handoff code ${updatedClaim.handoffCode} issued.`
            : nextStatus === 'recovered'
            ? 'Item physically recovered and closed.'
            : `Claim status updated to ${nextStatus.replace('_', ' ')}.`,
        matchId: target.matchId,
        severity: nextStatus === 'recovered' ? 'success' : 'medium',
      });

      const updatedItems =
        nextStatus === 'recovered'
          ? prev.items.map((it) =>
              it.id === target.lostItemId || it.id === target.foundItemId
                ? { ...it, status: 'recovered' }
                : it
            )
          : prev.items;

      return {
        ...prev,
        items: updatedItems,
        claims: prev.claims.map((c) => (c.id === claimId ? updatedClaim : c)),
        notifications: [notif, ...prev.notifications],
        agentLogs: [
          {
            id: `log-${Date.now().toString(36)}`,
            agent: 'Recovery Agent',
            action: `Updated claim ${claimId} -> ${nextStatus}`,
            timestamp: new Date().toISOString(),
          },
          ...prev.agentLogs,
        ],
      };
    });
  };

  const handleMarkRead = (id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const handleMarkAllRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  if (view === 'landing') {
    return (
      <LandingPage
        onEnterApp={handleEnterApp}
        stats={{
          totalItems: state.items.length,
          totalMatches: state.matches.length,
          recoveredCount,
        }}
      />
    );
  }

  const selectedLostItem = selectedMatch
    ? state.items.find((i) => i.id === selectedMatch.lostItemId)
    : null;
  const selectedFoundItem = selectedMatch
    ? state.items.find((i) => i.id === selectedMatch.foundItemId)
    : null;
  const selectedExistingClaim = selectedMatch
    ? state.claims.find((c) => c.matchId === selectedMatch.id)
    : null;

  return (
    <div className="min-h-screen bg-[#060B19] text-slate-100 flex">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unreadCount={unreadCount}
        matchCount={state.matches.length}
        aiMode={state.aiMode}
        onToggleAiMode={handleToggleAiMode}
        onResetDemo={handleResetDemo}
        onGoLanding={() => setView('landing')}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 bg-[#060B19]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-bold text-lg text-white">
                {TAB_TITLES[activeTab] || 'FindIt AI'}
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Lost something? Let AI find it.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('report-lost')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-rose-300 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Report Lost
            </button>
            <button
              onClick={() => setActiveTab('report-found')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Report Found
            </button>
            <button
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              items={state.items}
              matches={state.matches}
              claims={state.claims}
              agentLogs={state.agentLogs}
              onNavigate={setActiveTab}
              onSelectMatch={setSelectedMatch}
            />
          )}

          {activeTab === 'feed' && (
            <ItemFeed
              items={state.items}
              matches={state.matches}
              onSelectMatch={setSelectedMatch}
              onReportNew={setActiveTab}
            />
          )}

          {activeTab === 'report-lost' && (
            <ReportForm
              mode="lost"
              onSubmitReport={handleReportSubmit}
              onCancel={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'report-found' && (
            <ReportForm
              mode="found"
              onSubmitReport={handleReportSubmit}
              onCancel={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'matches' && (
            <MatchesView
              matches={state.matches}
              items={state.items}
              claims={state.claims}
              onSelectMatch={setSelectedMatch}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsPanel
              notifications={state.notifications}
              matches={state.matches}
              onMarkRead={handleMarkRead}
              onMarkAllRead={handleMarkAllRead}
              onSelectMatch={setSelectedMatch}
            />
          )}

          {activeTab === 'recovery' && (
            <RecoveryTracker
              claims={state.claims}
              items={state.items}
              onAdvanceClaim={handleAdvanceClaim}
            />
          )}
        </main>
      </div>

      {/* Match Detail & Verification Modal */}
      {selectedMatch && (
        <MatchDetailModal
          match={selectedMatch}
          lostItem={selectedLostItem}
          foundItem={selectedFoundItem}
          existingClaim={selectedExistingClaim}
          aiMode={state.aiMode}
          onClose={() => setSelectedMatch(null)}
          onSubmitClaim={handleClaimSubmit}
          onGoToRecovery={() => setActiveTab('recovery')}
        />
      )}

      {/* Agentic Workflow Execution Modal */}
      {workflowResult && (
        <WorkflowResultModal
          result={workflowResult}
          onClose={() => setWorkflowResult(null)}
          onInspectMatch={(m) => {
            setWorkflowResult(null);
            setSelectedMatch(m);
          }}
        />
      )}
    </div>
  );
}
