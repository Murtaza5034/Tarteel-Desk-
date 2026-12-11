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
    return fs.readFileSync(SECRET_PATH, 'utf8').trim();
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_PATH, secret, { mode: 0o600 });
  return secret;
}

const JWT_SECRET = getOrCreateSecret();
const TOKEN_TTL_MS = 365 * 24 * 60 * 60 * 1000; // 365 days persistent session

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash).split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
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

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!bearerToken) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    const decoded = verifyToken(bearerToken);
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

        teacher = await db.get(
          'SELECT id, full_name, academy_name, email, phone, created_at, last_login_at FROM teachers WHERE id = ?',
          [decoded.sub]
        );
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
