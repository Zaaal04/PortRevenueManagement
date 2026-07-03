const express = require('express');
const router = express.Router();
const { authMiddleware, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { query } = require('../config/db');
const { processExcelFile } = require('../services/ingestion.service');

// All admin routes require authentication + Admin role
router.use(authMiddleware);
router.use(adminOnly);

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/admin/ingest
// Upload and ingest a single new dataset file.
// ──────────────────────────────────────────────────────────────────────────────
router.post('/ingest', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    let { label } = req.body;

    if (!file) {
      return res.status(400).json({ error: 'An Excel file must be uploaded.' });
    }

    if (!label) {
      label = file.originalname.replace(/\.xlsx$/i, '');
    }

    // Sanitize label → valid table name
    const tableName = label.replace(/[^a-zA-Z0-9_]/g, '_');

    const result = await processExcelFile(file.path, tableName, false, null);

    if (!result.success) {
      return res.status(500).json({ error: result.error });
    }

    return res.json({ success: true, rowCount: result.rowCount });
  } catch (err) {
    console.error('admin ingest error:', err);
    return res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/admin/access-log
// Return all access control entries (entity names, roles, PINs).
// ──────────────────────────────────────────────────────────────────────────────
router.get('/access-log', async (req, res) => {
  try {
    const result = await query(`
      SELECT
        entity_name AS "User/VCN",
        role        AS "Type",
        pin         AS "Current PIN"
      FROM access_control
      ORDER BY role, entity_name;
    `);
    return res.json({ data: result.rows });
  } catch (err) {
    console.error('access-log error:', err);
    return res.status(500).json({ error: 'Failed to retrieve access log.' });
  }
});

module.exports = router;
