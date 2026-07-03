const ExcelJS = require('exceljs');
const fs = require('fs');
const { pool } = require('../config/db');
const { hashPassword, generatePin } = require('./auth.service');

/**
 * The 11 columns we keep from each Excel row after transformation.
 */
const KEEP_COLUMNS = [
  'VCN',
  'Vessel Name',
  'Vessel Type',
  'Berth',
  'Commodity Group',
  'Commodity',
  'Party Name',
  'Invoice No.',
  'Invoice Date',
  'Charge Name',
  'Revenue',
];

/**
 * Process an uploaded Excel (.xlsx) file and load it into a new PostgreSQL table.
 *
 * @param {string} filePath      - Absolute path to the uploaded .xlsx file.
 * @param {string} tableName     - Desired table name (will be double-quoted in SQL).
 * @param {boolean} isFirstDataset - When true, creates the Admin user.
 * @param {string|null} adminPassword - Raw admin password (only used when isFirstDataset is true).
 * @returns {Promise<{success:boolean, rowCount?:number, error?:string}>}
 */
function isVesselNameEmpty(name) {
  if (!name) return true;
  const clean = String(name).trim().toUpperCase();
  return clean === '' || clean === 'NA' || clean === 'N/A' || clean === 'N.A.' || clean === 'NO VESSEL';
}

function isVcnEmpty(vcn) {
  if (!vcn) return true;
  const clean = String(vcn).trim().toUpperCase();
  return clean === '' || clean === 'NA' || clean === 'N/A' || clean === 'N.A.';
}

function getVesselNameFromService(commodity, chargeName) {
  const service = String(commodity || chargeName || '').toUpperCase();
  if (service.includes('CFS') || service.includes('CONTAINER')) {
    return 'CFS Container Service';
  }
  if (service.includes('LIFT-ON') || service.includes('LIFT-OFF') || service.includes('LOLO')) {
    return 'LOLO Handling Service';
  }
  if (service.includes('WHARFAGE')) {
    return 'Wharfage Service';
  }
  if (service.includes('DEMURRAGE')) {
    return 'Demurrage Service';
  }
  if (service.includes('STORAGE')) {
    return 'Storage Service';
  }
  return 'General Port Service';
}

