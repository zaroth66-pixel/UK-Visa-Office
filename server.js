// server.js — Main entry point
require('dotenv').config();
const express  = require('express');
const cors     = require('cors');
const path     = require('path');
const db       = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ─── Health check — respond immediately, before DB is ready ──────────────────
app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date() }));

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/applications', require('./routes/applications'));
app.use('/api/admin',        require('./routes/admin'));

// ─── Status check page ───────────────────────────────────────────────────────
app.get('/check', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'check.html'));
});

// ─── Catch-all → serve frontend ──────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Global error handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── Start server FIRST, then connect DB ─────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 UK Visa Portal running on port ${PORT}`);
  console.log(`   Environment : ${process.env.NODE_ENV || 'development'}`);
  console.log(`   Status check : /check`);
});

// Connect DB after server is already listening
db.bootstrap()
  .then(() => console.log('✅ Database connected and schema ready'))
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
    console.error('   Check DATABASE_URL in Railway Variables');
  });
