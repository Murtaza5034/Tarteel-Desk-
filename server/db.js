import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');

const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const DB_MODE = DATABASE_URL ? 'postgres' : 'local-sqlite';
const DB_PATH = DATABASE_URL ? 'postgresql (DATABASE_URL)' : path.join(DATA_DIR, 'hifz.db');

let sqliteDb = null;
let pgPool = null;

if (DATABASE_URL) {
  pgPool = new pg.Pool({
    connectionString: DATABASE_URL,
    ssl: DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1')
      ? false
      : { rejectUnauthorized: false },
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });
} else {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  sqliteDb = new DatabaseSync(DB_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA synchronous = NORMAL;');
}

function toPgPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

function createPgClientAdapter(client) {
  return {
    async get(sql, params = []) {
      const res = await client.query(toPgPlaceholders(sql), params);
      return res.rows[0];
    },
    async all(sql, params = []) {
      const res = await client.query(toPgPlaceholders(sql), params);
      return res.rows;
    },
    async run(sql, params = []) {
      return client.query(toPgPlaceholders(sql), params);
    },
  };
}

const db = {
  async get(sql, params = []) {
    if (pgPool) {
      const res = await pgPool.query(toPgPlaceholders(sql), params);
      return res.rows[0];
    }
    return sqliteDb.prepare(sql).get(...params);
  },

  async all(sql, params = []) {
    if (pgPool) {
      const res = await pgPool.query(toPgPlaceholders(sql), params);
      return res.rows;
    }
    return sqliteDb.prepare(sql).all(...params);
  },

  async run(sql, params = []) {
    if (pgPool) {
      return pgPool.query(toPgPlaceholders(sql), params);
    }
    return sqliteDb.prepare(sql).run(...params);
  },

  async transaction(fn) {
    if (pgPool) {
      const client = await pgPool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(createPgClientAdapter(client));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    }

    sqliteDb.exec('BEGIN');
    try {
      const result = await fn(db);
      sqliteDb.exec('COMMIT');
      return result;
    } catch (err) {
      try {
        sqliteDb.exec('ROLLBACK');
      } catch {}
      throw err;
    }
  },
};

async function initDb() {
  if (pgPool) {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS teachers (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        academy_name TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL UNIQUE,
        phone TEXT NOT NULL DEFAULT '',
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_login_at TEXT
      );

      ALTER TABLE teachers ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';

      CREATE INDEX IF NOT EXISTS idx_teachers_email_lower
        ON teachers (LOWER(email));

      CREATE INDEX IF NOT EXISTS idx_teachers_phone
        ON teachers (phone);

      CREATE TABLE IF NOT EXISTS password_reset_otps (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        phone TEXT NOT NULL,
        otp_hash TEXT NOT NULL,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS teacher_workspace (
        teacher_id TEXT PRIMARY KEY REFERENCES teachers(id) ON DELETE CASCADE,
        student_list_json TEXT NOT NULL,
        draft_state_json TEXT NOT NULL DEFAULT '{}',
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS marking_sessions (
        id TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
        student_name TEXT NOT NULL,
        session_date TEXT NOT NULL,
        marking_mode TEXT NOT NULL,
        selected_juz INTEGER NOT NULL DEFAULT 1,
        selected_surah INTEGER NOT NULL DEFAULT 1,
        current_page INTEGER NOT NULL DEFAULT 1,
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_marking_sessions_teacher
        ON marking_sessions(teacher_id, updated_at DESC);
    `);
    return;
  }

  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS teachers (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      academy_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS password_reset_otps (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      phone TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS teacher_workspace (
      teacher_id TEXT PRIMARY KEY REFERENCES teachers(id) ON DELETE CASCADE,
      student_list_json TEXT NOT NULL,
      draft_state_json TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS marking_sessions (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_name TEXT NOT NULL,
      session_date TEXT NOT NULL,
      marking_mode TEXT NOT NULL,
      selected_juz INTEGER NOT NULL DEFAULT 1,
      selected_surah INTEGER NOT NULL DEFAULT 1,
      current_page INTEGER NOT NULL DEFAULT 1,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_marking_sessions_teacher
      ON marking_sessions(teacher_id, updated_at DESC);
  `);

  const cols = sqliteDb.prepare('PRAGMA table_info(teachers)').all();
  if (!cols.some((c) => c.name === 'phone')) {
    sqliteDb.exec("ALTER TABLE teachers ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
  }
}

export { db, initDb, DATA_DIR, DB_PATH, DB_MODE };
