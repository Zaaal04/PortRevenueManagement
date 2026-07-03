const { query } = require('../config/db');

/**
 * Build a Row-Level-Security WHERE clause based on the user's role.
 *
 * @param {object} user - { username, role }
 * @param {number} paramOffset - Starting parameter index (1-based).
 * @returns {{ clause: string, params: any[] }}
 */
function buildRLSClause(user, paramOffset = 1) {
  if (user.role === 'Agent') {
    return { clause: `"Party Name" = $${paramOffset}`, params: [user.username] };
  }
  if (user.role === 'VCN') {
    return { clause: `"VCN" = $${paramOffset}`, params: [user.username] };
  }
  // Admin – no restriction
  return { clause: '', params: [] };
}

/**
 * Combine RLS clause with additional optional filter conditions.
 *
 * @param {object} user
 * @param {object} filters - { vesselType?, commodityGroup?, search? }
 * @returns {{ whereSQL: string, params: any[] }}
 */
function buildFullWhere(user, filters = {}) {
  const conditions = [];
  const params = [];
  let idx = 1;

  // RLS
  const rls = buildRLSClause(user, idx);
  if (rls.clause) {
    conditions.push(rls.clause);
    params.push(...rls.params);
    idx += rls.params.length;
  }

  // Drill filters
  if (filters.vesselType) {
    conditions.push(`"Vessel Type" = $${idx}`);
    params.push(filters.vesselType);
    idx++;
  }

  if (filters.commodityGroup) {
    conditions.push(`"Commodity Group" = $${idx}`);
    params.push(filters.commodityGroup);
    idx++;
  }

  // Text search
  if (filters.search) {
    const likeTerm = `%${filters.search}%`;
    conditions.push(
      `("VCN" ILIKE $${idx} OR "Vessel Name" ILIKE $${idx + 1} OR "Party Name" ILIKE $${idx + 2})`
    );
    params.push(likeTerm, likeTerm, likeTerm);
    idx += 3;
  }

  const whereSQL = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  return { whereSQL, params };
}

// ─────────────────────────── Public API ──────────────────────────────────────

/**
 * Return all rows from a dataset table, respecting RLS.
 */
async function getFilteredData(tableName, user, filters = {}) {
  const { whereSQL, params } = buildFullWhere(user, filters);
  const sql = `SELECT * FROM "${tableName}" ${whereSQL} ORDER BY "Invoice Date" DESC NULLS LAST;`;
  const result = await query(sql, params);
  return result.rows;
}

/**
 * Return aggregate KPI metrics.
 */
async function getKPIs(tableName, user, filters = {}) {
  const { whereSQL, params } = buildFullWhere(user, filters);
  const sql = `
    SELECT
      COALESCE(SUM("Revenue"), 0)              AS "totalRevenue",
      COUNT(DISTINCT "Vessel Name")             AS "uniqueVessels",
      COUNT(*)                                  AS "billableItems"
    FROM "${tableName}"
    ${whereSQL};
  `;
  const result = await query(sql, params);
  const row = result.rows[0];
  return {
    totalRevenue: parseFloat(row.totalRevenue) || 0,
    uniqueVessels: parseInt(row.uniqueVessels, 10) || 0,
    billableItems: parseInt(row.billableItems, 10) || 0,
  };
}

/**
 * Revenue breakdown by Vessel Type. Always returns the full breakdown (no drill filter).
 */
async function getVesselMix(tableName, user) {
  const rls = buildRLSClause(user);
  const whereSQL = rls.clause ? `WHERE ${rls.clause}` : '';
  const sql = `
    SELECT "Vessel Type" AS "vesselType", SUM("Revenue") AS revenue
    FROM "${tableName}"
    ${whereSQL}
    GROUP BY "Vessel Type"
    ORDER BY revenue DESC;
  `;
  const result = await query(sql, rls.params);
  return result.rows.map((r) => ({ vesselType: r.vesselType, revenue: parseFloat(r.revenue) || 0 }));
}

/**
 * Revenue breakdown by Commodity Group, with optional Vessel Type filter.
 */
async function getCommoditySplit(tableName, user, vesselTypeFilter) {
  const conditions = [];
  const params = [];
  let idx = 1;

  const rls = buildRLSClause(user, idx);
  if (rls.clause) {
    conditions.push(rls.clause);
    params.push(...rls.params);
    idx += rls.params.length;
  }

  if (vesselTypeFilter) {
    conditions.push(`"Vessel Type" = $${idx}`);
    params.push(vesselTypeFilter);
    idx++;
  }

  const whereSQL = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const sql = `
    SELECT "Commodity Group" AS "commodityGroup", SUM("Revenue") AS revenue
    FROM "${tableName}"
    ${whereSQL}
    GROUP BY "Commodity Group"
    ORDER BY revenue DESC;
  `;
  const result = await query(sql, params);
  return result.rows.map((r) => ({
    commodityGroup: r.commodityGroup,
    revenue: parseFloat(r.revenue) || 0,
  }));
}

/**
 * Monthly revenue trend with optional Vessel Type and Commodity Group filters.
 */
async function getMonthlyTrend(tableName, user, vesselTypeFilter, commodityFilter) {
  const conditions = ['"Invoice Date" IS NOT NULL'];
  const params = [];
  let idx = 1;

  const rls = buildRLSClause(user, idx);
  if (rls.clause) {
    conditions.push(rls.clause);
    params.push(...rls.params);
    idx += rls.params.length;
  }

  if (vesselTypeFilter) {
    conditions.push(`"Vessel Type" = $${idx}`);
    params.push(vesselTypeFilter);
    idx++;
  }

  if (commodityFilter) {
    conditions.push(`"Commodity Group" = $${idx}`);
    params.push(commodityFilter);
    idx++;
  }

  const whereSQL = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const sql = `
    SELECT DATE_TRUNC('month', "Invoice Date") AS month, SUM("Revenue") AS revenue
    FROM "${tableName}"
    ${whereSQL}
    GROUP BY month
    ORDER BY month;
  `;
  const result = await query(sql, params);
  return result.rows.map((r) => ({
    month: r.month,
    revenue: parseFloat(r.revenue) || 0,
  }));
}

/**
 * Full-text search across VCN, Vessel Name, Party Name with RLS and drill filters.
 */
async function searchLedger(tableName, user, searchTerm, vesselTypeFilter, commodityFilter) {
  const conditions = [];
  const params = [];
  let idx = 1;

  const rls = buildRLSClause(user, idx);
  if (rls.clause) {
    conditions.push(rls.clause);
    params.push(...rls.params);
    idx += rls.params.length;
  }

  if (vesselTypeFilter) {
    conditions.push(`"Vessel Type" = $${idx}`);
    params.push(vesselTypeFilter);
    idx++;
  }

  if (commodityFilter) {
    conditions.push(`"Commodity Group" = $${idx}`);
    params.push(commodityFilter);
    idx++;
  }

  if (searchTerm) {
    const likeTerm = `%${searchTerm}%`;
    conditions.push(
      `("VCN" ILIKE $${idx} OR "Vessel Name" ILIKE $${idx + 1} OR "Party Name" ILIKE $${idx + 2})`
    );
    params.push(likeTerm, likeTerm, likeTerm);
    idx += 3;
  }

  const whereSQL = conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';
  const sql = `SELECT * FROM "${tableName}" ${whereSQL} ORDER BY "Invoice Date" DESC NULLS LAST;`;
  const result = await query(sql, params);
  return result.rows;
}

module.exports = {
  getFilteredData,
  getKPIs,
  getVesselMix,
  getCommoditySplit,
  getMonthlyTrend,
  searchLedger,
};
