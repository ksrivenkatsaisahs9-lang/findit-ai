import { verifySessionToken } from './crypto.js';
import { getUserById } from './store.js';
import { ROLES } from '../../src/shared/constants.js';

export function extractBearerToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers?.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)findit_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function authenticateRequest(req) {
  const token = extractBearerToken(req);
  if (!token) {
    return { authenticated: false, error: 'AUTH_REQUIRED', status: 401 };
  }

  // Optional Supabase Auth verification when configured
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
    try {
      const resp = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: process.env.SUPABASE_ANON_KEY,
        },
      });
      if (!resp.ok) {
        return { authenticated: false, error: 'INVALID_OR_EXPIRED_SESSION', status: 401 };
      }
      const supaUser = await resp.json();
      const profile = await getUserById(supaUser.id);
      if (!profile) {
        return { authenticated: false, error: 'PROFILE_NOT_FOUND', status: 403 };
      }
      return {
        authenticated: true,
        user: {
          id: profile.id,
          email: profile.email,
          fullName: profile.fullName,
          role: profile.role,
          campusId: profile.campusId,
          emailVerified: Boolean(supaUser.email_confirmed_at || profile.emailVerified),
        },
      };
    } catch {
      return { authenticated: false, error: 'AUTH_PROVIDER_ERROR', status: 503 };
    }
  }

  // Isolated / Local signed session verification
  const verified = verifySessionToken(token);
  if (!verified.valid) {
    return { authenticated: false, error: verified.error, status: 401 };
  }

  const user = await getUserById(verified.payload.sub);
  if (!user) {
    return { authenticated: false, error: 'USER_NOT_FOUND', status: 401 };
  }

  return {
    authenticated: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role, // Always derived from server store, never from request body
      campusId: user.campusId,
      emailVerified: user.emailVerified,
    },
  };
}

export async function requireAuth(req, res) {
  const result = await authenticateRequest(req);
  if (!result.authenticated) {
    res.status(result.status).json({ error: result.error });
    return null;
  }
  return result.user;
}

export async function requireStaff(req, res) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (user.role !== ROLES.STAFF) {
    res.status(403).json({ error: 'FORBIDDEN_STAFF_ONLY' });
    return null;
  }
  return user;
}