async function processExcelFile(filePath, tableName, isFirstDataset, adminPassword) {
  const client = await pool.connect();

  try {
    // ── 1. Read the workbook via streaming WorkbookReader ────────────────
    console.log('[Ingestion] Starting stream-based Excel reader...');
    const workbookReader = new ExcelJS.stream.xlsx.WorkbookReader(filePath, {
      entries: 'emit',
      sharedStrings: 'cache',
      styles: 'ignore',
      hyperlinks: 'ignore',
      worksheets: 'emit'
    });

    const headers = [];
    const rawRows = [];

    for await (const worksheetReader of workbookReader) {
      console.log(`[Ingestion] Processing worksheet: "${worksheetReader.name}"`);
      for await (const row of worksheetReader) {
        if (row.number === 8) {
          // Parse headers from row 8
          row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            headers[colNumber] = cell.value ? String(cell.value).trim() : `Column_${colNumber}`;
          });
          console.log('[Ingestion] Headers parsed:', headers.filter(Boolean));
          
        } else if (row.number >= 9) {
          // Parse data rows starting from row 9
          const obj = {};
          let hasData = false;

          row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            const key = headers[colNumber];
            if (key) {
              let value = cell.value;
              if (value && typeof value === 'object') {
                if (value.result !== undefined) {
                  value = value.result;
                } else if (value.richText) {
                  value = value.richText.map((rt) => rt.text).join('');
                } else if (value instanceof Date) {
                  // keep as-is
                } else {
                  value = String(value);
                }
              }
              obj[key] = value;
              if (value !== null && value !== undefined && value !== '') {
                hasData = true;
              }
            }
          });

          if (hasData) {
            rawRows.push(obj);
          }
        }
      }
      // Stop reading after the first worksheet is processed
      break;
    }
    console.log(`[Ingestion] Row parsing finished. Raw rows count: ${rawRows.length}`);

    // Clean and propagate VCN numbers upwards for empty VCN cells (based on subsequent rows)
    let lastSeenVcn = null;
    for (let i = rawRows.length - 1; i >= 0; i--) {
      const row = rawRows[i];
      const vcnVal = row['VCN'];
      if (!isVcnEmpty(vcnVal)) {
        lastSeenVcn = String(vcnVal).trim();
      } else if (lastSeenVcn) {
        row['VCN'] = lastSeenVcn;
      }
    }

    // ── 4. Transform rows ───────────────────────────────────────────────
    console.log('[Ingestion] Transforming rows...');
    const transformedRows = rawRows.map((row) => {
      // Revenue = |Invoice Amount|
      const invoiceAmt = parseFloat(row['Invoice Amount']);
      row['Revenue'] = isNaN(invoiceAmt) ? 0 : Math.abs(invoiceAmt);

      // Fill nulls with default values
      if (!row['Vessel Type']) row['Vessel Type'] = 'Shore/Land-Based Services';
      if (!row['Commodity Group']) row['Commodity Group'] = 'General Service';
      
      if (isVesselNameEmpty(row['Vessel Name'])) {
        row['Vessel Name'] = getVesselNameFromService(row['Commodity'], row['Charge Name']);
      }
      if (!row['Party Name']) row['Party Name'] = 'Unknown Party';

      // Parse Invoice Date
      let invoiceDate = row['Invoice Date'];
      if (invoiceDate) {
        if (invoiceDate instanceof Date) {
          // already a Date
        } else {
          const parsed = new Date(invoiceDate);
          invoiceDate = isNaN(parsed.getTime()) ? null : parsed;
        }
      } else {
        invoiceDate = null;
      }
      row['Invoice Date'] = invoiceDate;

      // Extract Year
      row['Year'] = invoiceDate ? invoiceDate.getFullYear() : null;

      return row;
    });
    console.log(`[Ingestion] Transformation finished. Count: ${transformedRows.length}`);

    // ── 5. Create the target table ──────────────────────────────────────
    console.log(`[Ingestion] Starting DB transaction for table: "${tableName}"`);
    await client.query('BEGIN');

    await client.query(`DROP TABLE IF EXISTS "${tableName}";`);
    await client.query(`
      CREATE TABLE "${tableName}" (
        "VCN" TEXT,
        "Vessel Name" TEXT,
        "Vessel Type" TEXT,
        "Berth" TEXT,
        "Commodity Group" TEXT,
        "Commodity" TEXT,
        "Party Name" TEXT,
        "Invoice No." TEXT,
        "Invoice Date" TIMESTAMP,
        "Charge Name" TEXT,
        "Revenue" NUMERIC,
        "Year" INTEGER
      );
    `);
    console.log('[Ingestion] Dynamic database table structure created successfully.');

    // ── 6. Batch insert (100 rows per batch) ────────────────────────────
    const BATCH_SIZE = 100;
    const allColumns = [...KEEP_COLUMNS, 'Year'];
    console.log(`[Ingestion] Starting batch inserts of ${transformedRows.length} rows (batch size: ${BATCH_SIZE})...`);

    for (let b = 0; b < transformedRows.length; b += BATCH_SIZE) {
      const batch = transformedRows.slice(b, b + BATCH_SIZE);
      const values = [];
      const placeholders = [];

      batch.forEach((row, rowIdx) => {
        const rowPlaceholders = allColumns.map((col, colIdx) => {
          const paramIdx = rowIdx * allColumns.length + colIdx + 1;
          let val = row[col];
          // Ensure Invoice No. is stored as text
          if (col === 'Invoice No.' && val !== null && val !== undefined) {
            val = String(val);
          }
          // Ensure VCN is stored as text
          if (col === 'VCN' && val !== null && val !== undefined) {
            val = String(val);
          }
          values.push(val !== undefined ? val : null);
          return `$${paramIdx}`;
        });
        placeholders.push(`(${rowPlaceholders.join(', ')})`);
      });

      const insertSQL = `
        INSERT INTO "${tableName}" (${allColumns.map((c) => `"${c}"`).join(', ')})
        VALUES ${placeholders.join(', ')};
      `;
      await client.query(insertSQL, values);
    }
    console.log('[Ingestion] Inserting data rows finished. Committing transaction...');

    await client.query('COMMIT');
    console.log('[Ingestion] Transaction committed successfully. Creating performance indexes...');

    await client.query(`CREATE INDEX IF NOT EXISTS "${tableName}_vcn_idx" ON "${tableName}" ("VCN");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "${tableName}_party_idx" ON "${tableName}" ("Party Name");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "${tableName}_vtype_idx" ON "${tableName}" ("Vessel Type");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "${tableName}_cgroup_idx" ON "${tableName}" ("Commodity Group");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "${tableName}_idate_idx" ON "${tableName}" ("Invoice Date");`);
    console.log('[Ingestion] Index creation finished.');

    // ── 7. Admin user creation (first dataset only) ─────────────────────
    if (isFirstDataset && adminPassword) {
      const hashed = hashPassword(adminPassword);
      await client.query(
        `INSERT INTO users (username, password_hash, role)
         VALUES ($1, $2, $3)
         ON CONFLICT (username) DO NOTHING;`,
        ['Port_Admin', hashed, 'Admin']
      );
    }

    // ── 8. Populate access_control with unique Party Names and VCNs (Batch Insert) ──
    const uniquePartyNames = [
      ...new Set(
        transformedRows
          .map((r) => r['Party Name'])
          .filter((v) => v && v !== 'Unknown Party')
      ),
    ];

    const uniqueVCNs = [
      ...new Set(
        transformedRows
          .map((r) => r['VCN'])
          .filter((v) => v !== null && v !== undefined && v !== '')
      ),
    ];

    const accessControlEntries = [];

    uniquePartyNames.forEach((partyName) => {
      accessControlEntries.push({
        name: partyName,
        pin: generatePin(),
        role: 'Agent'
      });
    });

    uniqueVCNs.forEach((vcn) => {
      accessControlEntries.push({
        name: String(vcn),
        pin: generatePin(),
        role: 'VCN'
      });
    });

    const AC_BATCH_SIZE = 100;
    for (let i = 0; i < accessControlEntries.length; i += AC_BATCH_SIZE) {
      const batch = accessControlEntries.slice(i, i + AC_BATCH_SIZE);
      const values = [];
      const placeholders = [];

      batch.forEach((entry, entryIdx) => {
        const p1 = entryIdx * 3 + 1;
        const p2 = entryIdx * 3 + 2;
        const p3 = entryIdx * 3 + 3;
        values.push(entry.name, entry.pin, entry.role);
        placeholders.push(`($${p1}, $${p2}, $${p3})`);
      });

      const insertACSQL = `
        INSERT INTO access_control (entity_name, pin, role)
        VALUES ${placeholders.join(', ')}
        ON CONFLICT (entity_name) DO NOTHING;
      `;
      await client.query(insertACSQL, values);
    }

    // ── 9. Clean up uploaded file ───────────────────────────────────────
    try {
      fs.unlinkSync(filePath);
    } catch (_) {
      // best-effort deletion
    }

    return { success: true, rowCount: transformedRows.length };
  } catch (err) {
    // Attempt rollback on failure
    try {
      await client.query('ROLLBACK');
    } catch (_) {
      // ignore rollback errors
    }

    // Clean up file on error too
    try {
      fs.unlinkSync(filePath);
    } catch (_) {
      // best-effort
    }

    console.error('Ingestion error:', err);
    return { success: false, error: err.message };
  } finally {
    client.release();
  }
}

module.exports = { processExcelFile };
