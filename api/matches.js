import { requireAuth } from './_lib/auth.js';
import { listCampusMatches } from './_lib/store.js';

export default async function handler(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return;

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const includeResolved = req.query?.includeResolved === 'true';
  const matches = await listCampusMatches(user, { includeResolved });
  return res.status(200).json({ matches });
}
