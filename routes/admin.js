// routes/admin.js
const express  = require('express');
const bcrypt   = require('bcryptjs');
const db       = require('../db');
const { signToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// ─── POST /api/admin/login ────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Check username
    const envUser = process.env.ADMIN_USERNAME || 'admin';
    if (username !== envUser)
      return res.status(401).json({ error: 'Invalid credentials' });

    // Check password — first try DB hash, fall back to env plain-text
    const settingRow = await db.query(
      `SELECT value FROM admin_settings WHERE key='admin_pw_hash'`
    );
    const hashInDb = settingRow.rows[0]?.value || '';

    let valid = false;
    if (hashInDb && hashInDb.startsWith('$2')) {
      valid = await bcrypt.compare(password, hashInDb);
    } else {
      // First login — compare against env ADMIN_PASSWORD
      const envPw = process.env.ADMIN_PASSWORD || 'admin123';
      valid = (password === envPw);
      if (valid) {
        // Auto-hash and store on first successful login
        const hash = await bcrypt.hash(password, 10);
        await db.query(
          `UPDATE admin_settings SET value=$1 WHERE key='admin_pw_hash'`,
          [hash]
        );
      }
    }

    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken();
    res.json({ success: true, token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ─── POST /api/admin/change-password ─────────────────────────────────────────
router.post('/change-password', requireAdmin, async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ error: 'Password too short (min 6)' });

    const hash = await bcrypt.hash(newPassword, 10);
    await db.query(
      `UPDATE admin_settings SET value=$1 WHERE key='admin_pw_hash'`,
      [hash]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// ─── GET /api/admin/settings ──────────────────────────────────────────────────
router.get('/settings', requireAdmin, async (req, res) => {
  try {
    const result = await db.query(`SELECT key, value FROM admin_settings`);
    const settings = {};
    result.rows.forEach(r => {
      if (r.key !== 'admin_pw_hash') settings[r.key] = r.value;
    });
    res.json(settings);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// ─── POST /api/admin/settings ─────────────────────────────────────────────────
router.post('/settings', requireAdmin, async (req, res) => {
  try {
    const { key, value } = req.body;
    if (!key || key === 'admin_pw_hash')
      return res.status(400).json({ error: 'Invalid key' });

    await db.query(
      `INSERT INTO admin_settings (key,value) VALUES ($1,$2)
       ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value`,
      [key, value]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save setting' });
  }
});

module.exports = router;
