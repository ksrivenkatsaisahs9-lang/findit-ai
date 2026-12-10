import { runMatchingAgent } from './matchingAgent.js';
import { generateVerificationQuestions } from './verificationAgent.js';
import { createMatchNotification } from './notificationAgent.js';

/**
 * Orchestrates genuine workflow steps when a new Lost or Found report is created.
 * Produces real execution trace events without fabricating background actions.
 */
export async function executeReportingWorkflow(newItem, state) {
  const trace = [];
  const useAiApi = state.aiMode !== 'offline';
  const allItems = [newItem, ...state.items];

  const newMatches = await runMatchingAgent(newItem, allItems, state.matches, {
    useAiApi,
  });

  trace.push({
    agent: 'Matching Service',
    status: 'completed',
    detail:
      newMatches.length > 0
        ? `Identified ${newMatches.length} possible match(es) (top match score: ${newMatches[0].score}%, ${newMatches[0].engine === 'ai-assisted' ? 'AI-assisted' : 'Rule-based'}).`
        : 'Scanned active unresolved campus reports — no matches above 52% threshold yet.',
  });

  const newNotifications = [];
  const existingDedupKeys = new Set(state.notifications.map((n) => n.dedupKey).filter(Boolean));

  if (newMatches.length > 0) {
    const topMatch = newMatches[0];
    const foundItem = allItems.find((i) => i.id === topMatch.foundItemId);
    const verificationPrep = await generateVerificationQuestions(foundItem);

    trace.push({
      agent: 'Verification Service',
      status: 'completed',
      detail: `Prepared ${verificationPrep.questions.length} non-leading ownership verification questions.`,
    });

    for (const match of newMatches) {
      const lItem = allItems.find((i) => i.id === match.lostItemId);
      const fItem = allItems.find((i) => i.id === match.foundItemId);
      if (lItem && fItem) {
        const notif = createMatchNotification(match, lItem, fItem);
        if (!existingDedupKeys.has(notif.dedupKey)) {
          existingDedupKeys.add(notif.dedupKey);
          newNotifications.push(notif);
        }
      }
    }

    trace.push({
      agent: 'Notification Service',
      status: 'completed',
      detail: `Dispatched ${newNotifications.length} deduplicated match notification(s).`,
    });
  } else {
    trace.push({
      agent: 'Verification Service',
      status: 'standby',
      detail: 'Standing by until a matching found report is identified.',
    });
  }

  return {
    newMatches,
    newNotifications,
    trace,
  };
}
