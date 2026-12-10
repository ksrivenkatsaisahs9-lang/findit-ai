/**
 * Recovery Agent:
 * Tracks ownership verification, claim approval, handoff scheduling, and final recovery.
 */

export const RECOVERY_STAGES = [
  { key: 'under_review', label: 'Under Review' },
  { key: 'approved', label: 'Claim Approved' },
  { key: 'handoff_scheduled', label: 'Handoff Scheduled' },
  { key: 'recovered', label: 'Recovered' },
];

export function createClaimRecord({
  match,
  lostItem,
  foundItem,
  claimantName,
  questions,
  verificationScore,
}) {
  const now = new Date().toISOString();
  return {
    id: `claim-${Date.now().toString(36)}`,
    matchId: match.id,
    lostItemId: lostItem.id,
    foundItemId: foundItem.id,
    claimantName: claimantName || lostItem.reporterName || 'Verified Owner',
    status: 'under_review',
    verificationScore,
    questions,
    handoffCode: null,
    handoffLocation: foundItem.location,
    timeline: [
      {
        step: 'Match Detected',
        agent: 'Matching Agent',
        time: match.createdAt || now,
        note: `${match.score}% confidence match (${match.engine}).`,
      },
      {
        step: 'Ownership Answers Submitted',
        agent: 'Verification Agent',
        time: now,
        note: `Automated verification score: ${verificationScore}%. Awaiting approval.`,
      },
    ],
    createdAt: now,
  };
}

export function advanceClaimStatus(claim, nextStatus, note = '') {
  const now = new Date().toISOString();
  let handoffCode = claim.handoffCode;

  if (nextStatus === 'approved' && !handoffCode) {
    handoffCode = `FND-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const stepLabels = {
    approved: 'Claim Approved',
    handoff_scheduled: 'Handoff Scheduled',
    recovered: 'Item Recovered',
    rejected: 'Claim Rejected',
  };

  const defaultNotes = {
    approved: `Ownership verified. Handoff code ${handoffCode} generated.`,
    handoff_scheduled: `Pickup scheduled at ${claim.handoffLocation}.`,
    recovered: 'Physical handoff confirmed with security code.',
    rejected: 'Claim did not pass finder verification review.',
  };

  return {
    ...claim,
    status: nextStatus,
    handoffCode,
    timeline: [
      ...claim.timeline,
      {
        step: stepLabels[nextStatus] || nextStatus,
        agent: 'Recovery Agent',
        time: now,
        note: note || defaultNotes[nextStatus] || '',
      },
    ],
  };
}
