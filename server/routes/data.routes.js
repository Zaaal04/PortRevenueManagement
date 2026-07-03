const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { getDatasetTables } = require('../config/db');
const {
  getFilteredData,
  getKPIs,
  getVesselMix,
  getCommoditySplit,
  getMonthlyTrend,
  searchLedger,
} = require('../services/query.service');

// All data routes require authentication
router.use(authMiddleware);

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/data/datasets
// List all ingested dataset table names.
// ──────────────────────────────────────────────────────────────────────────────
router.get('/datasets', async (req, res) => {
  try {
    const datasets = await getDatasetTables();
    return res.json({ datasets });
  } catch (err) {
    console.error('datasets error:', err);
    return res.status(500).json({ error: 'Failed to retrieve datasets.' });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/data/:dataset
// Return full RLS-filtered rows for a dataset, with optional drill / search filters.
// ──────────────────────────────────────────────────────────────────────────────
router.get('/:dataset', async (req, res) => {
  try {
    const { dataset } = req.params;
    const { vesselType, commodityGroup, search } = req.query;

    if (search) {
      const rows = await searchLedger(dataset, req.user, search, vesselType, commodityGroup);
      return res.json({ data: rows });
    }

    const rows = await getFilteredData(dataset, req.user, { vesselType, commodityGroup });
    return res.json({ data: rows });
  } catch (err) {
    console.error('get dataset error:', err);
    return res.status(500).json({ error: 'Failed to retrieve data.' });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/data/:dataset/kpis
// ──────────────────────────────────────────────────────────────────────────────
router.get('/:dataset/kpis', async (req, res) => {
  try {
    const { dataset } = req.params;
    const { vesselType, commodityGroup } = req.query;
    const kpis = await getKPIs(dataset, req.user, { vesselType, commodityGroup });
    return res.json(kpis);
  } catch (err) {
    console.error('kpis error:', err);
    return res.status(500).json({ error: 'Failed to retrieve KPIs.' });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/data/:dataset/vessel-mix
// ──────────────────────────────────────────────────────────────────────────────
router.get('/:dataset/vessel-mix', async (req, res) => {
  try {
    const { dataset } = req.params;
    const data = await getVesselMix(dataset, req.user);
    return res.json({ data });
  } catch (err) {
    console.error('vessel-mix error:', err);
    return res.status(500).json({ error: 'Failed to retrieve vessel mix.' });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/data/:dataset/commodity-split
// ──────────────────────────────────────────────────────────────────────────────
router.get('/:dataset/commodity-split', async (req, res) => {
  try {
    const { dataset } = req.params;
    const { vesselType } = req.query;
    const data = await getCommoditySplit(dataset, req.user, vesselType);
    return res.json({ data });
  } catch (err) {
    console.error('commodity-split error:', err);
    return res.status(500).json({ error: 'Failed to retrieve commodity split.' });
  }
});

// ──────────────────────────────────────────────────────────────────────────────
// GET /api/data/:dataset/monthly-trend
// ──────────────────────────────────────────────────────────────────────────────
router.get('/:dataset/monthly-trend', async (req, res) => {
  try {
    const { dataset } = req.params;
    const { vesselType, commodityGroup } = req.query;
    const data = await getMonthlyTrend(dataset, req.user, vesselType, commodityGroup);
    return res.json({ data });
  } catch (err) {
    console.error('monthly-trend error:', err);
    return res.status(500).json({ error: 'Failed to retrieve monthly trend.' });
  }
});

module.exports = router;
