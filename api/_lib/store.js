import crypto from 'node:crypto';
import {
  ROLES,
  REPORT_STATUSES,
  CLAIM_STATUSES,
  CONFIG,
  isValidClaimTransition,
} from '../../src/shared/constants.js';
import {
  hashPassword,
  verifyPassword,
  generateHandoverCode,
  hashHandoverCode,
  verifyHandoverCodeHash,
} from './crypto.js';
import { scorePairRuleBased } from '../../src/agents/matchingAgent.js';

function createInitialStore() {
  const users = new Map([
    [
      'user-student-a',
      {
        id: 'user-student-a',
        email: 'aarav.m@university.edu',
        passwordHash: hashPassword('StudentPass123!'),
        fullName: 'Aarav Mehta',
        role: ROLES.STUDENT,
        campusId: 'campus-north',
        emailVerified: true,
        resetToken: null,
        verifyToken: null,
      },
    ],
    [
      'user-student-b',
      {
        id: 'user-student-b',
        email: 'maya.lin@university.edu',
        passwordHash: hashPassword('StudentPass123!'),
        fullName: 'Maya Lin',
        role: ROLES.STUDENT,
        campusId: 'campus-north',
        emailVerified: true,
        resetToken: null,
        verifyToken: null,
      },
    ],
    [
      'user-staff-north',
      {
        id: 'user-staff-north',
        email: 'security@university.edu',
        passwordHash: hashPassword('StaffPass123!'),
        fullName: 'Campus Security Staff',
        role: ROLES.STAFF,
        campusId: 'campus-north',
        emailVerified: true,
        resetToken: null,
        verifyToken: null,
      },
    ],
    [
      'user-student-metro',
      {
        id: 'user-student-metro',
        email: 'metro.user@metro.edu',
        passwordHash: hashPassword('MetroPass123!'),
        fullName: 'Samira Patel',
        role: ROLES.STUDENT,
        campusId: 'campus-metro',
        emailVerified: true,
        resetToken: null,
        verifyToken: null,
      },
    ],
  ]);

  const reports = new Map([
    [
      'rep-lost-101',
      {
        id: 'rep-lost-101',
        campusId: 'campus-north',
        ownerId: 'user-student-a',
        type: 'lost',
        title: 'MacBook Pro 14" Space Black',
        category: 'Electronics',
        description: 'Space Black MacBook Pro 14-inch in a matte navy sleeve.',
        location: 'Main Campus Library - 2nd Floor',
        occurredAt: '2026-12-09T14:30:00.000Z',
        imageUrl: null,
        colorSignature: [34, 48, 72],
        status: REPORT_STATUSES.MATCHED,
        version: 1,
        createdAt: '2026-12-09T15:10:00.000Z',
      },
    ],
    [
      'rep-found-201',
      {
        id: 'rep-found-201',
        campusId: 'campus-north',
        ownerId: 'user-student-b',
        type: 'found',
        title: 'Apple MacBook Pro 14-inch (Dark Gray)',
        category: 'Electronics',
        description: 'Found a dark Space Black MacBook Pro 14-inch inside a dark blue sleeve.',
        location: 'Main Campus Library - 2nd Floor',
        occurredAt: '2026-12-09T16:05:00.000Z',
        imageUrl: null,
        colorSignature: [36, 52, 76],
        status: REPORT_STATUSES.MATCHED,
        version: 1,
        createdAt: '2026-12-09T16:15:00.000Z',
      },
    ],
  ]);

  // Strictly isolated private evidence (never returned in public listings)
  const privateEvidence = new Map([
    [
      'rep-found-201',
      {
        reportId: 'rep-found-201',
        campusId: 'campus-north',
        submittedBy: 'user-student-b',
        secretClues: {
          distinctiveMark: 'AI Builder sticker on bottom-left lid',
          extraAccessory: 'USB-C dongle in sleeve pocket',
          lockscreenHint: 'Dark mountain wallpaper',
        },
      },
    ],
  ]);

  const matches = new Map([
    [
      'match-101-201',
      {
        id: 'match-101-201',
        campusId: 'campus-north',
        lostReportId: 'rep-lost-101',
        foundReportId: 'rep-found-201',
        matchScore: 91,
        engine: 'rule-based',
        modelVersion: CONFIG.MODEL_VERSION,
        breakdown: { text: 86, category: 100, location: 100, date: 96, image: 95 },
        reasons: ['Location match: Main Campus Library - 2nd Floor', 'Same category: Electronics'],
        status: 'active',
        createdAt: '2026-12-09T16:16:00.000Z',
      },
    ],
  ]);

  const claims = new Map();
  const custodyRecords = new Map();
  const handoverTokens = new Map();
  const handoverReceipts = new Map();
  const notifications = new Map();
  const auditEvents = [];
  const featureCache = new Map();
  const idempotencyKeys = new Map();

  return {
    users,
    reports,
    privateEvidence,
    matches,
    claims,
    custodyRecords,
    handoverTokens,
    handoverReceipts,
    notifications,
    auditEvents,
    featureCache,
    idempotencyKeys,
  };
}

