import { requireAuth } from './_lib/auth.js';
import { listUserNotifications, markNotificationRead } from './_lib/store.js';

export default async function handler(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return;

  try {
    if (req.method === 'GET') {
      const notifications = await listUserNotifications(user);
      return res.status(200).json({ notifications });
    }

    if (req.method === 'POST') {
      const { notificationId } = req.body || {};
      const updated = await markNotificationRead(user, notificationId);
      return res.status(200).json({ notification: updated });
    }

    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || 'NOTIFICATION_ERROR' });
  }
}
