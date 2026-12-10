/**
 * Shared Domain Constants, Enums & State Machine Transitions
 * Used consistently across frontend, API, and tests.
 */

export const ROLES = Object.freeze({
  STUDENT: 'student',
  STAFF: 'staff',
});

export const REPORT_TYPES = Object.freeze({
  LOST: 'lost',
  FOUND: 'found',
});

export const REPORT_STATUSES = Object.freeze({
  OPEN: 'open',
  MATCHED: 'matched',
  RECOVERED: 'recovered',
  CLOSED: 'closed',
});

export const CLAIM_STATUSES = Object.freeze({
  UNDER_REVIEW: 'under_review',
  INSUFFICIENT_EVIDENCE: 'insufficient_evidence',
  APPROVED: 'approved',
  HANDOFF_SCHEDULED: 'handoff_scheduled',
  RECOVERED: 'recovered',
  REJECTED: 'rejected',
});

export const VALID_CLAIM_TRANSITIONS = Object.freeze({
  [CLAIM_STATUSES.UNDER_REVIEW]: [
    CLAIM_STATUSES.APPROVED,
    CLAIM_STATUSES.INSUFFICIENT_EVIDENCE,
    CLAIM_STATUSES.REJECTED,
  ],
  [CLAIM_STATUSES.INSUFFICIENT_EVIDENCE]: [
    CLAIM_STATUSES.UNDER_REVIEW,
    CLAIM_STATUSES.APPROVED,
    CLAIM_STATUSES.REJECTED,
  ],
  [CLAIM_STATUSES.APPROVED]: [
    CLAIM_STATUSES.HANDOFF_SCHEDULED,
    CLAIM_STATUSES.RECOVERED,
    CLAIM_STATUSES.REJECTED,
  ],
  [CLAIM_STATUSES.HANDOFF_SCHEDULED]: [
    CLAIM_STATUSES.RECOVERED,
    CLAIM_STATUSES.REJECTED,
  ],
  [CLAIM_STATUSES.RECOVERED]: [],
  [CLAIM_STATUSES.REJECTED]: [],
});

export function isValidClaimTransition(fromStatus, toStatus) {
  const allowed = VALID_CLAIM_TRANSITIONS[fromStatus] || [];
  return allowed.includes(toStatus);
}

export const CAMPUSES = Object.freeze([
  { id: 'campus-north', name: 'North University Campus', domain: 'university.edu' },
  { id: 'campus-metro', name: 'Downtown Innovation Campus', domain: 'metro.edu' },
]);

export const CATEGORIES = Object.freeze([
  'Electronics',
  'Wallets & IDs',
  'Keys',
  'Bags & Backpacks',
  'Accessories & Jewelry',
  'Documents',
  'Other',
]);

export const LOCATIONS = Object.freeze([
  'Main Campus Library - 2nd Floor',
  'Student Union Food Court',
  'Engineering Building Atrium',
  'Central Metro Station - Platform B',
  'Innovation Hub Co-working Lounge',
  'North Parking Garage - Level 3',
  'Campus Rec Center Locker Hall',
  'Auditorium Lobby',
]);

export const CONFIG = Object.freeze({
  MATCH_THRESHOLD: 52,
  AI_CANDIDATE_FLOOR: 42,
  AI_REQUEST_TIMEOUT_MS: 5000,
  AI_MAX_CONCURRENCY: 3,
  AI_MAX_RETRIES: 1,
  MAX_CLAIM_ATTEMPTS: 3,
  MAX_HANDOVER_ATTEMPTS: 5,
  HANDOVER_TOKEN_TTL_MINUTES: 60 * 24, // 24 hours
  SESSION_TTL_SECONDS: 60 * 60 * 8, // 8 hours
  MODEL_VERSION: 'rule-v2',
  PAGE_SIZE: 12,
  MAX_IMAGE_BYTES: 2 * 1024 * 1024, // 2MB compressed
});
