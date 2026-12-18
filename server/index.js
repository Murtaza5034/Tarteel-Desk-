import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { db, initDb, DB_PATH, DB_MODE } from './db.js';
import {
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
  validatePasswordStrength,
  hashOtpSecure,
  signToken,
  verifyToken,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
} from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);

const DEFAULT_STUDENTS = [];

const app = express();
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), payment=()');
  next();
});
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));

// Security Wall: In-memory brute-force & rate-limit guard
const authAttempts = new Map();
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const MAX_AUTH_FAILURES = 5;

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function checkRateWall(bucketKey) {
  const now = Date.now();
  const entry = authAttempts.get(bucketKey);
  if (!entry) return { blocked: false, remaining: MAX_AUTH_FAILURES };
  if (entry.lockedUntil && entry.lockedUntil > now) {
    const retryAfterSec = Math.ceil((entry.lockedUntil - now) / 1000);
    return { blocked: true, retryAfterSec };
  }
  if (now - entry.firstAt > AUTH_WINDOW_MS) {
    authAttempts.delete(bucketKey);
    return { blocked: false, remaining: MAX_AUTH_FAILURES };
  }
  return { blocked: false, remaining: Math.max(0, MAX_AUTH_FAILURES - entry.count) };
}

function recordRateFailure(bucketKey) {
  const now = Date.now();
  const entry = authAttempts.get(bucketKey);
  if (!entry || now - entry.firstAt > AUTH_WINDOW_MS) {
    authAttempts.set(bucketKey, { count: 1, firstAt: now, lockedUntil: 0 });
    return { count: 1, locked: false, remaining: MAX_AUTH_FAILURES - 1 };
  }
  entry.count += 1;
  if (entry.count >= MAX_AUTH_FAILURES) {
    entry.lockedUntil = now + AUTH_WINDOW_MS;
    return { count: entry.count, locked: true, remaining: 0, retryAfterSec: Math.ceil(AUTH_WINDOW_MS / 1000) };
  }
  return { count: entry.count, locked: false, remaining: MAX_AUTH_FAILURES - entry.count };
}

function clearRateWall(bucketKey) {
  authAttempts.delete(bucketKey);
}

function formatTeacher(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    academyName: row.academy_name || '',
    email: row.email,
    phone: row.phone || '',
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

function normalizePhone(raw) {
  const cleaned = String(raw || '').trim().replace(/[^\d+]/g, '');
  return cleaned;
}

function hashOtp(otp) {
  return hashOtpSecure(otp);
}

function timingSafeHexEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'hex');
  const bufB = Buffer.from(String(b || ''), 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function findTeacherByPhone(rawPhone) {
  const normalized = normalizePhone(rawPhone);
  const digitsOnly = normalized.replace(/\D/g, '');
  if (digitsOnly.length < 7) return null;

  let teacher = await db.get('SELECT * FROM teachers WHERE phone = ?', [normalized]);
  if (!teacher && digitsOnly.length >= 10) {
    const last10 = digitsOnly.slice(-10);
    const allWithPhones = await db.all("SELECT * FROM teachers WHERE phone <> ''");
    teacher = allWithPhones.find((t) => normalizePhone(t.phone).replace(/\D/g, '').endsWith(last10)) || null;
  }
  return teacher;
}

async function sendSmsOtpIfConfigured(toPhone, otp) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) {
    return false;
  }
  const body = new URLSearchParams({
    To: toPhone.startsWith('+') ? toPhone : `+${toPhone}`,
    From: from,
    Body: `Tarteel Desk verification code: ${otp}. Valid for 10 minutes.`,
  });
  const auth = Buffer.from(`${sid}:${token}`).toString('base64');
  const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`SMS provider error: ${resp.status} ${errText}`);
  }
  return true;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    status: 'online',
    storage: DB_MODE,
    dbPath: DB_PATH,
    timestamp: new Date().toISOString(),
  });
});

// Same-origin Quran Page Proxy with in-memory cache (works even on restricted/V-Cloud networks)
const quranPageCache = new Map();

