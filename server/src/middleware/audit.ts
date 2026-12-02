import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../db/adapter.js';
import type { AuthUser } from './auth.js';

export interface AuditEntryInput {
  user?: Pick<AuthUser, 'id' | 'fullName' | 'roleCode'> | { id?: string; fullName: string; roleCode: string };
  action: string;
  entityType: string;
  recordId: string;
  previousValue?: unknown;
  newValue?: unknown;
  outcome?: 'SUCCESS' | 'DENIED' | 'FAILED';
  ipAddress?: string;
}

function stringifyVal(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') return val;
  return JSON.stringify(val);
}

export async function recordAuditLog(input: AuditEntryInput): Promise<void> {
  const db = getDb();
  const id = `aud-${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();
  await db.query(
    `INSERT INTO audit_logs (
      id, user_id, user_name, user_role, action, entity_type, record_id,
      previous_value, new_value, outcome, ip_address, created_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      id,
      input.user?.id || 'system',
      input.user?.fullName || 'System Engine',
      input.user?.roleCode || 'SYSTEM',
      input.action,
      input.entityType,
      input.recordId,
      stringifyVal(input.previousValue),
      stringifyVal(input.newValue),
      input.outcome || 'SUCCESS',
      input.ipAddress || '127.0.0.1',
      now,
    ]
  );
}
