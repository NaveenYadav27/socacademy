import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { DatabaseAdapter, getDb } from './adapter.js';

export async function runMigrations(db: DatabaseAdapter = getDb()): Promise<string[]> {
  await db.execScript(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const files = fs
    .readdirSync(config.migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const applied: string[] = [];
  for (const file of files) {
    const existing = await db.queryOne<{ version: string }>(
      'SELECT version FROM schema_migrations WHERE version = $1',
      [file]
    );
    if (existing) continue;

    const sql = fs.readFileSync(path.join(config.migrationsDir, file), 'utf-8');
    await db.execScript(sql);
    await db.query(
      'INSERT INTO schema_migrations (version, applied_at) VALUES ($1, $2)',
      [file, new Date().toISOString()]
    );
    applied.push(file);
  }
  return applied;
}

if (process.argv[1] && process.argv[1].endsWith('migrate.ts')) {
  runMigrations()
    .then((applied) => {
      console.log(`Migrations complete (${getDb().driver}). Newly applied:`, applied);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