app.get('/api/quran/page/:page', async (req, res) => {
  const page = Number(req.params.page);
  if (!Number.isInteger(page) || page < 1 || page > 604) {
    return res.status(400).json({ error: 'Page must be between 1 and 604.' });
  }

  if (quranPageCache.has(page)) {
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.json(quranPageCache.get(page));
  }

  try {
    const qRes = await fetch(
      `https://api.quran.com/api/v4/verses/by_page/${page}?words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number&per_page=50`,
      { signal: AbortSignal.timeout(10000) }
    );
    if (qRes.ok) {
      const qData = await qRes.json();
      if (Array.isArray(qData?.verses) && qData.verses.length > 0) {
        const payload = { source: 'qurancom', verses: qData.verses };
        quranPageCache.set(page, payload);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.json(payload);
      }
    }
  } catch {}

  try {
    const aRes = await fetch(`https://api.alquran.cloud/v1/page/${page}/quran-uthmani`, {
      signal: AbortSignal.timeout(10000),
    });
    if (aRes.ok) {
      const aData = await aRes.json();
      if (aData?.code === 200 && aData?.data) {
        const payload = { source: 'alqurancloud', data: aData.data };
        quranPageCache.set(page, payload);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.json(payload);
      }
    }
  } catch {}

  res.status(502).json({ error: 'Unable to fetch Quran page from upstream APIs.' });
});

