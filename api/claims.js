import { requireAuth, requireStaff } from './_lib/auth.js';
import {
  listClaimsForUser,
  getVerificationQuestionsForMatch,
  submitOwnershipClaim,
  confirmStaffCustody,
  reviewClaimByStaff,
} from './_lib/store.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const user = await requireAuth(req, res);
    if (!user) return;
    const claims = await listClaimsForUser(user);
    return res.status(200).json({ claims });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const { action } = req.body || {};

  try {
    if (action === 'questions') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const data = await getVerificationQuestionsForMatch(user, req.body.matchId);
      return res.status(200).json(data);
    }

    if (action === 'submit') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const claim = await submitOwnershipClaim(user, {
        matchId: req.body.matchId,
        answers: req.body.answers,
        idempotencyKey: req.headers?.['idempotency-key'] || req.body.idempotencyKey,
      });
      return res.status(201).json({ claim });
    }

    if (action === 'custody') {
      const staff = await requireStaff(req, res);
      if (!staff) return;
      const record = await confirmStaffCustody(staff, {
        foundReportId: req.body.foundReportId,
        storageLocation: req.body.storageLocation,
      });
      return res.status(200).json({ custody: record });
    }

    if (action === 'review') {
      const staff = await requireStaff(req, res);
      if (!staff) return;
      const claim = await reviewClaimByStaff(staff, {
        claimId: req.body.claimId,
        decision: req.body.decision,
        note: req.body.note,
      });
      return res.status(200).json({ claim });
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || 'CLAIM_ERROR' });
  }
}
