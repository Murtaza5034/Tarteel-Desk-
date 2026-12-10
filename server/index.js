import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { db, initDb, DB_PATH, DB_MODE } from './db.js';
import { hashPassword, verifyPassword, signToken, requireAuth } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);

const DEFAULT_STUDENTS = [];

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

function formatTeacher(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    academyName: row.academy_name || '',
    email: row.email,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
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

// Register a new Teacher account
app.post('/api/auth/register', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName || '').trim();
    const academyName = String(req.body?.academyName || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = await db.get('SELECT id FROM teachers WHERE LOWER(email) = LOWER(?)', [email]);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    await db.transaction(async (tx) => {
      await tx.run(
        `INSERT INTO teachers (id, full_name, academy_name, email, password_hash, created_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, fullName, academyName, email, passwordHash, now, now]
      );

      await tx.run(
        `INSERT INTO teacher_workspace (teacher_id, student_list_json, draft_state_json, updated_at)
         VALUES (?, ?, ?, ?)`,
        [id, JSON.stringify(DEFAULT_STUDENTS), JSON.stringify({}), now]
      );
    });

    const teacher = await db.get(
      'SELECT id, full_name, academy_name, email, created_at, last_login_at FROM teachers WHERE id = ?',
      [id]
    );

    const token = signToken({ sub: id, email });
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

    const teacher = await db.get('SELECT * FROM teachers WHERE LOWER(email) = LOWER(?)', [email]);
    if (!teacher) {
      return res.status(401).json({
        error: 'No account found for this email. Please switch to "Create Account" to register.',
      });
    }
    if (!verifyPassword(password, teacher.password_hash)) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    const now = new Date().toISOString();
    await db.run('UPDATE teachers SET last_login_at = ? WHERE id = ?', [now, teacher.id]);

    const token = signToken({ sub: teacher.id, email: teacher.email });
    res.json({
      token,
      teacher: formatTeacher({ ...teacher, last_login_at: now }),
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Failed to sign in.' });
  }
});

// Get current authenticated teacher
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ teacher: formatTeacher(req.teacher) });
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
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (_req, res) => {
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
