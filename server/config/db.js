const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'cochin_port',
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/**
 * Helper that wraps pool.query for convenience.
 */
async function query(text, params) {
  return pool.query(text, params);
}

/**
 * Creates the core system tables (users, access_control) if they don't exist.
 */
async function initDatabase() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        username TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS access_control (
        entity_name TEXT PRIMARY KEY,
        pin TEXT NOT NULL,
        role TEXT NOT NULL
      );
    `);

    console.log('Database tables initialized successfully. Checking dataset indexes...');

    // Auto-create performance indexes on all existing dataset tables
    const tablesRes = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
        AND table_name NOT IN ('users', 'access_control')
      ORDER BY table_name;
    `);
    const tables = tablesRes.rows.map((r) => r.table_name);
    for (const table of tables) {
      console.log(`[Database Init] Optimizing performance index for table: "${table}"`);
      await client.query(`CREATE INDEX IF NOT EXISTS "${table}_vcn_idx" ON "${table}" ("VCN");`);
      await client.query(`CREATE INDEX IF NOT EXISTS "${table}_party_idx" ON "${table}" ("Party Name");`);
      await client.query(`CREATE INDEX IF NOT EXISTS "${table}_vtype_idx" ON "${table}" ("Vessel Type");`);
      await client.query(`CREATE INDEX IF NOT EXISTS "${table}_cgroup_idx" ON "${table}" ("Commodity Group");`);
      await client.query(`CREATE INDEX IF NOT EXISTS "${table}_idate_idx" ON "${table}" ("Invoice Date");`);
    }
    console.log('[Database Init] Performance optimization indexes verified.');
  } finally {
    client.release();
  }
}

/**
 * Returns an array of table names in the public schema that are NOT system
 * tables (users, access_control). These are the dataset tables created by
 * the ingestion pipeline.
 */
async function getDatasetTables() {
  const result = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      AND table_name NOT IN ('users', 'access_control')
    ORDER BY table_name;
  `);
  return result.rows.map((r) => r.table_name);
}

module.exports = { pool, query, initDatabase, getDatasetTables };
