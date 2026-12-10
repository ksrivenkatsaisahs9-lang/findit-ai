import { useMemo, useState } from 'react';
import { Bell, Menu, PlusCircle, AlertTriangle } from 'lucide-react';
import {
  loadPreferences,
  savePreferences,
  loadDemoState,
  saveDemoState,
  resetDemoState,
} from './utils/storage.js';
import { executeReportingWorkflow } from './agents/workflowOrchestrator.js';
import { createClaimRecord, transitionClaimStatus } from './agents/recoveryAgent.js';
import { createClaimNotification } from './agents/notificationAgent.js';
import { CLAIM_STATUSES, REPORT_STATUSES } from './shared/constants.js';

import LandingPage from './components/LandingPage.jsx';
import AuthGate from './components/AuthGate.jsx';
import Sidebar from './components/Sidebar.jsx';
import DashboardOverview from './components/DashboardOverview.jsx';
import ItemFeed from './components/ItemFeed.jsx';
import ReportForm from './components/ReportForm.jsx';
import MatchesView from './components/MatchesView.jsx';
import NotificationsPanel from './components/NotificationsPanel.jsx';
import RecoveryTracker from './components/RecoveryTracker.jsx';
import MatchDetailModal from './components/MatchDetailModal.jsx';
import WorkflowResultModal from './components/WorkflowResultModal.jsx';

const TAB_TITLES = {
  dashboard: 'Dashboard Overview',
  feed: 'Lost & Found Feed',
  'report-lost': 'Report Lost Item',
  'report-found': 'Report Found Item',
  matches: 'Active Matches',
  notifications: 'Notification Inbox',
  recovery: 'Recovery Tracker',
};