let db = createInitialStore();

export function resetServerStore() {
  db = createInitialStore();
}

export async function getUserById(id) {
  return db.users.get(id) || null;
}

export async function getUserByEmail(email) {
  const norm = String(email || '').trim().toLowerCase();
  for (const user of db.users.values()) {
    if (user.email.toLowerCase() === norm) return user;
  }
  return null;
}

export async function registerUser({ email, password, fullName, campusId }) {
  const normEmail = String(email || '').trim().toLowerCase();
  if (!normEmail || !normEmail.includes('@')) {
    throw Object.assign(new Error('INVALID_EMAIL'), { status: 400 });
  }
  if (!password || password.length < 8) {
    throw Object.assign(new Error('PASSWORD_TOO_SHORT'), { status: 400 });
  }
  if (await getUserByEmail(normEmail)) {
    throw Object.assign(new Error('EMAIL_ALREADY_REGISTERED'), { status: 409 });
  }
  const id = `user-${crypto.randomUUID()}`;
  const verifyToken = crypto.randomBytes(16).toString('hex');
  // Role is ALWAYS student on self-signup; staff promotion requires admin/DB
  const user = {
    id,
    email: normEmail,
    passwordHash: hashPassword(password),
    fullName: String(fullName || 'Campus User').trim().slice(0, 100),
    role: ROLES.STUDENT,
    campusId: campusId || 'campus-north',
    emailVerified: false,
    verifyToken,
    resetToken: null,
  };
  db.users.set(id, user);
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    campusId: user.campusId,
    emailVerified: user.emailVerified,
    verifyToken,
  };
}

export async function verifyUserEmail(email, token) {
  const user = await getUserByEmail(email);
  if (!user || !user.verifyToken || user.verifyToken !== token) {
    throw Object.assign(new Error('INVALID_VERIFICATION_TOKEN'), { status: 400 });
  }
  user.emailVerified = true;
  user.verifyToken = null;
  return { ok: true };
}

export async function verifyUserCredentials(email, password) {
  const user = await getUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return null;
  }
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    campusId: user.campusId,
    emailVerified: user.emailVerified,
  };
}

export async function requestPasswordReset(email) {
  const user = await getUserByEmail(email);
  if (!user) return { ok: true }; // Generic response prevents user enumeration
  user.resetToken = crypto.randomBytes(16).toString('hex');
  return { ok: true, resetToken: user.resetToken };
}

export async function completePasswordReset(email, resetToken, newPassword) {
  const user = await getUserByEmail(email);
  if (!user || !user.resetToken || user.resetToken !== resetToken) {
    throw Object.assign(new Error('INVALID_RESET_TOKEN'), { status: 400 });
  }
  if (!newPassword || newPassword.length < 8) {
    throw Object.assign(new Error('PASSWORD_TOO_SHORT'), { status: 400 });
  }
  user.passwordHash = hashPassword(newPassword);
  user.resetToken = null;
  return { ok: true };
}

export function sanitizeReportForPublic(report) {
  if (!report) return null;
  return {
    id: report.id,
    campusId: report.campusId,
    ownerId: report.ownerId,
    type: report.type,
    title: report.title,
    category: report.category,
    description: report.description,
    location: report.location,
    occurredAt: report.occurredAt,
    imageUrl: report.imageUrl,
    colorSignature: report.colorSignature,
    status: report.status,
    version: report.version,
    createdAt: report.createdAt,
  };
}

