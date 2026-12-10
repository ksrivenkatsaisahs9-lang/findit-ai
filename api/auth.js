import { authenticateRequest } from './_lib/auth.js';
import { signSessionToken } from './_lib/crypto.js';
import {
  registerUser,
  verifyUserEmail,
  verifyUserCredentials,
  requestPasswordReset,
  completePasswordReset,
} from './_lib/store.js';
import { CONFIG } from '../src/shared/constants.js';

function setSessionCookie(res, token) {
  const isProd = process.env.NODE_ENV === 'production';
  const attrs = [
    `findit_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${CONFIG.SESSION_TTL_SECONDS}`,
    isProd ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
  res.setHeader('Set-Cookie', attrs);
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'findit_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const auth = await authenticateRequest(req);
    if (!auth.authenticated) {
      return res.status(auth.status).json({ error: auth.error });
    }
    return res.status(200).json({ user: auth.user });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }

  const { action, email, password, fullName, campusId, token, newPassword } = req.body || {};

  try {
    if (action === 'signup') {
      const created = await registerUser({ email, password, fullName, campusId });
      return res.status(201).json({
        ok: true,
        user: {
          id: created.id,
          email: created.email,
          fullName: created.fullName,
          role: created.role,
          campusId: created.campusId,
          emailVerified: created.emailVerified,
        },
        // In production, sent via email provider; returned in isolated mode for verification flow
        verificationRequired: true,
      });
    }

    if (action === 'verify_email') {
      const result = await verifyUserEmail(email, token);
      return res.status(200).json(result);
    }

    if (action === 'login') {
      const user = await verifyUserCredentials(email, password);
      if (!user) {
        return res.status(401).json({ error: 'INVALID_CREDENTIALS' });
      }
      const sessionToken = signSessionToken(
        { sub: user.id, role: user.role, campusId: user.campusId },
        CONFIG.SESSION_TTL_SECONDS
      );
      setSessionCookie(res, sessionToken);
      return res.status(200).json({ user, token: sessionToken });
    }

    if (action === 'logout') {
      clearSessionCookie(res);
      return res.status(200).json({ ok: true });
    }

    if (action === 'request_reset') {
      await requestPasswordReset(email);
      return res.status(200).json({ ok: true });
    }

    if (action === 'complete_reset') {
      const result = await completePasswordReset(email, token, newPassword);
      return res.status(200).json(result);
    }

    return res.status(400).json({ error: 'UNKNOWN_ACTION' });
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message || 'AUTH_ERROR' });
  }
}
