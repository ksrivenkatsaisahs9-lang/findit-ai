import { requireAuth } from './_lib/auth.js';
import { listCampusReports, createCampusReport } from './_lib/store.js';

export default async function handler(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return;

  try {
    if (req.method === 'GET') {
      const { type = 'all', category = 'all', status = 'all', q = '', page = '1', pageSize = '12' } =
        req.query || {};
      const data = await listCampusReports(user, {
        type,
        category,
        status,
        q,
        page: Number(page) || 1,
        pageSize: Math.min(50, Math.max(1, Number(pageSize) || 12)),
      });
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const result = await createCampusReport(user, req.body || {});
      return res.status(201).json(result);
    }

    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || 'REPORT_ERROR' });
  }
}
