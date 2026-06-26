// db/index.js — PostgreSQL connection + schema bootstrap
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});

// ── Query helper ──────────────────────────────────────────────────────────────
const query = (text, params) => pool.query(text, params);

// ── Bootstrap schema ─────────────────────────────────────────────────────────
const bootstrap = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS applications (
      id               TEXT PRIMARY KEY,
      -- account
      first_name       TEXT NOT NULL,
      last_name        TEXT NOT NULL,
      email            TEXT NOT NULL,
      wa_country_code  TEXT NOT NULL DEFAULT '44',
      wa_number        TEXT NOT NULL,
      wa_full          TEXT NOT NULL,
      -- personal
      full_name        TEXT,
      middle_name      TEXT,
      dob              TEXT,
      gender           TEXT,
      nationality      TEXT,
      marital_status   TEXT,
      occupation       TEXT,
      home_address     TEXT,
      passport_no      TEXT,
      passport_expiry  TEXT,
      passport_issue   TEXT,
      -- travel
      visa_type        TEXT,
      port_of_entry    TEXT,
      arrival_date     TEXT,
      departure_date   TEXT,
      purpose          TEXT,
      accommodation    TEXT,
      monthly_income   TEXT,
      refused_before   TEXT DEFAULT 'No',
      emergency_contact TEXT,
      -- files (stored as base64 text — fine for Railway)
      photo_data       TEXT,
      passport_data    TEXT,
      -- meta
      status           TEXT NOT NULL DEFAULT 'pending',
      submitted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      decided_at       TIMESTAMPTZ,
      decision_note    TEXT,
      created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS admin_settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    -- Insert default admin settings if not present
    INSERT INTO admin_settings (key, value)
    VALUES
      ('admin_wa', ''),
      ('admin_pw_hash', '')
    ON CONFLICT (key) DO NOTHING;
  `);

  console.log('✅ Database schema ready');
};

module.exports = { query, pool, bootstrap };
