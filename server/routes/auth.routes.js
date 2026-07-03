const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { authMiddleware } = require('../middleware/auth');
const { query, initDatabase } = require('../config/db');
const { hashPassword, generateToken } = require('../services/auth.service');
const { processExcelFile } = require('../services/ingestion.service');

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/auth/check-init
// Check whether the system has been initialized (at least one admin user exists).
// ──────────────────────────────────────────────────────────────────────────────
router.get('/check-init', async (req, res) => {
  try {
    // Check if the users table exists and has at least one row
    const tableCheck = await query(`
      SELECT EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'users'
      ) AS "exists";
    `);

    if (!tableCheck.rows[0].exists) {
      return res.json({ initialized: false });
    }

    const userCount = await query('SELECT COUNT(*) AS cnt FROM users;');
    const initialized = parseInt(userCount.rows[0].cnt, 10) > 0;
    return res.json({ initialized });
  } catch (err) {
    console.error('check-init error:', err);
    return res.json({ initialized: false });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/auth/initialize
// First-time setup: upload datasets + set admin password.
// ──────────────────────────────────────────────────────────────────────────────
router.post('/initialize', upload.array('files'), async (req, res) => {
  try {
    await initDatabase();
    const { adminPassword, labels } = req.body;
    const files = req.files;

    if (!adminPassword) {
      return res.status(400).json({ error: 'Admin password is required.' });
    }
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'At least one Excel file must be uploaded.' });
    }

    let datasetLabels = [];
    if (labels) {
      try {
        datasetLabels = JSON.parse(labels);
      } catch (_) {
        datasetLabels = [];
      }
    }

    let processedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Determine table name from labels or fallback to sanitized original filename
      let tableName =
        datasetLabels[i] ||
        file.originalname.replace(/\.xlsx$/i, '').replace(/[^a-zA-Z0-9_]/g, '_');

      // Sanitize table name
      tableName = tableName.replace(/[^a-zA-Z0-9_]/g, '_');

      const isFirst = i === 0;
      const result = await processExcelFile(
        file.path,
        tableName,
        isFirst,
        isFirst ? adminPassword : null
      );

      if (!result.success) {
        return res.status(500).json({ error: `Failed to process file ${file.originalname}: ${result.error}` });
      }
      processedCount++;
    }

    return res.json({ success: true, datasetsProcessed: processedCount });
  } catch (err) {
    console.error('Initialize error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/auth/login
// Authenticate a user and return a JWT.
// ──────────────────────────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { level, username, password } = req.body;

    if (!level || !username || !password) {
      return res.status(400).json({ error: 'level, username, and password are required.' });
    }

    if (level === 'Admin') {
      const result = await query(
        'SELECT password_hash, role FROM users WHERE username = $1;',
        [username]
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = result.rows[0];
      const hashed = hashPassword(password);
      if (hashed !== user.password_hash) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = generateToken({ username, role: user.role });
      return res.json({ token, user: { username, role: user.role } });
    }

    if (level === 'Agent/Party') {
      const result = await query(
        'SELECT pin, role FROM access_control WHERE entity_name = $1 AND role = $2;',
        [username, 'Agent']
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const record = result.rows[0];
      if (password !== record.pin) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = generateToken({ username, role: 'Agent' });
      return res.json({ token, user: { username, role: 'Agent' } });
    }

    if (level === 'Single Invoice') {
      const result = await query(
        'SELECT pin, role FROM access_control WHERE entity_name = $1 AND role = $2;',
        [username, 'VCN']
      );
      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const record = result.rows[0];
      if (password !== record.pin) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = generateToken({ username, role: 'VCN' });
      return res.json({ token, user: { username, role: 'VCN' } });
    }

    return res.status(400).json({ error: `Unknown login level: ${level}` });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/auth/login-options/:level
// Return the list of selectable usernames / entity names for a login level.
// ──────────────────────────────────────────────────────────────────────────────
router.get('/login-options/:l1/:l2?', async (req, res) => {
  try {
    let level = req.params.l1;
    if (req.params.l2) {
      level = `${req.params.l1}/${req.params.l2}`;
    }

    if (level === 'Admin') {
      const result = await query(
        "SELECT DISTINCT username FROM users WHERE role = 'Admin' ORDER BY username;"
      );
      return res.json({ options: result.rows.map((r) => r.username) });
    }

    if (level === 'Agent/Party') {
      const result = await query(
        "SELECT DISTINCT entity_name FROM access_control WHERE role = 'Agent' ORDER BY entity_name;"
      );
      return res.json({ options: result.rows.map((r) => r.entity_name) });
    }

    if (level === 'Single Invoice') {
      const result = await query(
        "SELECT DISTINCT entity_name FROM access_control WHERE role = 'VCN' ORDER BY entity_name;"
      );
      return res.json({ options: result.rows.map((r) => r.entity_name) });
    }

    return res.json({ options: [] });
  } catch (err) {
    console.error('login-options error:', err);
    return res.json({ options: [] });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/auth/me  (protected)
// Return the currently authenticated user from the JWT.
// ──────────────────────────────────────────────────────────────────────────────
router.get('/me', authMiddleware, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
