export function createMatchNotification(match, lostItem, foundItem) {
  const modeLabel = match.engine === 'ai-assisted' ? 'AI-assisted matching' : 'Rule-based matching';
  return {
    id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    dedupKey: `match:${match.id}:${lostItem.ownerId || 'demo'}`,
    userId: lostItem.ownerId || null,
    agent: 'Notification Service',
    title: `Possible Match (${match.score}% score): ${lostItem.title}`,
    message: `"${foundItem.title}" reported at ${foundItem.location} may match "${lostItem.title}" (${modeLabel}).`,
    matchId: match.id,
    read: false,
    severity: match.score >= 80 ? 'high' : 'medium',
    createdAt: new Date().toISOString(),
  };
}

export function createClaimNotification({
  title,
  message,
  matchId,
  userId = null,
  dedupKey = null,
  severity = 'medium',
  agent = 'Recovery Service',
}) {
  return {
    id: `notif-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    dedupKey,
    userId,
    agent,
    title,
    message,
    matchId,
    read: false,
    severity,
    createdAt: new Date().toISOString(),
  };
}
