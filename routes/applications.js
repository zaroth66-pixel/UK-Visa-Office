// routes/applications.js
const express  = require('express');
const multer   = require('multer');
const { v4: uuidv4 } = require('uuid');
const db       = require('../db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Multer — store uploads in memory as Buffer, then convert to base64
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (parseInt(process.env.MAX_FILE_MB) || 10) * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg','image/png','image/webp','application/pdf'];
    cb(null, allowed.includes(file.mimetype));
  },
});

// ─── Helper: file buffer → base64 data URI ───────────────────────────────────
function toDataUri(file) {
  if (!file) return null;
  return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
}

// ─── POST /api/applications ── Submit new application ───────────────────────
router.post(
  '/',
  upload.fields([
    { name: 'photo',    maxCount: 1 },
    { name: 'passport', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const b = req.body;
      const id = 'UKVI-' + uuidv4().split('-')[0].toUpperCase() + '-' + uuidv4().split('-')[1].toUpperCase().slice(0,4);

      const photoData    = toDataUri(req.files?.photo?.[0]);
      const passportData = toDataUri(req.files?.passport?.[0]);

      const fullName = [b.p_fn, b.p_mn, b.p_ln].filter(Boolean).join(' ');
      const waFull   = '+' + (b.wa_cc || '44') + (b.wa_num || '').replace(/\s/g,'');

      await db.query(`
        INSERT INTO applications (
          id, first_name, last_name, email,
          wa_country_code, wa_number, wa_full,
          full_name, middle_name, dob, gender, nationality,
          marital_status, occupation, home_address,
          passport_no, passport_expiry, passport_issue,
          visa_type, port_of_entry, arrival_date, departure_date,
          purpose, accommodation, monthly_income,
          refused_before, emergency_contact,
          photo_data, passport_data
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,
          $16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29
        )
      `, [
        id, b.r_fname, b.r_lname, b.r_email,
        b.wa_cc||'44', (b.wa_num||'').replace(/\s/g,''), waFull,
        fullName, b.p_mn||'', b.p_dob, b.p_gen, b.p_nat,
        b.p_marital||'', b.p_job||'', b.p_addr,
        b.p_pno, b.p_pexp, b.p_piss,
        b.t_type, b.t_port||'', b.t_arr, b.t_dep,
        b.t_purpose, b.t_hotel||'', b.t_income||'',
        b.t_refused||'No', b.t_emergency||'',
        photoData, passportData,
      ]);

      res.json({ success: true, id });
    } catch (err) {
      console.error('Submit error:', err);
      res.status(500).json({ error: 'Failed to submit application' });
    }
  }
);

// ─── GET /api/applications/status/:id ── Public status check ────────────────
router.get('/status/:id', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, full_name, first_name, last_name, visa_type,
              nationality, arrival_date, departure_date,
              status, submitted_at, decided_at, photo_data
       FROM applications WHERE id = $1`,
      [req.params.id.toUpperCase()]
    );
    if (!result.rows.length)
      return res.status(404).json({ error: 'No application found with that reference number.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to check status' });
  }
});

// ─── GET /api/applications ── List all (admin) ───────────────────────────────
router.get('/', requireAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    const where = status && status !== 'all' ? `WHERE status = $1` : '';
    const params = status && status !== 'all' ? [status] : [];
    const result = await db.query(
      `SELECT * FROM applications ${where} ORDER BY submitted_at DESC`,
      params
    );
    res.json({ applications: result.rows });
  } catch (err) {
    console.error('List error:', err);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// ─── GET /api/applications/stats ── Stats (admin) ────────────────────────────
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status='pending')  AS pending,
        COUNT(*) FILTER (WHERE status='approved') AS approved,
        COUNT(*) FILTER (WHERE status='rejected') AS rejected
      FROM applications
    `);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// ─── GET /api/applications/:id ── Single application (admin) ─────────────────
router.get('/:id', requireAdmin, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM applications WHERE id = $1',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch application' });
  }
});

// ─── PATCH /api/applications/:id/decide ── Approve / Reject (admin) ──────────
router.patch('/:id/decide', requireAdmin, async (req, res) => {
  try {
    const { decision, note } = req.body;
    if (!['approved','rejected'].includes(decision))
      return res.status(400).json({ error: 'Invalid decision' });

    const result = await db.query(`
      UPDATE applications
      SET status = $1, decided_at = NOW(), decision_note = $2
      WHERE id = $3
      RETURNING *
    `, [decision, note||'', req.params.id]);

    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json({ success: true, application: result.rows[0] });
  } catch (err) {
    console.error('Decide error:', err);
    res.status(500).json({ error: 'Failed to update application' });
  }
});

// ─── PATCH /api/applications/:id/reset ── Reset to pending (admin) ──────────
router.patch('/:id/reset', requireAdmin, async (req, res) => {
  try {
    await db.query(
      `UPDATE applications SET status='pending', decided_at=NULL, decision_note=NULL WHERE id=$1`,
      [req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reset' });
  }
});

// ─── DELETE /api/applications/:id ── Delete (admin) ─────────────────────────
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM applications WHERE id=$1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

module.exports = router;
