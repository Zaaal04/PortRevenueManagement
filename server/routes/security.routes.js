const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { query } = require('../config/db');
const { hashPassword } = require('../services/auth.service');

// All security routes require authentication
router.use(authMiddleware);

// ──────────────────────────────────────────────────────────────────────────────
// POST /api/security/update-credentials
// Allow any authenticated user to change their own password / PIN.
// ──────────────────────────────────────────────────────────────────────────────
router.post('/update-credentials', async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body;
    const { username, role } = req.user;

    // Validation
    if (!newPassword || !confirmPassword) {
      return res.status(400).json({ error: 'Both newPassword and confirmPassword are required.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }

    if (role === 'Admin') {
      const hashed = hashPassword(newPassword);
      await query('UPDATE users SET password_hash = $1 WHERE username = $2;', [hashed, username]);
      return res.json({ success: true });
    }

    if (role === 'Agent' || role === 'VCN') {
      // PINs are stored as plain text
      await query('UPDATE access_control SET pin = $1 WHERE entity_name = $2;', [
        newPassword,
        username,
      ]);
      return res.json({ success: true });
    }

    return res.status(400).json({ error: 'Unknown user role.' });
  } catch (err) {
    console.error('update-credentials error:', err);
    return res.status(500).json({ error: 'Failed to update credentials.' });
  }
});

module.exports = router;