export default function App() {
  const [prefs, setPrefs] = useState(() => loadPreferences().data);
  const [storageWarning, setStorageWarning] = useState(() => loadDemoState().error);
  const [state, setState] = useState(() => loadDemoState().data);

  const [view, setView] = useState('landing'); // 'landing' | 'auth' | 'app'
  const [currentUser, setCurrentUser] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [workflowResult, setWorkflowResult] = useState(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const updateDemoState = (updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (isDemoMode) {
        const res = saveDemoState(next);
        if (!res.ok) setStorageWarning(res.error);
      }
      return next;
    });
  };

  const activeMatches = useMemo(() => {
    return state.matches.filter((m) => {
      const lost = state.items.find((i) => i.id === m.lostItemId);
      const found = state.items.find((i) => i.id === m.foundItemId);
      return (
        lost &&
        found &&
        lost.status !== REPORT_STATUSES.RECOVERED &&
        found.status !== REPORT_STATUSES.RECOVERED &&
        lost.status !== REPORT_STATUSES.CLOSED &&
        found.status !== REPORT_STATUSES.CLOSED
      );
    });
  }, [state.matches, state.items]);

  const unreadCount = state.notifications.filter(
    (n) => !n.read && (!n.userId || n.userId === currentUser?.id)
  ).length;
  const recoveredCount = state.claims.filter((c) => c.status === CLAIM_STATUSES.RECOVERED).length;

  const handleEnterApp = (tab = 'dashboard') => {
    setActiveTab(tab);
    if (!currentUser) {
      setView('auth');
    } else {
      setView('app');
    }
  };

  const handleAuthenticated = (user) => {
    setCurrentUser(user);
    setIsDemoMode(false);
    setView('app');
    setLiveAnnouncement(`Signed in as ${user.fullName}`);
  };

  const handleDemoLogin = (demoUser) => {
    setCurrentUser(demoUser);
    setIsDemoMode(true);
    setView('app');
    setLiveAnnouncement(`Entered Isolated Demo Mode as ${demoUser.fullName}`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsDemoMode(false);
    setSelectedMatch(null);
    setWorkflowResult(null);
    setView('auth');
  };

  const handleToggleAiMode = () => {
    setPrefs((prev) => {
      const next = { ...prev, aiMode: prev.aiMode === 'auto' ? 'offline' : 'auto' };
      const res = savePreferences(next);
      if (!res.ok) setStorageWarning(res.error);
      return next;
    });
  };

  const handleResetDemo = () => {
    const { data, error } = resetDemoState();
    setState(data);
    if (error) setStorageWarning(error);
    setSelectedMatch(null);
    setWorkflowResult(null);
    setLiveAnnouncement('Demo state reset to fictional baseline.');
  };

  const handleReportSubmit = async (newItem) => {
    const wf = await executeReportingWorkflow(newItem, { ...state, aiMode: prefs.aiMode });

    updateDemoState((prev) => {
      const matchedIds = new Set();
      for (const m of wf.newMatches) {
        matchedIds.add(m.lostItemId);
        matchedIds.add(m.foundItemId);
      }
      const updatedNewItem = matchedIds.has(newItem.id)
        ? { ...newItem, status: REPORT_STATUSES.MATCHED }
        : newItem;

      const updatedExisting = prev.items.map((it) =>
        matchedIds.has(it.id) && it.status === REPORT_STATUSES.OPEN
          ? { ...it, status: REPORT_STATUSES.MATCHED }
          : it
      );

      return {
        ...prev,
        items: [updatedNewItem, ...updatedExisting],
        matches: [...wf.newMatches, ...prev.matches],
        notifications: [...wf.newNotifications, ...prev.notifications],
      };
    });

    setWorkflowResult({
      item: newItem,
      trace: wf.trace,
      newMatches: wf.newMatches,
    });
    setActiveTab('feed');
    setLiveAnnouncement(`Report "${newItem.title}" submitted.`);
  };

  const handleClaimSubmit = ({ match, lostItem, foundItem, questions, status, summary }) => {
    const newClaim = createClaimRecord({
      match,
      lostItem,
      foundItem,
      claimantId: currentUser?.id,
      claimantName: currentUser?.fullName,
      questions,
      status,
      summary,
    });

    const notif = createClaimNotification({
      agent: 'Verification Service',
      title: `Claim Submitted: ${lostItem.title}`,
      message: `${currentUser?.fullName} submitted ownership evidence for staff review.`,
      matchId: match.id,
      severity: 'high',
    });

    setState((prev) => ({
      ...prev,
      claims: [newClaim, ...prev.claims],
      notifications: [notif, ...prev.notifications],
    }));

    setSelectedMatch(null);
    setActiveTab('recovery');
    setLiveAnnouncement('Ownership evidence submitted for staff review.');
  };

  const handleConfirmCustody = async (foundItemId) => {
    if (currentUser?.role !== 'staff') throw new Error('FORBIDDEN_STAFF_ONLY');
    setState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.foundItemId === foundItemId ? { ...c, custodyConfirmed: true } : c
      ),
    }));
    setLiveAnnouncement('Staff custody confirmed.');
  };

  const handleReviewClaim = async (claimId, decision) => {
    const target = state.claims.find((c) => c.id === claimId);
    if (!target) return;
    const nextStatus = decision === 'approve' ? CLAIM_STATUSES.APPROVED : CLAIM_STATUSES.REJECTED;
    const updated = transitionClaimStatus(target, nextStatus, {
      actorRole: currentUser?.role,
      actorId: currentUser?.id,
    });
    setState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) => (c.id === claimId ? updated : c)),
    }));
    setLiveAnnouncement(`Claim ${decision}d.`);
  };

  const handleIssueToken = async (claimId) => {
    const target = state.claims.find((c) => c.id === claimId);
    if (!target) throw new Error('CLAIM_NOT_FOUND');
    if (!target.custodyConfirmed) throw new Error('CUSTODY_NOT_CONFIRMED');

    const bytes = new Uint8Array(4);
    window.crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const handoverCode = `FND-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;

    const updated = transitionClaimStatus(target, CLAIM_STATUSES.HANDOFF_SCHEDULED, {
      actorRole: currentUser?.role,
      actorId: currentUser?.id,
      note: 'One-time cryptographic collection token issued.',
    });

    setState((prev) => ({
      ...prev,
      claims: prev.claims.map((c) =>
        c.id === claimId ? { ...updated, _demoToken: handoverCode } : c
      ),
    }));
    return { handoverCode };
  };

  const handleCompleteHandover = async (claimId, enteredCode) => {
    if (currentUser?.role !== 'staff') throw new Error('FORBIDDEN_STAFF_ONLY');
    const target = state.claims.find((c) => c.id === claimId);
    if (!target) throw new Error('CLAIM_NOT_FOUND');
    if (!target.custodyConfirmed) throw new Error('CUSTODY_NOT_CONFIRMED');
    if (!target._demoToken || target._demoToken !== String(enteredCode || '').trim().toUpperCase()) {
      throw new Error('TOKEN_MISMATCH: Enter the exact one-time collection token.');
    }

    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === target.lostItemId || it.id === target.foundItemId
          ? { ...it, status: REPORT_STATUSES.RECOVERED }
          : it
      ),
      claims: prev.claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: CLAIM_STATUSES.RECOVERED,
              _demoToken: null,
              timeline: [
                ...c.timeline,
                {
                  step: 'Handover Completed',
                  agent: 'Recovery Service',
                  time: now,
                  note: 'One-time token verified and consumed; linked reports closed.',
                },
              ],
            }
          : c.foundItemId === target.foundItemId && c.status !== CLAIM_STATUSES.REJECTED
          ? { ...c, status: CLAIM_STATUSES.REJECTED }
          : c
      ),
    }));
    setLiveAnnouncement('Handover completed and linked reports closed.');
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
          activeMatches: activeMatches.length,
          recoveredCount,
        }}
      />
    );
  }

  if (view === 'auth' || !currentUser) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        onDemoLogin={handleDemoLogin}
        onBack={() => setView('landing')}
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
    ? state.claims.find((c) => c.matchId === selectedMatch.id && c.claimantId === currentUser.id)
    : null;

  return (
    <div className="min-h-screen bg-[#060B19] text-slate-100 flex">
      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        unreadCount={unreadCount}
        activeMatchCount={activeMatches.length}
        aiMode={prefs.aiMode}
        onToggleAiMode={handleToggleAiMode}
        onResetDemo={handleResetDemo}
        onGoLanding={() => setView('landing')}
        onLogout={handleLogout}
        currentUser={currentUser}
        isDemoMode={isDemoMode}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {isDemoMode && (
          <div
            role="region"
            aria-label="Demo mode notice"
            className="bg-amber-500/15 border-b border-amber-500/30 px-4 sm:px-8 py-2 text-xs text-amber-200 flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              <strong>Isolated Demo Mode:</strong> Fictional local data only. Production deployments require Supabase Auth &amp; Postgres.
            </span>
          </div>
        )}

        {storageWarning && (
          <div
            role="alert"
            className="bg-rose-500/15 border-b border-rose-500/30 px-4 sm:px-8 py-2 text-xs text-rose-200 flex items-center justify-between"
          >
            <span>{storageWarning}</span>
            <button
              type="button"
              onClick={() => setStorageWarning(null)}
              className="underline font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <header className="sticky top-0 z-30 bg-[#060B19]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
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
              type="button"
              onClick={() => setActiveTab('report-lost')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-rose-200 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" /> Report Lost
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report-found')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" /> Report Found
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 cursor-pointer"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-blue-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardOverview
              items={state.items}
              matches={state.matches}
              claims={state.claims}
              onNavigate={setActiveTab}
              onSelectMatch={setSelectedMatch}
            />
          )}

          {activeTab === 'feed' && (
            <ItemFeed
              items={state.items}
              matches={activeMatches}
              onSelectMatch={setSelectedMatch}
              onReportNew={setActiveTab}
            />
          )}

          {activeTab === 'report-lost' && (
            <ReportForm
              mode="lost"
              currentUser={currentUser}
              onSubmitReport={handleReportSubmit}
              onCancel={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'report-found' && (
            <ReportForm
              mode="found"
              currentUser={currentUser}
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
              currentUser={currentUser}
              onConfirmCustody={handleConfirmCustody}
              onReviewClaim={handleReviewClaim}
              onIssueToken={handleIssueToken}
              onCompleteHandover={handleCompleteHandover}
            />
          )}
        </main>
      </div>

      <MatchDetailModal
        key={selectedMatch?.id || 'none'}
        match={selectedMatch}
        lostItem={selectedLostItem}
        foundItem={selectedFoundItem}
        existingClaim={selectedExistingClaim}
        onClose={() => setSelectedMatch(null)}
        onSubmitClaim={handleClaimSubmit}
        onGoToRecovery={() => setActiveTab('recovery')}
      />

      <WorkflowResultModal
        result={workflowResult}
        onClose={() => setWorkflowResult(null)}
        onInspectMatch={(m) => {
          setWorkflowResult(null);
          setSelectedMatch(m);
        }}
      />
    </div>
  );
}
