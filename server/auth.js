import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, db } from './db.js';

const SECRET_PATH = path.join(DATA_DIR, '.jwt_secret');

function getOrCreateSecret() {
  if (process.env.HIFZ_JWT_SECRET) {
    return process.env.HIFZ_JWT_SECRET;
  }
  if (fs.existsSync(SECRET_PATH)) {
    const existing = fs.readFileSync(SECRET_PATH, 'utf8').trim();
    if (existing) return existing;
  }
  // Derive a deterministic persistent secret from stable environment/app identity
  // so deploys and container restarts never invalidate existing teacher logins.
  const seed =
    process.env.RENDER_SERVICE_ID ||
    process.env.DATABASE_URL ||
    process.env.RENDER_EXTERNAL_HOSTNAME ||
    'tarteel-desk-hifz-studio-persistent-secret-v1';
  const secret = crypto
    .createHmac('sha256', 'tarteel-desk-jwt-key-derivation-v1')
    .update(String(seed))
    .digest('hex');
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SECRET_PATH, secret, { mode: 0o600 });
  } catch {
    // Ignore read-only filesystem errors; deterministic secret still works in memory
  }
  return secret;
}

const JWT_SECRET = getOrCreateSecret();
const PASSWORD_PEPPER = crypto
  .createHmac('sha256', process.env.HIFZ_PASSWORD_PEPPER || JWT_SECRET)
  .update('tarteel-desk-password-pepper-v2')
  .digest();
const TOKEN_TTL_MS = 10 * 365 * 24 * 60 * 60 * 1000; // 10-year persistent session until explicit logout

const SCRYPT_V2_PARAMS = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'qwertyuiop',
  'admin123',
  'letmein1',
  'welcome1',
  'iloveyou',
  'abc12345',
  'pass@123',
  'p@ssword1',
]);

export function validatePasswordStrength(password, context = {}) {
  const pwd = String(password || '').normalize('NFKC');
  if (pwd.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (pwd.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  if (!/[a-z]/.test(pwd)) {
    return { valid: false, error: 'Password must include at least one lowercase letter (a–z).' };
  }
  if (!/[A-Z]/.test(pwd)) {
    return { valid: false, error: 'Password must include at least one uppercase letter (A–Z).' };
  }
  if (!/[0-9]/.test(pwd)) {
    return { valid: false, error: 'Password must include at least one number (0–9).' };
  }
  if (!/[^A-Za-z0-9]/.test(pwd)) {
    return { valid: false, error: 'Password must include at least one special character (e.g. !@#$%^&*).' };
  }
  const lower = pwd.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    return { valid: false, error: 'This password is too common. Please choose a stronger password.' };
  }
  const emailLocal = String(context.email || '').split('@')[0]?.trim().toLowerCase();
  if (emailLocal && emailLocal.length >= 4 && lower.includes(emailLocal)) {
    return { valid: false, error: 'Password cannot contain your email username.' };
  }
  return { valid: true };
}

function pepperPassword(password) {
  const normalized = String(password || '').normalize('NFKC');
  return crypto.createHmac('sha256', PASSWORD_PEPPER).update(normalized).digest();
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(32).toString('hex');
  const { N, r, p, maxmem } = SCRYPT_V2_PARAMS;
  const derived = crypto
    .scryptSync(pepperPassword(password), salt, 64, { N, r, p, maxmem })
    .toString('hex');
  return `scrypt$v2$${N}$${r}$${p}$${salt}$${derived}`;
}

export function needsPasswordRehash(storedHash) {
  return !String(storedHash || '').startsWith('scrypt$v2$');
}

export function verifyPassword(password, storedHash) {
  try {
    const raw = String(storedHash || '');
    if (raw.startsWith('scrypt$v2$')) {
      const parts = raw.split('$');
      if (parts.length !== 7) return false;
      const N = Number(parts[2]);
      const r = Number(parts[3]);
      const p = Number(parts[4]);
      const salt = parts[5];
      const expectedHex = parts[6];
      if (!Number.isInteger(N) || !Number.isInteger(r) || !Number.isInteger(p) || !salt || !expectedHex) {
        return false;
      }
      const derivedBuf = crypto.scryptSync(pepperPassword(password), salt, 64, {
        N,
        r,
        p,
        maxmem: 64 * 1024 * 1024,
      });
      const expectedBuf = Buffer.from(expectedHex, 'hex');
      if (derivedBuf.length !== expectedBuf.length) return false;
      return crypto.timingSafeEqual(derivedBuf, expectedBuf);
    }

    // Legacy v1 format: `${salt}:${derivedHex}`
    const parts = raw.split(':');
    if (parts.length !== 2) return false;
    const [salt, expectedHex] = parts;
    const derivedBuf = crypto.scryptSync(String(password || ''), salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function hashOtpSecure(otp) {
  return crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`otp-v2:${String(otp || '').trim()}`)
    .digest('hex');
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input) {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4));
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(base64, 'base64').toString('utf8');
}

export function signToken(payload) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Date.now(),
      exp: Date.now() + TOKEN_TTL_MS,
    })
  );
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `${header}.${body}.${signature}`;
}

