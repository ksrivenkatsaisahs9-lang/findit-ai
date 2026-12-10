import { requireStaff } from './_lib/auth.js';
import { issueHandoverToken, completeHandoverAtomic } from './_lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const staff = await requireStaff(req, res);
  if (!staff) return;

  const { action, claimId, code, ttlMinutes } = req.body || {};

  try {
    if (action === 'issue') {
      const result = await issueHandoverToken(staff, { claimId, ttlMinutes });
      return res.status(200).json(result);
    }

    if (action === 'complete') {
      const idempotencyKey = req.headers?.['idempotency-key'] || req.body.idempotencyKey;
      const result = await completeHandoverAtomic(staff, { claimId, code, idempotencyKey });
      return res.status(200).json(result);
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || 'HANDOVER_ERROR' });
  }
}