// Register a new Teacher account
app.post('/api/auth/register', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName || '').trim();
    const academyName = String(req.body?.academyName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const phone = normalizePhone(req.body?.phone || '');
    const password = String(req.body?.password || '');

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (phone && phone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }
    const pwdCheck = validatePasswordStrength(password, { email, fullName });
    if (!pwdCheck.valid) {
      return res.status(400).json({ error: pwdCheck.error });
    }

    const existing = await db.get('SELECT id FROM teachers WHERE LOWER(email) = LOWER(?)', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }
    if (phone) {
      const existingPhone = await findTeacherByPhone(phone);
      if (existingPhone) {
        return res.status(409).json({ error: 'An account with this phone number already exists.' });
      }
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    await db.transaction(async (tx) => {
      await tx.run(
        `INSERT INTO teachers (id, full_name, academy_name, email, phone, password_hash, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, fullName, academyName, email, phone, passwordHash, now, now]
      );

      await tx.run(
        `INSERT INTO teacher_workspace (teacher_id, student_list_json, draft_state_json, updated_at)
         VALUES (?, ?, ?, ?)`,
        [id, JSON.stringify(DEFAULT_STUDENTS), JSON.stringify({}), now]
      );
    });

    const teacher = await db.get(
      'SELECT id, full_name, academy_name, email, phone, created_at, last_login_at FROM teachers WHERE id = ?',
      [id]
    );

    const token = signToken({
      sub: id,
      email,
      fullName: teacher.full_name,
      academyName: teacher.academy_name || '',
      phone: teacher.phone || '',
    });
    setSessionCookie(res, token);
    res.status(201).json({ token, teacher: formatTeacher(teacher) });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Failed to create teacher account.' });
  }
});

// Sign in as Teacher
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const wallKey = `login:${getClientIp(req)}:${email}`;
    const wall = checkRateWall(wallKey);
    if (wall.blocked) {
      res.setHeader('Retry-After', String(wall.retryAfterSec));
      const mins = Math.ceil(wall.retryAfterSec / 60);
      return res.status(429).json({
        error: `Security lock active after too many failed attempts. Try again in ${mins} minute(s).`,
      });
    }

    const teacher = await db.get('SELECT * FROM teachers WHERE LOWER(email) = LOWER(?)', [email]);
    if (!teacher) {
      recordRateFailure(wallKey);
      return res.status(401).json({
        error: 'No account found for this email. Please switch to "Create Account" to register.',
      });
    }
    if (!verifyPassword(password, teacher.password_hash)) {
      const fail = recordRateFailure(wallKey);
      if (fail.locked) {
        return res.status(429).json({
          error: 'Too many incorrect password attempts. Account sign-in temporarily locked for 15 minutes.',
        });
      }
      return res.status(401).json({
        error: `Incorrect password. ${fail.remaining} attempt(s) remaining before temporary security lock.`,
      });
    }

    clearRateWall(wallKey);
    const now = new Date().toISOString();
    if (needsPasswordRehash(teacher.password_hash)) {
      const upgradedHash = hashPassword(password);
      await db.run('UPDATE teachers SET password_hash = ?, last_login_at = ? WHERE id = ?', [
        upgradedHash,
        now,
        teacher.id,
      ]);
    } else {
      await db.run('UPDATE teachers SET last_login_at = ? WHERE id = ?', [now, teacher.id]);
    }

    const token = signToken({
      sub: teacher.id,
      email: teacher.email,
      fullName: teacher.full_name,
      academyName: teacher.academy_name || '',
      phone: teacher.phone || '',
    });
    setSessionCookie(res, token);
    res.json({
      token,
      teacher: formatTeacher({ ...teacher, last_login_at: now }),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

// Get current authenticated teacher (sliding token + cookie refresh)
app.get('/api/auth/me', requireAuth, (req, res) => {
  const refreshedToken = signToken({
    sub: req.teacher.id,
    email: req.teacher.email,
    fullName: req.teacher.full_name,
    academyName: req.teacher.academy_name || '',
    phone: req.teacher.phone || '',
  });
  setSessionCookie(res, refreshedToken);
  res.json({ token: refreshedToken, teacher: formatTeacher(req.teacher) });
});

// Explicit sign-out: clear HttpOnly session cookie
app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// Update teacher's recovery phone number
app.put('/api/auth/phone', requireAuth, async (req, res) => {
  try {
    const phone = normalizePhone(req.body?.phone || '');
    if (phone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }
    const existing = await findTeacherByPhone(phone);
    if (existing && existing.id !== req.teacher.id) {
      return res.status(409).json({ error: 'This phone number is already linked to another account.' });
    }
    await db.run('UPDATE teachers SET phone = ? WHERE id = ?', [phone, req.teacher.id]);
    res.json({ ok: true, phone });
  } catch (err) {
    console.error('Update phone error:', err);
    res.status(500).json({ error: 'Failed to update phone number.' });
  }
});

// Forgot Password Step 1: Send 6-digit OTP to registered phone number
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const rawPhone = String(req.body?.phone || '');
    const normalized = normalizePhone(rawPhone);
    if (normalized.replace(/\D/g, '').length < 7) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }

    const otpReqKey = `otp-req:${getClientIp(req)}:${normalized}`;
    const otpReqWall = checkRateWall(otpReqKey);
    if (otpReqWall.blocked) {
      res.setHeader('Retry-After', String(otpReqWall.retryAfterSec));
      return res.status(429).json({
        error: 'Too many OTP requests. Please wait a few minutes before requesting another code.',
      });
    }
    recordRateFailure(otpReqKey);

    const teacher = await findTeacherByPhone(normalized);
    if (!teacher) {
      return res.status(404).json({
        error: 'No teacher account found with this phone number.',
      });
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    const otpId = crypto.randomUUID();

    await db.run(
      `INSERT INTO password_reset_otps (id, teacher_id, phone, otp_hash, expires_at, used, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`,
      [otpId, teacher.id, teacher.phone, hashOtp(otp), expiresAt, now.toISOString()]
    );

    const smsSent = await sendSmsOtpIfConfigured(teacher.phone, otp);
    const maskedPhone = teacher.phone.replace(/.(?=.{4})/g, '*');

    res.json({
      ok: true,
      delivery: smsSent ? 'sms' : 'instant',
      maskedPhone,
      ...(smsSent ? {} : { demoOtp: otp }),
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Failed to send OTP. Please try again.' });
  }
});

// Forgot Password Step 2: Verify 6-digit OTP and issue short-lived reset token
app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const rawPhone = String(req.body?.phone || '');
    const otp = String(req.body?.otp || '').trim();
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ error: 'Please enter the 6-digit OTP.' });
    }

    const otpVerifyKey = `otp-verify:${getClientIp(req)}:${normalizePhone(rawPhone)}`;
    const otpWall = checkRateWall(otpVerifyKey);
    if (otpWall.blocked) {
      res.setHeader('Retry-After', String(otpWall.retryAfterSec));
      return res.status(429).json({
        error: 'Too many invalid OTP attempts. Please wait 15 minutes and request a new OTP.',
      });
    }

    const teacher = await findTeacherByPhone(rawPhone);
    if (!teacher) {
      recordRateFailure(otpVerifyKey);
      return res.status(404).json({ error: 'No account found for this phone number.' });
    }

    const latestOtp = await db.get(
      `SELECT * FROM password_reset_otps
       WHERE teacher_id = ? AND used = 0
       ORDER BY created_at DESC
       LIMIT 1`,
      [teacher.id]
    );

    if (!latestOtp) {
      return res.status(400).json({ error: 'No active OTP found. Please request a new OTP.' });
    }
    if (new Date(latestOtp.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'This OTP has expired. Please request a new OTP.' });
    }
    if (!timingSafeHexEqual(latestOtp.otp_hash, hashOtp(otp))) {
      const fail = recordRateFailure(otpVerifyKey);
      if (fail.locked) {
        await db.run('UPDATE password_reset_otps SET used = 1 WHERE id = ?', [latestOtp.id]);
        return res.status(429).json({
          error: 'Too many incorrect OTP attempts. This OTP has been invalidated for security.',
        });
      }
      return res.status(400).json({
        error: `Invalid OTP code. ${fail.remaining} attempt(s) remaining.`,
      });
    }
    clearRateWall(otpVerifyKey);

    const resetToken = signToken({
      sub: teacher.id,
      purpose: 'password-reset',
      otpId: latestOtp.id,
    });

    res.json({ ok: true, resetToken });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ error: 'Failed to verify OTP.' });
  }
});

// Forgot Password Step 3: Reset password using verified reset token
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const resetToken = String(req.body?.resetToken || '');
    const newPassword = String(req.body?.newPassword || '');
    const pwdCheck = validatePasswordStrength(newPassword);
    if (!pwdCheck.valid) {
      return res.status(400).json({ error: pwdCheck.error });
    }

    const decoded = verifyToken(resetToken);
    if (!decoded || decoded.purpose !== 'password-reset' || !decoded.sub || !decoded.otpId) {
      return res.status(401).json({ error: 'Reset session expired. Please verify OTP again.' });
    }

    const otpRow = await db.get(
      'SELECT * FROM password_reset_otps WHERE id = ? AND teacher_id = ? AND used = 0',
      [decoded.otpId, decoded.sub]
    );
    if (!otpRow) {
      return res.status(400).json({ error: 'This reset link was already used. Please request a new OTP.' });
    }

    const newHash = hashPassword(newPassword);
    await db.transaction(async (tx) => {
      await tx.run('UPDATE teachers SET password_hash = ? WHERE id = ?', [newHash, decoded.sub]);
      await tx.run('UPDATE password_reset_otps SET used = 1 WHERE id = ?', [decoded.otpId]);
    });

    res.json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

// Load teacher's private workspace (students, live draft state, saved sessions)
app.get('/api/workspace', requireAuth, async (req, res) => {
  try {
    let workspace = await db.get(
      'SELECT student_list_json, draft_state_json, updated_at FROM teacher_workspace WHERE teacher_id = ?',
      [req.teacher.id]
    );

    if (!workspace) {
      const now = new Date().toISOString();
      await db.run(
        `INSERT INTO teacher_workspace (teacher_id, student_list_json, draft_state_json, updated_at)
         VALUES (?, ?, ?, ?)`,
        [req.teacher.id, JSON.stringify(DEFAULT_STUDENTS), JSON.stringify({}), now]
      );
      workspace = {
        student_list_json: JSON.stringify(DEFAULT_STUDENTS),
        draft_state_json: '{}',
        updated_at: now,
      };
    }

    const sessionRows = await db.all(
      `SELECT payload_json FROM marking_sessions
       WHERE teacher_id = ?
       ORDER BY updated_at DESC
       LIMIT 200`,
      [req.teacher.id]
    );

    const savedSessions = sessionRows
      .map((r) => {
        try {
          return JSON.parse(r.payload_json);
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    res.json({
      studentList: JSON.parse(workspace.student_list_json),
      draftState: JSON.parse(workspace.draft_state_json || '{}'),
      savedSessions,
      updatedAt: workspace.updated_at,
    });
  } catch (err) {
    console.error('Load workspace error:', err);
    res.status(500).json({ error: 'Failed to load workspace data.' });
  }
});

// Save student roster
app.put('/api/workspace/students', requireAuth, async (req, res) => {
  try {
    const studentList = Array.isArray(req.body?.studentList) ? req.body.studentList : null;
    if (!studentList) {
      return res.status(400).json({ error: 'Invalid studentList payload.' });
    }
    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO teacher_workspace (teacher_id, student_list_json, draft_state_json, updated_at)
       VALUES (?, ?, '{}', ?)
       ON CONFLICT(teacher_id) DO UPDATE SET
         student_list_json = excluded.student_list_json,
         updated_at = excluded.updated_at`,
      [req.teacher.id, JSON.stringify(studentList), now]
    );

    res.json({ ok: true, updatedAt: now });
  } catch (err) {
    console.error('Save students error:', err);
    res.status(500).json({ error: 'Failed to save student roster.' });
  }
});

// Auto-save live marking draft state
app.put('/api/workspace/draft', requireAuth, async (req, res) => {
  try {
    const draftState = req.body?.draftState;
    if (!draftState || typeof draftState !== 'object') {
      return res.status(400).json({ error: 'Invalid draftState payload.' });
    }
    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO teacher_workspace (teacher_id, student_list_json, draft_state_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(teacher_id) DO UPDATE SET
         draft_state_json = excluded.draft_state_json,
         updated_at = excluded.updated_at`,
      [req.teacher.id, JSON.stringify(DEFAULT_STUDENTS), JSON.stringify(draftState), now]
    );

    res.json({ ok: true, updatedAt: now });
  } catch (err) {
    console.error('Save draft error:', err);
    res.status(500).json({ error: 'Failed to auto-save marking state.' });
  }
});

// Save or update a completed marking session
app.post('/api/sessions', requireAuth, async (req, res) => {
  try {
    const session = req.body?.session;
    if (!session || !session.id) {
      return res.status(400).json({ error: 'Invalid session payload.' });
    }

    const now = new Date().toISOString();
    await db.run(
      `INSERT INTO marking_sessions (
         id, teacher_id, student_name, session_date, marking_mode,
         selected_juz, selected_surah, current_page, payload_json, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         student_name = excluded.student_name,
         session_date = excluded.session_date,
         marking_mode = excluded.marking_mode,
         selected_juz = excluded.selected_juz,
         selected_surah = excluded.selected_surah,
         current_page = excluded.current_page,
         payload_json = excluded.payload_json,
         updated_at = excluded.updated_at
       WHERE marking_sessions.teacher_id = excluded.teacher_id`,
      [
        String(session.id),
        req.teacher.id,
        String(session.studentName || ''),
        String(session.sessionDate || ''),
        String(session.markingMode || 'Tasmee'),
        Number(session.selectedJuz || 1),
        Number(session.selectedSurah || 1),
        Number(session.currentPage || 1),
        JSON.stringify(session),
        now,
        now,
      ]
    );

    res.json({ ok: true, updatedAt: now });
  } catch (err) {
    console.error('Save session error:', err);
    res.status(500).json({ error: 'Failed to save marking session.' });
  }
});

// Delete a saved marking session
app.delete('/api/sessions/:id', requireAuth, async (req, res) => {
  try {
    const sessionId = String(req.params.id || '');
    await db.run('DELETE FROM marking_sessions WHERE id = ? AND teacher_id = ?', [
      sessionId,
      req.teacher.id,
    ]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete session error:', err);
    res.status(500).json({ error: 'Failed to delete session.' });
  }
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(
    express.static(DIST_DIR, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    })
  );
  app.get('/{*splat}', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const HOST = process.env.HOST || '0.0.0.0';

initDb()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`\n  Tarteel Desk Server running at http://${HOST}:${PORT}`);
      console.log(`  Database Mode: ${DB_MODE} (${DB_PATH})\n`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