export function verifyToken(token) {
  try {
    const parts = String(token).split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${header}.${body}`)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(base64UrlDecode(body));
    if (!decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export const SESSION_COOKIE_NAME = 'td_session';

export function setSessionCookie(res, token) {
  const maxAgeSec = Math.floor(TOKEN_TTL_MS / 1000);
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (isProd) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const isProd = process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (isProd) parts.push('Secure');
  res.append('Set-Cookie', parts.join('; '));
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[SESSION_COOKIE_NAME] || null;
    const token = bearerToken || cookieToken;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = verifyToken(token);
    if (!decoded || !decoded.sub) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }

    let teacher = await db.get(
      'SELECT id, full_name, academy_name, email, phone, created_at, last_login_at FROM teachers WHERE id = ?',
      [decoded.sub]
    );

    // If Render's ephemeral SQLite reset on deploy while the HMAC-verified JWT is still valid,
    // automatically rehydrate the teacher record + workspace instead of logging the teacher out.
    if (!teacher && decoded.email) {
      const normalizedEmail = String(decoded.email).trim().toLowerCase();
      teacher = await db.get(
        'SELECT id, full_name, academy_name, email, phone, created_at, last_login_at FROM teachers WHERE LOWER(email) = LOWER(?)',
        [normalizedEmail]
      );

      if (!teacher) {
        const now = new Date().toISOString();
        const fallbackHash = hashPassword(crypto.randomBytes(24).toString('hex'));
        const safeName = String(decoded.fullName || normalizedEmail.split('@')[0] || 'Teacher').trim();
        const safeAcademy = String(decoded.academyName || '').trim();
        const safePhone = String(decoded.phone || '').trim();

        try {
          await db.transaction(async (tx) => {
            await tx.run(
              `INSERT INTO teachers (id, full_name, academy_name, email, phone, password_hash, created_at, last_login_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [decoded.sub, safeName, safeAcademy, normalizedEmail, safePhone, fallbackHash, now, now]
            );
            await tx.run(
              `INSERT INTO teacher_workspace (teacher_id, student_list_json, draft_state_json, updated_at)
               VALUES (?, ?, ?, ?)`,
              [decoded.sub, '[]', '{}', now]
            );
          });
        } catch {
          // Concurrent boot requests (e.g. /api/auth/me + /api/workspace) may race to rehydrate;
          // safely re-fetch the newly inserted teacher row below.
        }

        teacher =
          (await db.get(
            'SELECT id, full_name, academy_name, email, phone, created_at, last_login_at FROM teachers WHERE id = ?',
            [decoded.sub]
          )) ||
          (await db.get(
            'SELECT id, full_name, academy_name, email, phone, created_at, last_login_at FROM teachers WHERE LOWER(email) = LOWER(?)',
            [normalizedEmail]
          ));
      }
    }

    if (!teacher) {
      return res.status(401).json({ error: 'Teacher account not found.' });
    }

    req.teacher = teacher;
    next();
  } catch (err) {
    console.error('Auth error:', err);
    res.status(500).json({ error: 'Authentication check failed.' });
  }
}
