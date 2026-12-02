import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const migrationsDir = path.join(projectRoot, 'database', 'migrations');
const sqlitePath = path.join(projectRoot, 'data', 'soc-lead-os.db');
const schemaOut = path.join(projectRoot, 'database', 'd1-schema.sql');
const seedOut = path.join(projectRoot, 'database', 'd1-seed.sql');

// 1. Concatenate all SQL migrations into D1-compatible schema SQL
const migrationFiles = fs
  .readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const schemaChunks = [
  '-- SOC LEAD OS + Academy + Tooling Labs — Cloudflare D1 Schema',
  `-- Generated: ${new Date().toISOString()}`,
  '',
];
for (const file of migrationFiles) {
  schemaChunks.push(`-- === Migration: ${file} ===`);
  schemaChunks.push(fs.readFileSync(path.join(migrationsDir, file), 'utf8').trim());
  schemaChunks.push('');
}
fs.writeFileSync(schemaOut, schemaChunks.join('\n'), 'utf8');

if (!fs.existsSync(sqlitePath)) {
  throw new Error(`Seeded SQLite database not found at ${sqlitePath}. Run server migrate & seed first.`);
}

const db = new DatabaseSync(sqlitePath, { open: true, readOnly: true });
const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid ASC")
  .all()
  .map((r) => String(r.name))
  .filter((t) => t !== 'sessions');

// Build FK dependency graph (parent -> child) and topologically sort
const deps = new Map();
for (const t of tables) deps.set(t, new Set());
for (const t of tables) {
  const fks = db.prepare(`PRAGMA foreign_key_list("${t}")`).all();
  for (const fk of fks) {
    const parent = String(fk.table);
    if (parent !== t && deps.has(parent)) {
      deps.get(t).add(parent);
    }
  }
}

const orderedTables = [];
const visited = new Set();
while (orderedTables.length < tables.length) {
  let progressed = false;
  for (const t of tables) {
    if (visited.has(t)) continue;
    const unmet = [...deps.get(t)].filter((p) => !visited.has(p));
    if (unmet.length === 0) {
      orderedTables.push(t);
      visited.add(t);
      progressed = true;
    }
  }
  if (!progressed) {
    // Cycle fallback: push remaining tables
    for (const t of tables) {
      if (!visited.has(t)) {
        orderedTables.push(t);
        visited.add(t);
      }
    }
  }
}

function sqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  const str = String(val).replace(/'/g, "''");
  return `'${str}'`;
}

const seedLines = [
  '-- SOC LEAD OS + Academy + Tooling Labs — Cloudflare D1 Seed Data',
  `-- Generated: ${new Date().toISOString()}`,
  '',
];

let totalRows = 0;
const insertStatements = [];
for (const table of orderedTables) {
  const rows = db.prepare(`SELECT * FROM "${table}"`).all();
  if (rows.length === 0) continue;
  seedLines.push(`-- Table: ${table} (${rows.length} rows)`);
  const cols = Object.keys(rows[0]);
  const colList = cols.map((c) => `"${c}"`).join(', ');
  for (const row of rows) {
    const vals = cols.map((c) => sqlLiteral(row[c])).join(', ');
    const stmt =
      table === 'roles'
        ? `INSERT INTO "roles" (${colList}) VALUES (${vals}) ON CONFLICT("code") DO UPDATE SET "name" = excluded."name", "description" = excluded."description", "permissions_json" = excluded."permissions_json";`
        : `INSERT OR IGNORE INTO "${table}" (${colList}) VALUES (${vals});`;
    seedLines.push(stmt);
    insertStatements.push({ table, stmt });
    totalRows++;
  }
  seedLines.push('');
}

fs.writeFileSync(seedOut, seedLines.join('\n'), 'utf8');
db.close();

// Self-verify both files replay cleanly into a fresh SQLite DB with strict foreign keys ON
const verifyDb = new DatabaseSync(':memory:');
verifyDb.exec('PRAGMA foreign_keys = ON;');
verifyDb.exec(fs.readFileSync(schemaOut, 'utf8'));
for (const { table, stmt } of insertStatements) {
  try {
    verifyDb.exec(stmt);
  } catch (err) {
    throw new Error(`Replay failed on table "${table}": ${err.message}\nSQL: ${stmt.slice(0, 240)}`);
  }
}
const userCount = verifyDb.prepare('SELECT COUNT(*) AS c FROM users').get().c;
const alertCount = verifyDb.prepare('SELECT COUNT(*) AS c FROM alerts').get().c;
const scenarioCount = verifyDb.prepare('SELECT COUNT(*) AS c FROM cross_tool_scenarios').get().c;
verifyDb.close();

console.log(`Exported D1 schema -> ${schemaOut} (${migrationFiles.length} migrations)`);
console.log(`Exported D1 seed   -> ${seedOut} (${totalRows} rows across ${orderedTables.length} tables)`);
console.log(`Verified clean replay with foreign_keys=ON: ${userCount} users, ${alertCount} alerts, ${scenarioCount} cross-tool scenarios`);
