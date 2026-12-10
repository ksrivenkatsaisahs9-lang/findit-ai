import { describe, it, expect, beforeEach } from 'vitest';
import authHandler from '../../api/auth.js';
import reportsHandler from '../../api/reports.js';
import matchesHandler from '../../api/matches.js';
import claimsHandler from '../../api/claims.js';
import handoverHandler from '../../api/handover.js';
import notificationsHandler from '../../api/notifications.js';
import { resetServerStore } from '../../api/_lib/store.js';
import { signSessionToken } from '../../api/_lib/crypto.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(key, val) {
      this.headers[key.toLowerCase()] = val;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

async function callHandler(handler, { method = 'GET', body = null, query = {}, token = null, headers = {} } = {}) {
  const req = {
    method,
    body,
    query,
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  };
  const res = createMockRes();
  await handler(req, res);
  return res;
}

async function loginAs(email, password) {
  const res = await callHandler(authHandler, {
    method: 'POST',
    body: { action: 'login', email, password },
  });
  expect(res.statusCode).toBe(200);
  return res.body.token;
}

describe('Security, RBAC, Private Verification & Atomic Handover Integration Tests', () => {
  beforeEach(() => {
    resetServerStore();
  });

  it('denies unauthenticated access to reports, matches, claims, notifications, and handover', async () => {
    expect((await callHandler(reportsHandler)).statusCode).toBe(401);
    expect((await callHandler(matchesHandler)).statusCode).toBe(401);
    expect((await callHandler(claimsHandler)).statusCode).toBe(401);
    expect((await callHandler(notificationsHandler)).statusCode).toBe(401);
    expect((await callHandler(handoverHandler, { method: 'POST', body: { action: 'complete' } })).statusCode).toBe(401);
  });

  it('rejects expired session tokens', async () => {
    const expired = signSessionToken({ sub: 'user-student-a', role: 'student', campusId: 'campus-north' }, -60);
    const res = await callHandler(reportsHandler, { token: expired });
    expect(res.statusCode).toBe(401);
    expect(res.body.error).toBe('SESSION_EXPIRED');
  });

  it('enforces campus isolation and prevents self-signup role escalation', async () => {
    const signup = await callHandler(authHandler, {
      method: 'POST',
      body: {
        action: 'signup',
        email: 'attacker@university.edu',
        password: 'Password123!',
        fullName: 'Attacker',
        role: 'staff', // Attempted privilege escalation
        campusId: 'campus-north',
      },
    });
    expect(signup.statusCode).toBe(201);
    expect(signup.body.user.role).toBe('student'); // Must ignore client role

    // Metro student cannot see campus-north reports or matches
    const metroToken = await loginAs('metro.user@metro.edu', 'MetroPass123!');
    const metroReports = await callHandler(reportsHandler, { token: metroToken });
    expect(metroReports.statusCode).toBe(200);
    expect(metroReports.body.items).toHaveLength(0);
  });

  it('strips private_evidence from public reports and never leaks expected answers in verification questions', async () => {
    const studentA = await loginAs('aarav.m@university.edu', 'StudentPass123!');

    const reportsRes = await callHandler(reportsHandler, { token: studentA });
    expect(reportsRes.statusCode).toBe(200);
    const found201 = reportsRes.body.items.find((r) => r.id === 'rep-found-201');
    expect(found201).toBeDefined();
    expect(found201).not.toHaveProperty('verificationSecret');
    expect(found201).not.toHaveProperty('privateEvidence');
    expect(JSON.stringify(reportsRes.body)).not.toContain('AI Builder sticker');

    const qRes = await callHandler(claimsHandler, {
      method: 'POST',
      token: studentA,
      body: { action: 'questions', matchId: 'match-101-201' },
    });
    expect(qRes.statusCode).toBe(200);
    expect(qRes.body.questions.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(qRes.body)).not.toContain('AI Builder sticker');
    expect(JSON.stringify(qRes.body)).not.toContain('USB-C dongle');
  });

  it('runs full two-user + staff workflow: report -> match -> notification -> claim -> custody -> atomic handover', async () => {
    const studentA = await loginAs('aarav.m@university.edu', 'StudentPass123!');
    const studentB = await loginAs('maya.lin@university.edu', 'StudentPass123!');
    const staff = await loginAs('security@university.edu', 'StaffPass123!');

    // Student A reports lost Sony headphones
    const lostRes = await callHandler(reportsHandler, {
      method: 'POST',
      token: studentA,
      body: {
        type: 'lost',
        title: 'Sony WH-1000XM5 Headphones',
        category: 'Electronics',
        description: 'Matte black Sony wireless headphones in charcoal hard case',
        location: 'Student Union Food Court',
        occurredAt: '2026-12-10T10:00:00.000Z',
      },
    });
    expect(lostRes.statusCode).toBe(201);

    // Student B reports found Sony headphones with private clues
    const foundRes = await callHandler(reportsHandler, {
      method: 'POST',
      token: studentB,
      body: {
        type: 'found',
        title: 'Black Sony Wireless Headphones in Charcoal Case',
        category: 'Electronics',
        description: 'Found Sony wireless headphones in charcoal hard case at food court',
        location: 'Student Union Food Court',
        occurredAt: '2026-12-10T10:30:00.000Z',
        privateClues: {
          distinctiveMark: 'Braided aux cable inside mesh pocket',
          extraAccessory: 'Airplane adapter',
        },
      },
    });
    expect(foundRes.statusCode).toBe(201);
    expect(foundRes.body.matches.length).toBe(1);
    const matchId = foundRes.body.matches[0].id;

    // Student A received deduplicated match notification
    const notifRes = await callHandler(notificationsHandler, { token: studentA });
    expect(notifRes.statusCode).toBe(200);
    expect(notifRes.body.notifications.some((n) => n.matchId === matchId)).toBe(true);

    // Student A submits claim with idempotency key
    const claimRes = await callHandler(claimsHandler, {
      method: 'POST',
      token: studentA,
      headers: { 'idempotency-key': 'claim-idem-1' },
      body: {
        action: 'submit',
        matchId,
        answers: [
          { id: 'q-mark', prompt: 'Mark', answer: 'Braided aux cable inside mesh pocket' },
          { id: 'q-accessory', prompt: 'Accessory', answer: 'Airplane adapter' },
        ],
      },
    });
    expect(claimRes.statusCode).toBe(201);
    const claimId = claimRes.body.claim.id;

    // Repeated idempotent submit returns same claim without incrementing attempts
    const claimDup = await callHandler(claimsHandler, {
      method: 'POST',
      token: studentA,
      headers: { 'idempotency-key': 'claim-idem-1' },
      body: { action: 'submit', matchId, answers: [{ id: 'q', answer: 'x' }] },
    });
    expect(claimDup.body.claim.id).toBe(claimId);

    // Student CANNOT approve their own or anyone's claim
    const studentApprove = await callHandler(claimsHandler, {
      method: 'POST',
      token: studentB,
      body: { action: 'review', claimId, decision: 'approve' },
    });
    expect(studentApprove.statusCode).toBe(403);

    // Staff approves claim
    const approveRes = await callHandler(claimsHandler, {
      method: 'POST',
      token: staff,
      body: { action: 'review', claimId, decision: 'approve' },
    });
    expect(approveRes.statusCode).toBe(200);
    expect(approveRes.body.claim.status).toBe('approved');

    // Issuing token WITHOUT custody confirmation must fail
    const noCustodyToken = await callHandler(handoverHandler, {
      method: 'POST',
      token: staff,
      body: { action: 'issue', claimId },
    });
    expect(noCustodyToken.statusCode).toBe(409);
    expect(noCustodyToken.body.error).toBe('CUSTODY_NOT_CONFIRMED');

    // Staff confirms custody, then issues cryptographic token
    const custodyRes = await callHandler(claimsHandler, {
      method: 'POST',
      token: staff,
      body: { action: 'custody', foundReportId: foundRes.body.report.id, storageLocation: 'Desk A' },
    });
    expect(custodyRes.statusCode).toBe(200);

    const tokenRes = await callHandler(handoverHandler, {
      method: 'POST',
      token: staff,
      body: { action: 'issue', claimId },
    });
    expect(tokenRes.statusCode).toBe(200);
    expect(tokenRes.body.handoverCode).toMatch(/^FND-[A-F0-9]{4}-[A-F0-9]{4}$/);

    // Wrong code fails
    const badCode = await callHandler(handoverHandler, {
      method: 'POST',
      token: staff,
      body: { action: 'complete', claimId, code: 'FND-0000-0000' },
    });
    expect(badCode.statusCode).toBe(400);
    expect(badCode.body.error).toBe('TOKEN_MISMATCH');

    // Correct code completes handover atomically
    const completeRes = await callHandler(handoverHandler, {
      method: 'POST',
      token: staff,
      headers: { 'idempotency-key': 'handover-idem-1' },
      body: { action: 'complete', claimId, code: tokenRes.body.handoverCode },
    });
    expect(completeRes.statusCode).toBe(200);
    expect(completeRes.body.claim.status).toBe('recovered');

    // Reusing the same token with a NEW idempotency key must fail (one-time use)
    const reuseRes = await callHandler(handoverHandler, {
      method: 'POST',
      token: staff,
      headers: { 'idempotency-key': 'handover-idem-2' },
      body: { action: 'complete', claimId, code: tokenRes.body.handoverCode },
    });
    expect(reuseRes.statusCode).toBe(409);

    // Recovered reports are excluded from active matches
    const activeMatches = await callHandler(matchesHandler, { token: studentA });
    expect(activeMatches.body.matches.some((m) => m.id === matchId)).toBe(false);
  });

  it('prevents staff from approving their own ownership claim and enforces claim attempt limits', async () => {
    const staff = await loginAs('security@university.edu', 'StaffPass123!');
    const studentA = await loginAs('aarav.m@university.edu', 'StudentPass123!');

    // Staff submits their own claim on match-101-201
    const staffClaim = await callHandler(claimsHandler, {
      method: 'POST',
      token: staff,
      body: {
        action: 'submit',
        matchId: 'match-101-201',
        answers: [{ id: 'q1', answer: 'AI Builder sticker' }],
      },
    });
    expect(staffClaim.statusCode).toBe(201);

    const selfApprove = await callHandler(claimsHandler, {
      method: 'POST',
      token: staff,
      body: { action: 'review', claimId: staffClaim.body.claim.id, decision: 'approve' },
    });
    expect(selfApprove.statusCode).toBe(403);
    expect(selfApprove.body.error).toBe('FORBIDDEN_SELF_APPROVAL');

    // Claim attempt limit (max 3)
    for (let i = 0; i < 3; i++) {
      const ok = await callHandler(claimsHandler, {
        method: 'POST',
        token: studentA,
        body: { action: 'submit', matchId: 'match-101-201', answers: [{ id: 'q1', answer: 'guess' }] },
      });
      expect(ok.statusCode).toBe(201);
    }
    const overLimit = await callHandler(claimsHandler, {
      method: 'POST',
      token: studentA,
      body: { action: 'submit', matchId: 'match-101-201', answers: [{ id: 'q1', answer: 'guess 4' }] },
    });
    expect(overLimit.statusCode).toBe(429);
    expect(overLimit.body.error).toBe('CLAIM_ATTEMPT_LIMIT_EXCEEDED');
  });
});
