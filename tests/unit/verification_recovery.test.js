import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateVerificationQuestions,
  prepareEvidenceSubmission,
} from '../../src/agents/verificationAgent.js';
import {
  createClaimRecord,
  transitionClaimStatus,
} from '../../src/agents/recoveryAgent.js';
import { loadDemoState, saveDemoState } from '../../src/utils/storage.js';
import { CLAIM_STATUSES, ROLES } from '../../src/shared/constants.js';

describe('Verification, Recovery & Storage Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('generates non-leading verification questions with zero expectedHint leakage', async () => {
    const foundItem = {
      id: 'f1',
      category: 'Electronics',
      title: 'MacBook Pro 14',
    };
    const res = await generateVerificationQuestions(foundItem);
    expect(res.questions.length).toBeGreaterThanOrEqual(3);
    for (const q of res.questions) {
      expect(q).not.toHaveProperty('expectedHint');
      expect(q.question).not.toContain('AI Builder');
    }
  });

  it('does not auto-approve or pass long bogus answers; flags missing answers as insufficient_evidence', () => {
    const emptyPrep = prepareEvidenceSubmission([
      { id: 'q1', userAnswer: '' },
      { id: 'q2', userAnswer: 'ok' },
    ]);
    expect(emptyPrep.status).toBe(CLAIM_STATUSES.INSUFFICIENT_EVIDENCE);

    const longBogusPrep = prepareEvidenceSubmission([
      { id: 'q1', userAnswer: 'This is a very long bogus answer that says nothing true' },
      { id: 'q2', userAnswer: 'Another long non-empty string for testing length bias' },
    ]);
    // Must go to UNDER_REVIEW for staff, never auto-approved!
    expect(longBogusPrep.status).toBe(CLAIM_STATUSES.UNDER_REVIEW);
  });

  it('enforces staff-only transitions, blocks self-approval, and blocks direct recovery without token', () => {
    const claim = createClaimRecord({
      match: { id: 'm1', score: 90, engine: 'rule-based' },
      lostItem: { id: 'l1' },
      foundItem: { id: 'f1', location: 'Library' },
      claimantId: 'user-1',
      claimantName: 'User One',
      questions: [],
      status: CLAIM_STATUSES.UNDER_REVIEW,
    });

    expect(() =>
      transitionClaimStatus(claim, CLAIM_STATUSES.APPROVED, {
        actorRole: ROLES.STUDENT,
        actorId: 'user-2',
      })
    ).toThrow('FORBIDDEN_STAFF_ONLY');

    expect(() =>
      transitionClaimStatus(claim, CLAIM_STATUSES.APPROVED, {
        actorRole: ROLES.STAFF,
        actorId: 'user-1',
      })
    ).toThrow('FORBIDDEN_SELF_APPROVAL');

    const approved = transitionClaimStatus(claim, CLAIM_STATUSES.APPROVED, {
      actorRole: ROLES.STAFF,
      actorId: 'staff-1',
    });
    expect(approved.status).toBe(CLAIM_STATUSES.APPROVED);

    expect(() =>
      transitionClaimStatus(approved, CLAIM_STATUSES.RECOVERED, {
        actorRole: ROLES.STAFF,
        actorId: 'staff-1',
      })
    ).toThrow('HANDOVER_REQUIRES_TOKEN_VERIFICATION');
  });

  it('handles corrupt localStorage safely and surfaces an observable error', () => {
    localStorage.setItem('findit_demo_state_v1', '{not-valid-json');
    const res = loadDemoState();
    expect(res.ok).toBe(false);
    expect(res.corrupted).toBe(true);
    expect(res.error).toBeTruthy();
    expect(Array.isArray(res.data.items)).toBe(true);

    const saveRes = saveDemoState(res.data);
    expect(saveRes.ok).toBe(true);
  });
});
