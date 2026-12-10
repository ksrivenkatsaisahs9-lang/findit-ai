import { Bell, CheckCheck, Sparkles, ArrowRight } from 'lucide-react';

export default function NotificationsPanel({
  notifications,
  matches,
  onMarkRead,
  onMarkAllRead,
  onSelectMatch,
}) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6 animate-slide-up max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Bell className="w-5 h-5 text-sky-400" /> Notification Agent Inbox
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time alerts generated whenever matches, verifications, or recovery milestones occur.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 cursor-pointer self-start"
          >
            <CheckCheck className="w-4 h-4" /> Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-slate-400 text-sm">
          No notifications yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => {
            const linkedMatch = matches.find((m) => m.id === notif.matchId);
            return (
              <div
                key={notif.id}
                onClick={() => onMarkRead(notif.id)}
                className={`glass-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition cursor-pointer ${
                  !notif.read ? 'border-sky-500/45 bg-blue-950/20' : 'opacity-85'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {!notif.read && <span className="w-2 h-2 rounded-full bg-sky-400" />}
                    <span className="text-[11px] font-semibold text-sky-400 uppercase tracking-wider">
                      {notif.agent}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {new Date(notif.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white text-sm">{notif.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{notif.message}</p>
                </div>

                {linkedMatch && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkRead(notif.id);
                      onSelectMatch(linkedMatch);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/35 text-sky-300 text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Inspect Match <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
