/**
 * Notification Agent:
 * Creates structured in-app notifications for matches, verification readiness,
 * claim approvals, and completed item recoveries.
 */

export function createMatchNotification(match, lostItem, foundItem) {
  return {
    id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    agent: 'Notification Agent',
    title: `${match.score}% Match Found: ${lostItem.title}`,
    message: `"${foundItem.title}" reported at ${foundItem.location} matches "${lostItem.title}". (${match.engine === 'ai-powered' ? 'AI-Powered' : 'Rule-Based'})`,
    matchId: match.id,
    read: false,
    severity: match.score >= 80 ? 'high' : 'medium',
    createdAt: new Date().toISOString(),
  };
}

export function createClaimNotification({ title, message, matchId, severity = 'medium', agent = 'Recovery Agent' }) {
  return {
    id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    agent,
    title,
    message,
    matchId,
    read: false,
    severity,
    createdAt: new Date().toISOString(),
  };
}