export async function listCampusReports(user, { type = 'all', category = 'all', status = 'all', q = '', page = 1, pageSize = CONFIG.PAGE_SIZE } = {}) {
  let list = [...db.reports.values()].filter((r) => r.campusId === user.campusId);

  if (type !== 'all') list = list.filter((r) => r.type === type);
  if (category !== 'all') list = list.filter((r) => r.category === category);
  if (status !== 'all') list = list.filter((r) => r.status === status);
  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    list = list.filter((r) =>
      `${r.title} ${r.description} ${r.location} ${r.category}`.toLowerCase().includes(term)
    );
  }

  list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const total = list.length;
  const start = Math.max(0, (page - 1) * pageSize);
  const items = list.slice(start, start + pageSize).map(sanitizeReportForPublic);

  return { items, total, page, pageSize };
}

export async function createCampusReport(user, payload) {
  const { type, title, category, description, location, occurredAt, imageUrl, colorSignature, privateClues } = payload;
  if (!['lost', 'found'].includes(type)) {
    throw Object.assign(new Error('INVALID_REPORT_TYPE'), { status: 400 });
  }
  if (!title || title.trim().length < 3) {
    throw Object.assign(new Error('TITLE_TOO_SHORT'), { status: 400 });
  }
  if (!description || description.trim().length < 5) {
    throw Object.assign(new Error('DESCRIPTION_TOO_SHORT'), { status: 400 });
  }

  const parsedDate = new Date(occurredAt || Date.now());
  if (Number.isNaN(parsedDate.getTime())) {
    throw Object.assign(new Error('INVALID_TIMESTAMP'), { status: 400 });
  }

  const id = `rep-${type}-${crypto.randomUUID().slice(0, 8)}`;
  const report = {
    id,
    campusId: user.campusId,
    ownerId: user.id,
    type,
    title: title.trim().slice(0, 160),
    category: category || 'Other',
    description: description.trim().slice(0, 2000),
    location: String(location || 'Campus Grounds').trim().slice(0, 160),
    occurredAt: parsedDate.toISOString(),
    imageUrl: imageUrl || null,
    colorSignature: Array.isArray(colorSignature) ? colorSignature : [128, 128, 128],
    status: REPORT_STATUSES.OPEN,
    version: 1,
    createdAt: new Date().toISOString(),
  };

  db.reports.set(id, report);

  if (privateClues && typeof privateClues === 'object') {
    db.privateEvidence.set(id, {
      reportId: id,
      campusId: user.campusId,
      submittedBy: user.id,
      secretClues: {
        distinctiveMark: String(privateClues.distinctiveMark || '').trim(),
        extraAccessory: String(privateClues.extraAccessory || '').trim(),
        lockscreenHint: String(privateClues.lockscreenHint || '').trim(),
      },
    });
  }

  // Run server-side matching (pre-filtered by campus, opposite type, unresolved)
  const targetType = type === 'lost' ? 'found' : 'lost';
  const candidates = [...db.reports.values()].filter(
    (r) =>
      r.campusId === user.campusId &&
      r.type === targetType &&
      r.status !== REPORT_STATUSES.RECOVERED &&
      r.status !== REPORT_STATUSES.CLOSED
  );

  const createdMatches = [];
  for (const cand of candidates) {
    const lost = type === 'lost' ? report : cand;
    const found = type === 'found' ? report : cand;
    const cacheKey = `${lost.id}:v${lost.version}:${found.id}:v${found.version}:${CONFIG.MODEL_VERSION}`;

    let scored = db.featureCache.get(cacheKey);
    if (!scored) {
      scored = scorePairRuleBased(
        { ...lost, date: lost.occurredAt },
        { ...found, date: found.occurredAt }
      );
      db.featureCache.set(cacheKey, scored);
    }

    if (scored.score >= CONFIG.MATCH_THRESHOLD) {
      const matchId = `match-${lost.id}-${found.id}`;
      if (!db.matches.has(matchId)) {
        const match = {
          id: matchId,
          campusId: user.campusId,
          lostReportId: lost.id,
          foundReportId: found.id,
          matchScore: scored.score,
          engine: 'rule-based',
          modelVersion: CONFIG.MODEL_VERSION,
          breakdown: scored.breakdown,
          reasons: scored.reasons,
          status: 'active',
          createdAt: new Date().toISOString(),
        };
        db.matches.set(matchId, match);
        createdMatches.push(match);

        if (lost.status === REPORT_STATUSES.OPEN) lost.status = REPORT_STATUSES.MATCHED;
        if (found.status === REPORT_STATUSES.OPEN) found.status = REPORT_STATUSES.MATCHED;

        // Deduplicated notification to lost report owner
        const dedupKey = `match:${matchId}:${lost.ownerId}`;
        if (![...db.notifications.values()].some((n) => n.dedupKey === dedupKey)) {
          const notifId = `notif-${crypto.randomUUID().slice(0, 8)}`;
          db.notifications.set(notifId, {
            id: notifId,
            userId: lost.ownerId,
            campusId: user.campusId,
            dedupKey,
            category: 'match',
            title: `Possible Match (${scored.score}% score): ${lost.title}`,
            message: `A found report "${found.title}" at ${found.location} may match your lost report.`,
            matchId,
            read: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }
  }

  return { report: sanitizeReportForPublic(report), matches: createdMatches };
}

export async function listCampusMatches(user, { includeResolved = false } = {}) {
  const list = [...db.matches.values()].filter((m) => {
    if (m.campusId !== user.campusId) return false;
    if (!includeResolved && m.status !== 'active') return false;
    const lost = db.reports.get(m.lostReportId);
    const found = db.reports.get(m.foundReportId);
    if (!includeResolved) {
      if (
        lost?.status === REPORT_STATUSES.RECOVERED ||
        found?.status === REPORT_STATUSES.RECOVERED ||
        lost?.status === REPORT_STATUSES.CLOSED ||
        found?.status === REPORT_STATUSES.CLOSED
      ) {
        return false;
      }
    }
    return true;
  });
  return list.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Generates NON-LEADING verification questions using private evidence on the server.
 * NEVER returns expected answers or private clues to the client.
 */
export async function getVerificationQuestionsForMatch(user, matchId) {
  const match = db.matches.get(matchId);
  if (!match || match.campusId !== user.campusId) {
    throw Object.assign(new Error('MATCH_NOT_FOUND'), { status: 404 });
  }
  const found = db.reports.get(match.foundReportId);
  const priv = db.privateEvidence.get(match.foundReportId)?.secretClues || {};

  const questions = [];
  if (priv.distinctiveMark) {
    questions.push({
      id: 'q-mark',
      prompt: `Describe any sticker, engraving, or distinctive mark on this ${found.category.toLowerCase()} item that is not visible in the public listing.`,
    });
  }
  if (priv.extraAccessory) {
    questions.push({
      id: 'q-accessory',
      prompt: 'List any secondary accessory, cable, card, or item kept inside or attached to it.',
    });
  }
  questions.push({
    id: 'q-context',
    prompt: 'Provide any additional unique identifying detail (such as wallpaper, serial prefix, or exact contents).',
  });

  // Note: zero expectedHint / secretClues returned!
  return { matchId, questions };
}

function evaluateEvidenceAgainstPrivateClues(answers, secretClues) {
  const clues = Object.values(secretClues || {})
    .map((v) => String(v || '').trim().toLowerCase())
    .filter((v) => v.length >= 3);

  if (clues.length === 0) {
    return { status: CLAIM_STATUSES.UNDER_REVIEW, summary: 'No private finder clues recorded; requires manual staff review.' };
  }

  const combinedAnswer = (answers || [])
    .map((a) => String(a?.answer || '').toLowerCase())
    .join(' ');

  let matchedClues = 0;
  for (const clue of clues) {
    const tokens = clue.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((t) => t.length > 2);
    if (tokens.length === 0) continue;
    const hits = tokens.filter((t) => combinedAnswer.includes(t)).length;
    if (hits / tokens.length >= 0.5) {
      matchedClues++;
    }
  }

  if (matchedClues === 0) {
    return {
      status: CLAIM_STATUSES.INSUFFICIENT_EVIDENCE,
      summary: `Matched 0/${clues.length} private clues. Flagged as insufficient evidence for staff review.`,
    };
  }
  return {
    status: CLAIM_STATUSES.UNDER_REVIEW,
    summary: `Matched ${matchedClues}/${clues.length} private clues. Ready for staff verification.`,
  };
}

export async function submitOwnershipClaim(user, { matchId, answers, idempotencyKey }) {
  if (idempotencyKey && db.idempotencyKeys.has(`claim:${idempotencyKey}`)) {
    return db.idempotencyKeys.get(`claim:${idempotencyKey}`);
  }

  const match = db.matches.get(matchId);
  if (!match || match.campusId !== user.campusId) {
    throw Object.assign(new Error('MATCH_NOT_FOUND'), { status: 404 });
  }
  if (match.status !== 'active') {
    throw Object.assign(new Error('MATCH_ALREADY_RESOLVED'), { status: 409 });
  }

  const existingForUser = [...db.claims.values()].filter(
    (c) => c.matchId === matchId && c.claimantId === user.id
  );
  if (existingForUser.length >= CONFIG.MAX_CLAIM_ATTEMPTS) {
    throw Object.assign(new Error('CLAIM_ATTEMPT_LIMIT_EXCEEDED'), { status: 429 });
  }

  if (!Array.isArray(answers) || answers.length === 0) {
    throw Object.assign(new Error('ANSWERS_REQUIRED'), { status: 400 });
  }

  const priv = db.privateEvidence.get(match.foundReportId)?.secretClues || {};
  const evaluation = evaluateEvidenceAgainstPrivateClues(answers, priv);

  const claim = {
    id: `claim-${crypto.randomUUID().slice(0, 8)}`,
    campusId: user.campusId,
    matchId,
    lostReportId: match.lostReportId,
    foundReportId: match.foundReportId,
    claimantId: user.id,
    claimantName: user.fullName,
    status: evaluation.status,
    attemptCount: existingForUser.length + 1,
    submittedAnswers: answers.map((a) => ({
      id: String(a.id || ''),
      prompt: String(a.prompt || ''),
      answer: String(a.answer || '').slice(0, 500),
    })),
    evidenceSummary: evaluation.summary,
    reviewedBy: null,
    reviewNote: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.claims.set(claim.id, claim);
  if (idempotencyKey) db.idempotencyKeys.set(`claim:${idempotencyKey}`, claim);

  db.auditEvents.push({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    campusId: user.campusId,
    actorId: user.id,
    action: 'CLAIM_SUBMITTED',
    entityType: 'claim',
    entityId: claim.id,
    createdAt: new Date().toISOString(),
  });

  return claim;
}

export async function listClaimsForUser(user) {
  return [...db.claims.values()]
    .filter((c) => {
      if (c.campusId !== user.campusId) return false;
      if (user.role === ROLES.STAFF) return true;
      return c.claimantId === user.id;
    })
    .map((c) => ({
      ...c,
      custodyConfirmed: db.custodyRecords.has(c.foundReportId),
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function confirmStaffCustody(staffUser, { foundReportId, storageLocation }) {
  if (staffUser.role !== ROLES.STAFF) {
    throw Object.assign(new Error('FORBIDDEN_STAFF_ONLY'), { status: 403 });
  }
  const found = db.reports.get(foundReportId);
  if (!found || found.campusId !== staffUser.campusId || found.type !== 'found') {
    throw Object.assign(new Error('FOUND_REPORT_NOT_FOUND'), { status: 404 });
  }
  const record = {
    id: `custody-${crypto.randomUUID().slice(0, 8)}`,
    campusId: staffUser.campusId,
    foundReportId,
    staffId: staffUser.id,
    storageLocation: String(storageLocation || 'Campus Security Desk').trim(),
    confirmedAt: new Date().toISOString(),
  };
  db.custodyRecords.set(foundReportId, record);
  return record;
}

export async function reviewClaimByStaff(staffUser, { claimId, decision, note = '' }) {
  if (staffUser.role !== ROLES.STAFF) {
    throw Object.assign(new Error('FORBIDDEN_STAFF_ONLY'), { status: 403 });
  }
  const claim = db.claims.get(claimId);
  if (!claim || claim.campusId !== staffUser.campusId) {
    throw Object.assign(new Error('CLAIM_NOT_FOUND'), { status: 404 });
  }
  if (claim.claimantId === staffUser.id) {
    throw Object.assign(new Error('FORBIDDEN_SELF_APPROVAL'), { status: 403 });
  }
  const nextStatus = decision === 'approve' ? CLAIM_STATUSES.APPROVED : CLAIM_STATUSES.REJECTED;
  if (!isValidClaimTransition(claim.status, nextStatus)) {
    throw Object.assign(new Error('INVALID_STATE_TRANSITION'), { status: 409 });
  }

  claim.status = nextStatus;
  claim.reviewedBy = staffUser.id;
  claim.reviewNote = String(note || '').slice(0, 500);
  claim.updatedAt = new Date().toISOString();

  db.auditEvents.push({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    campusId: staffUser.campusId,
    actorId: staffUser.id,
    action: nextStatus === CLAIM_STATUSES.APPROVED ? 'CLAIM_APPROVED' : 'CLAIM_REJECTED',
    entityType: 'claim',
    entityId: claim.id,
    createdAt: new Date().toISOString(),
  });

  return claim;
}

export async function issueHandoverToken(staffUser, { claimId, ttlMinutes = CONFIG.HANDOVER_TOKEN_TTL_MINUTES }) {
  if (staffUser.role !== ROLES.STAFF) {
    throw Object.assign(new Error('FORBIDDEN_STAFF_ONLY'), { status: 403 });
  }
  const claim = db.claims.get(claimId);
  if (!claim || claim.campusId !== staffUser.campusId) {
    throw Object.assign(new Error('CLAIM_NOT_FOUND'), { status: 404 });
  }
  if (claim.claimantId === staffUser.id) {
    throw Object.assign(new Error('FORBIDDEN_SELF_HANDOVER'), { status: 403 });
  }
  if (claim.status !== CLAIM_STATUSES.APPROVED) {
    throw Object.assign(new Error('CLAIM_NOT_APPROVED'), { status: 409 });
  }
  if (!db.custodyRecords.has(claim.foundReportId)) {
    throw Object.assign(new Error('CUSTODY_NOT_CONFIRMED'), { status: 409 });
  }

  const plaintextCode = generateHandoverCode();
  const tokenHash = hashHandoverCode(plaintextCode);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

  db.handoverTokens.set(claimId, {
    claimId,
    campusId: staffUser.campusId,
    tokenHash,
    expiresAt,
    attempts: 0,
    maxAttempts: CONFIG.MAX_HANDOVER_ATTEMPTS,
    consumedAt: null,
    issuedBy: staffUser.id,
    createdAt: new Date().toISOString(),
  });

  claim.status = CLAIM_STATUSES.HANDOFF_SCHEDULED;
  claim.updatedAt = new Date().toISOString();

  // Audit event NEVER logs plaintext token
  db.auditEvents.push({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    campusId: staffUser.campusId,
    actorId: staffUser.id,
    action: 'HANDOVER_TOKEN_ISSUED',
    entityType: 'claim',
    entityId: claim.id,
    createdAt: new Date().toISOString(),
  });

  return { claimId, handoverCode: plaintextCode, expiresAt };
}

export async function completeHandoverAtomic(staffUser, { claimId, code, idempotencyKey }) {
  if (idempotencyKey && db.idempotencyKeys.has(`handover:${idempotencyKey}`)) {
    return { ...db.idempotencyKeys.get(`handover:${idempotencyKey}`), idempotent: true };
  }
  if (staffUser.role !== ROLES.STAFF) {
    throw Object.assign(new Error('FORBIDDEN_STAFF_ONLY'), { status: 403 });
  }
  const claim = db.claims.get(claimId);
  if (!claim || claim.campusId !== staffUser.campusId) {
    throw Object.assign(new Error('CLAIM_NOT_FOUND'), { status: 404 });
  }
  if (claim.claimantId === staffUser.id) {
    throw Object.assign(new Error('FORBIDDEN_SELF_HANDOVER'), { status: 403 });
  }
  if (![CLAIM_STATUSES.APPROVED, CLAIM_STATUSES.HANDOFF_SCHEDULED].includes(claim.status)) {
    throw Object.assign(new Error('INVALID_CLAIM_STATE'), { status: 409 });
  }
  if (!db.custodyRecords.has(claim.foundReportId)) {
    throw Object.assign(new Error('CUSTODY_NOT_CONFIRMED'), { status: 409 });
  }

  const tokenRec = db.handoverTokens.get(claimId);
  if (!tokenRec || tokenRec.consumedAt) {
    throw Object.assign(new Error('TOKEN_INVALID_OR_CONSUMED'), { status: 400 });
  }
  if (new Date(tokenRec.expiresAt).getTime() < Date.now()) {
    throw Object.assign(new Error('TOKEN_EXPIRED'), { status: 400 });
  }
  if (tokenRec.attempts >= tokenRec.maxAttempts) {
    throw Object.assign(new Error('TOKEN_MAX_ATTEMPTS_EXCEEDED'), { status: 429 });
  }

  tokenRec.attempts += 1;
  if (!verifyHandoverCodeHash(code, tokenRec.tokenHash)) {
    throw Object.assign(new Error('TOKEN_MISMATCH'), { status: 400 });
  }

  // Consume token & atomically update claim, reports, matches, and competing claims
  tokenRec.consumedAt = new Date().toISOString();
  claim.status = CLAIM_STATUSES.RECOVERED;
  claim.updatedAt = new Date().toISOString();

  const lost = db.reports.get(claim.lostReportId);
  const found = db.reports.get(claim.foundReportId);
  if (lost) lost.status = REPORT_STATUSES.RECOVERED;
  if (found) found.status = REPORT_STATUSES.RECOVERED;

  for (const m of db.matches.values()) {
    if (m.lostReportId === claim.lostReportId || m.foundReportId === claim.foundReportId) {
      m.status = 'resolved';
    }
  }

  for (const other of db.claims.values()) {
    if (
      other.foundReportId === claim.foundReportId &&
      other.id !== claim.id &&
      [
        CLAIM_STATUSES.UNDER_REVIEW,
        CLAIM_STATUSES.INSUFFICIENT_EVIDENCE,
        CLAIM_STATUSES.APPROVED,
        CLAIM_STATUSES.HANDOFF_SCHEDULED,
      ].includes(other.status)
    ) {
      other.status = CLAIM_STATUSES.REJECTED;
      other.reviewNote = 'Resolved in favour of verified handover.';
      other.updatedAt = new Date().toISOString();
    }
  }

  const receipt = {
    id: `rcpt-${crypto.randomUUID().slice(0, 8)}`,
    claimId,
    campusId: staffUser.campusId,
    staffId: staffUser.id,
    claimantId: claim.claimantId,
    completedAt: new Date().toISOString(),
  };
  db.handoverReceipts.set(claimId, receipt);

  db.auditEvents.push({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    campusId: staffUser.campusId,
    actorId: staffUser.id,
    action: 'HANDOVER_COMPLETED',
    entityType: 'claim',
    entityId: claim.id,
    createdAt: new Date().toISOString(),
  });

  const result = { ok: true, claim, receipt };
  if (idempotencyKey) db.idempotencyKeys.set(`handover:${idempotencyKey}`, result);
  return result;
}

export async function listUserNotifications(user) {
  return [...db.notifications.values()]
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function markNotificationRead(user, notificationId) {
  const n = db.notifications.get(notificationId);
  if (!n || n.userId !== user.id) {
    throw Object.assign(new Error('NOTIFICATION_NOT_FOUND'), { status: 404 });
  }
  n.read = true;
  return n;
}

export async function listAuditEvents(staffUser) {
  if (staffUser.role !== ROLES.STAFF) {
    throw Object.assign(new Error('FORBIDDEN_STAFF_ONLY'), { status: 403 });
  }
  return db.auditEvents.filter((e) => e.campusId === staffUser.campusId);
}
