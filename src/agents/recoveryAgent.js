import { CLAIM_STATUSES, isValidClaimTransition } from '../shared/constants.js';

export const RECOVERY_STAGES = [
  { key: CLAIM_STATUSES.UNDER_REVIEW, label: 'Under Review' },
  { key: CLAIM_STATUSES.APPROVED, label: 'Staff Approved' },
  { key: CLAIM_STATUSES.HANDOFF_SCHEDULED, label: 'Token Issued' },
  { key: CLAIM_STATUSES.RECOVERED, label: 'Recovered' },
];

export function createClaimRecord({
  match,
  lostItem,
  foundItem,
  claimantId,
  claimantName,
  questions,
  status,
  summary,
}) {
  const now = new Date().toISOString();
  return {
    id: `claim-${Date.now().toString(36)}`,
    campusId: match.campusId || 'campus-north',
    matchId: match.id,
    lostItemId: lostItem.id,
    foundItemId: foundItem.id,
    claimantId,
    claimantName: claimantName || 'Campus User',
    status: status || CLAIM_STATUSES.UNDER_REVIEW,
    evidenceSummary: summary || 'Awaiting staff verification.',
    questions: (questions || []).map((q) => ({
      id: q.id,
      question: q.question,
      userAnswer: String(q.userAnswer || '').trim(),
    })),
    custodyConfirmed: false,
    handoffLocation: foundItem.location,
    timeline: [
      {
        step: 'Match Detected',
        agent: 'Matching Service',
        time: match.createdAt || now,
        note: `${match.score}% match score (${match.engine}).`,
      },
      {
        step: 'Evidence Submitted',
        agent: 'Verification Service',
        time: now,
        note: summary || 'Submitted for staff review.',
      },
    ],
    createdAt: now,
  };
}

export function transitionClaimStatus(claim, nextStatus, { actorRole, actorId, note = '' } = {}) {
  if (actorRole !== 'staff') {
    throw new Error('FORBIDDEN_STAFF_ONLY');
  }
  if (claim.claimantId && actorId && claim.claimantId === actorId) {
    throw new Error('FORBIDDEN_SELF_APPROVAL');
  }
  if (!isValidClaimTransition(claim.status, nextStatus)) {
    throw new Error(`INVALID_STATE_TRANSITION:${claim.status}->${nextStatus}`);
  }
  if (nextStatus === CLAIM_STATUSES.RECOVERED) {
    throw new Error('HANDOVER_REQUIRES_TOKEN_VERIFICATION');
  }

  const now = new Date().toISOString();
  const labels = {
    [CLAIM_STATUSES.APPROVED]: 'Claim Approved by Staff',
    [CLAIM_STATUSES.INSUFFICIENT_EVIDENCE]: 'Marked Insufficient Evidence',
    [CLAIM_STATUSES.HANDOFF_SCHEDULED]: 'Collection Token Issued',
    [CLAIM_STATUSES.REJECTED]: 'Claim Rejected',
  };

  return {
    ...claim,
    status: nextStatus,
    timeline: [
      ...claim.timeline,
      {
        step: labels[nextStatus] || nextStatus,
        agent: 'Recovery Service',
        time: now,
        note: note || `Status updated to ${nextStatus}.`,
      },
    ],
  };
}
