import { config } from '../config.js';

export type DbParam = string | string[] | number | boolean | null;

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[]; meta?: { changes?: number } }>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  exec(query: string): Promise<unknown>;
}

export class DatabaseAdapter {
  public readonly driver: 'postgres' | 'sqlite' | 'd1';
  private pgPool?: any;
  private sqliteDb?: any;
  private d1Getter?: () => D1DatabaseLike;
  private initPromise?: Promise<void>;
  public readonly sqlitePath?: string;
  private readonly databaseUrl?: string;

  constructor(options?: { sqlitePath?: string; databaseUrl?: string; d1Getter?: () => D1DatabaseLike }) {
    if (options?.d1Getter) {
      this.driver = 'd1';
      this.d1Getter = options.d1Getter;
      return;
    }
    const dbUrl = options?.databaseUrl !== undefined ? options.databaseUrl : config.databaseUrl;
    this.databaseUrl = dbUrl;
    if (dbUrl && dbUrl.startsWith('postgres')) {
      this.driver = 'postgres';
    } else {
      this.driver = 'sqlite';
      this.sqlitePath = options?.sqlitePath || config.sqlitePath;
    }
  }

  private async ensureInitialized(): Promise<void> {
    if (this.driver === 'd1') return;
    if (this.driver === 'postgres' && this.pgPool) return;
    if (this.driver === 'sqlite' && this.sqliteDb) return;
    if (this.initPromise) {
      await this.initPromise;
      return;
    }

    this.initPromise = (async () => {
      if (this.driver === 'postgres') {
        const pgModName = 'p' + 'g';
        const pgMod = await import(/* @vite-ignore */ pgModName);
        const PoolCtor = pgMod.Pool || pgMod.default?.Pool;
        this.pgPool = new PoolCtor({ connectionString: this.databaseUrl });
      } else {
        const fsModName = 'node:' + 'fs';
        const pathModName = 'node:' + 'path';
        const sqliteModName = 'node:' + 'sqlite';
        const [fsMod, pathMod, sqliteMod] = await Promise.all([
          import(/* @vite-ignore */ fsModName),
          import(/* @vite-ignore */ pathModName),
          import(/* @vite-ignore */ sqliteModName),
        ]);
        const targetPath = this.sqlitePath || config.sqlitePath;
        if (targetPath !== ':memory:') {
          fsMod.mkdirSync(pathMod.dirname(targetPath), { recursive: true });
        }
        this.sqliteDb = new sqliteMod.DatabaseSync(targetPath);
        this.sqliteDb.exec('PRAGMA journal_mode = WAL;');
        this.sqliteDb.exec('PRAGMA foreign_keys = ON;');
      }
    })();

    await this.initPromise;
  }

  private toSqliteSql(sql: string, params: DbParam[]): { sql: string; values: (string | number | null)[] } {
    const ordered: (string | number | null)[] = [];
    const converted = sql.replace(/\$(\d+)/g, (_match, idxStr) => {
      const idx = Number(idxStr) - 1;
      const raw = params[idx];
      const val = Array.isArray(raw) ? raw[0] ?? null : raw;
      if (typeof val === 'boolean') {
        ordered.push(val ? 1 : 0);
      } else if (val === undefined) {
        ordered.push(null);
      } else {
        ordered.push(val);
      }
      return '?';
    });
    return { sql: converted, values: ordered };
  }

  async query<T = Record<string, unknown>>(sql: string, params: DbParam[] = []): Promise<QueryResult<T>> {
    if (this.driver === 'd1') {
      const d1 = this.d1Getter?.();
      if (!d1) throw new Error('Cloudflare D1 binding DB is not initialized');
      const { sql: sqliteSql, values } = this.toSqliteSql(sql, params);
      const trimmed = sqliteSql.trim().toUpperCase();
      const isSelect =
        trimmed.startsWith('SELECT') ||
        trimmed.startsWith('WITH') ||
        trimmed.startsWith('PRAGMA') ||
        trimmed.includes('RETURNING');

      const stmt = values.length > 0 ? d1.prepare(sqliteSql).bind(...values) : d1.prepare(sqliteSql);
      if (isSelect) {
        const res = await stmt.all<T>();
        const rows = (res.results ?? []) as T[];
        return { rows, rowCount: rows.length };
      }
      const info = await stmt.run();
      return { rows: [], rowCount: Number(info.meta?.changes ?? 0) };
    }

    await this.ensureInitialized();

    if (this.driver === 'postgres' && this.pgPool) {
      const normalized = params.map((p) => (Array.isArray(p) ? p[0] ?? null : p));
      const res = await this.pgPool.query(sql, normalized);
      return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
    }
    if (!this.sqliteDb) throw new Error('SQLite DB not initialized');
    const { sql: sqliteSql, values } = this.toSqliteSql(sql, params);
    const trimmed = sqliteSql.trim().toUpperCase();
    const isSelect =
      trimmed.startsWith('SELECT') ||
      trimmed.startsWith('WITH') ||
      trimmed.startsWith('PRAGMA') ||
      trimmed.includes('RETURNING');

    const stmt = this.sqliteDb.prepare(sqliteSql);
    if (isSelect) {
      const rows = stmt.all(...values) as T[];
      return { rows, rowCount: rows.length };
    }
    const info = stmt.run(...values);
    return { rows: [], rowCount: Number(info.changes ?? 0) };
  }

  async queryOne<T = Record<string, unknown>>(sql: string, params: DbParam[] = []): Promise<T | null> {
    const res = await this.query<T>(sql, params);
    return res.rows[0] ?? null;
  }

  async execScript(script: string): Promise<void> {
    if (this.driver === 'd1') {
      const d1 = this.d1Getter?.();
      if (!d1) throw new Error('Cloudflare D1 binding DB is not initialized');
      await d1.exec(script);
      return;
    }
    await this.ensureInitialized();
    if (this.driver === 'postgres' && this.pgPool) {
      await this.pgPool.query(script);
      return;
    }
    if (!this.sqliteDb) throw new Error('SQLite DB not initialized');
    this.sqliteDb.exec(script);
  }

  async close(): Promise<void> {
    if (this.pgPool) await this.pgPool.end();
    if (this.sqliteDb) this.sqliteDb.close();
  }
}

let singletonDb: DatabaseAdapter | null = null;

export function getDb(): DatabaseAdapter {
  if (!singletonDb) {
    singletonDb = new DatabaseAdapter();
  }
  return singletonDb;
}

export function configureD1Database(d1Getter: () => D1DatabaseLike): void {
  singletonDb = new DatabaseAdapter({ d1Getter });
}

export function setDbForTesting(db: DatabaseAdapter): void {
  singletonDb = db;
}
