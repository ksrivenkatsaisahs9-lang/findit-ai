import { runMatchingAgent } from './matchingAgent';
import { generateVerificationQuestions } from './verificationAgent';
import { createMatchNotification } from './notificationAgent';

/**
 * Agentic Workflow Orchestrator:
 * Automatically runs whenever a new Lost or Found item is reported:
 * 1. Matching Agent -> finds potential matches
 * 2. Verification Agent -> prepares ownership verification questions for top matches
 * 3. Notification Agent -> dispatches in-app match alerts
 * 4. Recovery Agent -> logs readiness for claim & recovery tracking
 */
export async function executeReportingWorkflow(newItem, state) {
  const trace = [];
  const useAiApi = state.aiMode !== 'offline';
  const allItems = [newItem, ...state.items];

  // Step 1: Matching Agent
  const newMatches = await runMatchingAgent(newItem, allItems, state.matches, {
    threshold: 52,
    useAiApi,
  });

  trace.push({
    agent: 'Matching Agent',
    status: 'completed',
    detail:
      newMatches.length > 0
        ? `Identified ${newMatches.length} potential match(es) (top score: ${newMatches[0].score}%, engine: ${newMatches[0].engine}).`
        : 'Scanned active inventory — no matches above 52% threshold yet. Item indexed for future alerts.',
  });

  const newNotifications = [];
  const newLogs = [
    {
      id: `log-${Date.now().toString(36)}-m`,
      agent: 'Matching Agent',
      action: `Evaluated "${newItem.title}" (${newItem.type}) -> ${newMatches.length} match(es) found.`,
      timestamp: new Date().toISOString(),
    },
  ];

  // Step 2 & 3: Verification + Notification Agents for each match
  if (newMatches.length > 0) {
    const topMatch = newMatches[0];
    const lostItem = allItems.find((i) => i.id === topMatch.lostItemId);
    const foundItem = allItems.find((i) => i.id === topMatch.foundItemId);

    const verificationPrep = await generateVerificationQuestions(lostItem, foundItem, useAiApi);
    trace.push({
      agent: 'Verification Agent',
      status: 'completed',
      detail: `Prepared ${verificationPrep.questions.length} ownership verification questions (${verificationPrep.engine}).`,
    });

    for (const match of newMatches) {
      const lItem = allItems.find((i) => i.id === match.lostItemId);
      const fItem = allItems.find((i) => i.id === match.foundItemId);
      if (lItem && fItem) {
        newNotifications.push(createMatchNotification(match, lItem, fItem));
      }
    }

    trace.push({
      agent: 'Notification Agent',
      status: 'completed',
      detail: `Dispatched ${newNotifications.length} in-app match alert(s) to user inbox.`,
    });

    trace.push({
      agent: 'Recovery Agent',
      status: 'completed',
      detail: 'Initialized match in recovery pipeline — awaiting claimant verification.',
    });

    newLogs.push({
      id: `log-${Date.now().toString(36)}-n`,
      agent: 'Notification Agent',
      action: `Sent ${newNotifications.length} alert(s) for "${newItem.title}"`,
      timestamp: new Date().toISOString(),
    });
  } else {
    trace.push({
      agent: 'Verification Agent',
      status: 'standby',
      detail: 'Standing by — will generate questions once a matching pair is detected.',
    });
    trace.push({
      agent: 'Notification Agent',
      status: 'standby',
      detail: 'No match alerts triggered yet.',
    });
    trace.push({
      agent: 'Recovery Agent',
      status: 'standby',
      detail: 'Item registered as Open in active recovery index.',
    });
  }

  return {
    newMatches,
    newNotifications,
    newLogs,
    trace,
  };
}
