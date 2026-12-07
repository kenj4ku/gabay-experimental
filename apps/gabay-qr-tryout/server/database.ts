import { Pool, type PoolClient } from 'pg';
import type { ServerState } from './model.ts';
import { createServerState } from './seed.ts';

export interface StateRow {
  data: ServerState;
  revision: number;
  updated_at: Date;
}

export function createPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required for shared persistence.');
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    // Render external database URLs require TLS. Internal service networking may opt out.
    ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: true },
  });
}

export async function initializeDatabase(pool: Pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`
      CREATE TABLE IF NOT EXISTS gabay_state (
        id integer PRIMARY KEY CHECK (id = 1), data jsonb NOT NULL,
        revision integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS gabay_passwords (
        account_id text PRIMARY KEY, password_hash text NOT NULL
      );
      CREATE TABLE IF NOT EXISTS gabay_auth_sessions (
        token_hash text PRIMARY KEY, account_id text NOT NULL,
        expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX IF NOT EXISTS gabay_auth_sessions_expiry ON gabay_auth_sessions (expires_at);
      CREATE TABLE IF NOT EXISTS gabay_requests (
        request_id text PRIMARY KEY, actor_id text NOT NULL, fingerprint text NOT NULL,
        result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS gabay_scan_events (
        id text PRIMARY KEY, request_id text UNIQUE NOT NULL,
        person_id text NOT NULL, occurred_at timestamptz NOT NULL, data jsonb NOT NULL
      );
      CREATE INDEX IF NOT EXISTS gabay_scan_events_person_time ON gabay_scan_events (person_id, occurred_at DESC);
      CREATE TABLE IF NOT EXISTS gabay_campus_sessions (
        id text PRIMARY KEY, person_id text NOT NULL, started_at timestamptz NOT NULL,
        ended_at timestamptz, data jsonb NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS gabay_one_active_campus_session
        ON gabay_campus_sessions(person_id) WHERE ended_at IS NULL;
      CREATE TABLE IF NOT EXISTS gabay_location_sessions (
        id text PRIMARY KEY, person_id text NOT NULL, purpose text NOT NULL,
        location_id text NOT NULL, started_at timestamptz NOT NULL, ended_at timestamptz, data jsonb NOT NULL
      );
      CREATE UNIQUE INDEX IF NOT EXISTS gabay_one_active_person_location
        ON gabay_location_sessions(person_id) WHERE ended_at IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS gabay_one_active_classroom_session
        ON gabay_location_sessions(location_id) WHERE ended_at IS NULL AND purpose = 'classroom';
      CREATE TABLE IF NOT EXISTS gabay_last_locations (
        person_id text PRIMARY KEY, occurred_at timestamptz NOT NULL, data jsonb NOT NULL
      );
      REVOKE ALL ON gabay_state, gabay_passwords, gabay_auth_sessions, gabay_requests,
        gabay_scan_events, gabay_campus_sessions, gabay_location_sessions, gabay_last_locations FROM PUBLIC;
    `);
    const seed = createServerState();
    await client.query('INSERT INTO gabay_state(id,data) VALUES(1,$1) ON CONFLICT(id) DO NOTHING', [JSON.stringify(seed)]);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function readState(client: Pick<PoolClient, 'query'>, lock = false): Promise<StateRow> {
  const result = await client.query<StateRow>(`SELECT data,revision,updated_at FROM gabay_state WHERE id=1${lock ? ' FOR UPDATE' : ''}`);
  if (!result.rows[0]) throw new Error('Shared state has not been initialized.');
  return result.rows[0];
}

export async function writeState(client: PoolClient, state: ServerState): Promise<StateRow> {
  const result = await client.query<StateRow>(
    'UPDATE gabay_state SET data=$1,revision=revision+1,updated_at=now() WHERE id=1 RETURNING data,revision,updated_at',
    [JSON.stringify(state)],
  );
  return result.rows[0];
}
