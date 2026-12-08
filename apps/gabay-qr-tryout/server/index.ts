import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from 'dotenv';
import { createHash, randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { PoolClient } from 'pg';
import { createPool, initializeDatabase, readState, writeState, type StateRow } from './database.ts';
import {
  clearSessionCookie, hashPassword, initializePasswords, issueSession,
  requestSessionHash, sessionAccountId, verifyPassword,
} from './auth.ts';
import { applyAction } from './actions.ts';
import { planQrScan, ScanValidationError, type ScanCommand, type ScanPlan } from './qrDomain.ts';
import { projectSnapshot } from './projection.ts';
import { requireSignedInAccount } from './access.ts';
import type { ServerState } from './model.ts';
import { getManilaTimeSnapshot } from '../src/utils/availability.ts';
import type { UserAccount } from '../src/types/gabay.ts';

config({ path: '.env.server.local', quiet: true });
const pool = createPool();
await initializeDatabase(pool);
await initializePasswords(pool);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '256kb' }));
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});
app.use((req, res, next) => {
  if (req.path.startsWith('/api') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    const expectedOrigin = process.env.PUBLIC_APP_URL?.replace(/\/$/, '') ?? `${req.protocol}://${req.get('host')}`;
    if (req.get('origin') !== expectedOrigin || !req.is('application/json')) {
      res.status(403).json({ ok: false, message: 'This request must come from the GABAY application.' });
      return;
    }
  }
  next();
});

const listeners = new Map<Response, Request>();
async function emitAuthorized(res: Response, req: Request, data: string) {
  try {
    const actorId = await sessionAccountId(pool, req);
    const row = await readState(pool);
    requireSignedInAccount(row.data, actorId);
    if (!res.writableEnded) res.write(data);
  } catch { res.end(); }
}
function broadcast(revision: number) {
  const data = `event: revision\ndata: ${JSON.stringify({ revision, serverNow: new Date().toISOString() })}\n\n`;
  for (const [res, req] of listeners) void emitAuthorized(res, req, data);
}
function route(handler: (req: Request, res: Response) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => void handler(req, res).catch(next);
}

// Bounded per-IP attempts keep the public tryout endpoints from accepting unlimited login attempts.
const attempts = new Map<string, { count: number; until: number }>();
function limitAttempts(req: Request, scope: string, limit: number) {
  const key = `${scope}:${req.ip}`;
  const now = Date.now();
  for (const [entry, value] of attempts) if (value.until <= now) attempts.delete(entry);
  const bucket = attempts.get(key) ?? { count: 0, until: now + 15 * 60 * 1000 };
  bucket.count += 1;
  attempts.set(key, bucket);
  if (bucket.count > limit) throw new ScanValidationError('too-many-attempts', 'Too many attempts. Wait a few minutes before trying again.', 429);
}

app.get('/api/health', route(async (_req, res) => {
  await pool.query('SELECT 1');
  res.json({ ok: true, persistence: 'postgres' });
}));
// This is the only anonymous session probe. It never returns application data
// without a valid server session.
app.get('/api/auth/session', route(async (req, res) => {
  const actor = await sessionAccountId(pool, req);
  if (!actor) { res.json({ currentUser: null }); return; }
  const row = await readState(pool);
  const account = row.data.accounts.find(candidate => candidate.id === actor && candidate.status !== 'disabled');
  res.json(account ? projectSnapshot(row, actor) : { currentUser: null });
}));
app.get('/api/state', route(async (req, res) => {
  const [row, actor] = await Promise.all([readState(pool), sessionAccountId(pool, req)]);
  res.json(projectSnapshot(row, actor));
}));
app.get('/api/events', route(async (req, res) => {
  const actor = await sessionAccountId(pool, req);
  const row = await readState(pool);
  requireSignedInAccount(row.data, actor);
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write(`event: revision\ndata: ${JSON.stringify({ revision: row.revision })}\n\n`);
  listeners.set(res, req);
  const timer = setInterval(() => void emitAuthorized(res, req, `: heartbeat ${Date.now()}\n\n`), 5000);
  res.on('close', () => { clearInterval(timer); listeners.delete(res); });
}));

app.post('/api/auth/login', route(async (req, res) => {
  limitAttempts(req, 'login', 30);
  const identifier = String(req.body.identifier ?? '').trim().toLowerCase();
  const password = req.body.password;
  if (typeof password !== 'string' || password.length > 256 || !identifier || identifier.length > 200) {
    throw new ScanValidationError('invalid-login', 'Enter your email or username and password.', 400);
  }
  const row = await readState(pool);
  const account = row.data.accounts.find(candidate => candidate.email.toLowerCase() === identifier || candidate.username.toLowerCase() === identifier);
  const credentials = account ? await pool.query<{ password_hash: string }>('SELECT password_hash FROM gabay_passwords WHERE account_id=$1', [account.id]) : null;
  const encoded = credentials?.rows[0]?.password_hash;
  if (!account || !encoded || !await verifyPassword(password, encoded) || account.status === 'disabled') {
    throw new ScanValidationError('invalid-login', 'Invalid email, username, or password.', 401);
  }
  await issueSession(pool, req, res, account.id);
  res.json({ ok: true, message: 'Signed in.', snapshot: projectSnapshot(await readState(pool), account.id) });
}));
app.post('/api/auth/logout', route(async (req, res) => {
  const hash = requestSessionHash(req);
  if (hash) await pool.query('DELETE FROM gabay_auth_sessions WHERE token_hash=$1', [hash]);
  for (const [stream, request] of listeners) if (requestSessionHash(request) === hash) stream.end();
  clearSessionCookie(req, res);
  res.json({ ok: true, message: 'Signed out.' });
}));
app.post('/api/auth/register', route(async (req, res) => {
  limitAttempts(req, 'register', 20);
  const input = req.body;
  if (!['fullName', 'email', 'contactNumber', 'purposeOfVisit', 'password'].every(key => typeof input[key] === 'string' && input[key].trim())) {
    throw new ScanValidationError('invalid-registration', 'Complete all guest registration fields.', 400);
  }
  if (input.fullName.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) || input.email.length > 200 || input.contactNumber.length > 60 || input.purposeOfVisit.length > 500 || input.password.length < 6 || input.password.length > 128) {
    throw new ScanValidationError('invalid-registration', 'Check the email and field lengths. Use a password of 6 to 128 characters.', 400);
  }
  const hash = await hashPassword(input.password);
  const client = await pool.connect();
  let row: StateRow;
  const id = `guest-${randomUUID()}`;
  try {
    await client.query('BEGIN');
    row = await readState(client, true);
    if (row.data.accounts.some(account => account.email.toLowerCase() === input.email.trim().toLowerCase())) {
      throw new ScanValidationError('duplicate-email', 'An account with that email already exists.', 409);
    }
    row.data.accounts.push({
      id, username: id, email: input.email.trim().toLowerCase(), fullName: input.fullName.trim(),
      contactNumber: input.contactNumber.trim(), purposeOfVisit: input.purposeOfVisit.trim(),
      role: 'guest', status: 'pending', qrActive: false, createdAt: new Date().toISOString(),
    } as UserAccount);
    await client.query('INSERT INTO gabay_passwords(account_id,password_hash) VALUES($1,$2)', [id, hash]);
    row = await writeState(client, row.data);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
  await issueSession(pool, req, res, id);
  broadcast(row!.revision);
  res.status(201).json({ ok: true, message: 'Guest account registered for review.', snapshot: projectSnapshot(row!, id) });
}));

async function persistSessions(client: PoolClient, state: ServerState, now: string) {
  // Reset/cancellation never erases previous event rows or historical session records.
  const activeCampusIds = state.campusSessions.filter(session => !session.endedAt).map(session => session.id);
  const activeLocationIds = state.locationSessions.filter(session => !session.endedAt).map(session => session.id);
  await client.query("UPDATE gabay_campus_sessions SET ended_at=$1::timestamptz,data=jsonb_set(data,'{endedAt}',to_jsonb($1::timestamptz)) WHERE ended_at IS NULL AND NOT(id=ANY($2::text[]))", [now, activeCampusIds]);
  await client.query("UPDATE gabay_location_sessions SET ended_at=$1::timestamptz,data=jsonb_set(data,'{endedAt}',to_jsonb($1::timestamptz)) WHERE ended_at IS NULL AND NOT(id=ANY($2::text[]))", [now, activeLocationIds]);
  for (const session of state.campusSessions) {
    await client.query(`INSERT INTO gabay_campus_sessions(id,person_id,started_at,ended_at,data) VALUES($1,$2,$3,$4,$5)
      ON CONFLICT(id) DO UPDATE SET ended_at=EXCLUDED.ended_at,data=EXCLUDED.data`,
    [session.id, session.personId, session.startedAt, session.endedAt, JSON.stringify(session)]);
  }
  for (const session of state.locationSessions) {
    await client.query(`INSERT INTO gabay_location_sessions(id,person_id,purpose,location_id,started_at,ended_at,data) VALUES($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT(id) DO UPDATE SET ended_at=EXCLUDED.ended_at,data=EXCLUDED.data`,
    [session.id, session.personId, session.purpose, session.locationId, session.startedAt, session.endedAt, JSON.stringify(session)]);
  }
}

type MutationResult = { ok: boolean; message: string; status?: number; [key: string]: unknown };
async function mutate(req: Request, res: Response, operation: (client: PoolClient, state: ServerState, actorId: string) => Promise<MutationResult>) {
  const requestId = req.body.requestId;
  if (typeof requestId !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(requestId)) {
    throw new ScanValidationError('invalid-request', 'A valid request identifier is required.', 400);
  }
  const { expectedRevision: _revision, expectedPersonRevision: _personRevision, ...operationBody } = req.body;
  const fingerprint = createHash('sha256').update(JSON.stringify({ path: req.path, body: operationBody })).digest('hex');
  const client = await pool.connect();
  let row: StateRow;
  let result: MutationResult;
  let actorId: string | null = null;
  let changed = false;
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL statement_timeout='15s'");
    row = await readState(client, true);
    actorId = await sessionAccountId(client, req);
    const actor = row.data.accounts.find(account => account.id === actorId);
    if (!actor || actor.status !== 'active') throw new ScanValidationError('sign-in-required', 'Sign in with an active authorized account.', 401);
    const receipt = await client.query<{ actor_id: string; fingerprint: string; result: MutationResult }>('SELECT actor_id,fingerprint,result FROM gabay_requests WHERE request_id=$1', [requestId]);
    if (receipt.rows[0]) {
      if (receipt.rows[0].actor_id !== actorId || receipt.rows[0].fingerprint !== fingerprint) {
        throw new ScanValidationError('request-conflict', 'This request identifier has already been used for a different action.');
      }
      result = receipt.rows[0].result;
    } else {
      if (req.body.expectedRevision !== undefined && req.body.expectedRevision !== row.revision) {
        throw new ScanValidationError('stale-state', 'Shared records changed. Review the latest information and retry.');
      }
      result = await operation(client, row.data, actor.id);
      row = await writeState(client, row.data);
      await client.query('INSERT INTO gabay_requests(request_id,actor_id,fingerprint,result) VALUES($1,$2,$3,$4)', [requestId, actorId, fingerprint, JSON.stringify(result)]);
      changed = true;
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
  if (changed) broadcast(row!.revision);
  res.status(result!.status ?? 200).json({ ...result!, snapshot: projectSnapshot(row!, actorId) });
}

app.post('/api/actions', route(async (req, res) => {
  if (typeof req.body.action !== 'string' || !Array.isArray(req.body.args)) throw new ScanValidationError('invalid-action', 'Provide an action and arguments.', 400);
  await mutate(req, res, async (client, state, actorId) => {
    const result = applyAction(state, actorId, req.body.action, req.body.args, new Date());
    for (const update of result.passwordUpdates ?? []) {
      const hash = await hashPassword(update.password);
      await client.query('INSERT INTO gabay_passwords(account_id,password_hash) VALUES($1,$2) ON CONFLICT(account_id) DO UPDATE SET password_hash=EXCLUDED.password_hash', [update.accountId, hash]);
    }
    if (req.body.action === 'resetDemoData') await persistSessions(client, state, new Date().toISOString());
    const { passwordUpdates: _passwordUpdates, ...safe } = result;
    return safe;
  });
}));

function applyScanPlan(state: ServerState, plan: ScanPlan) {
  if (plan.openCampusSession) state.campusSessions.push(plan.openCampusSession);
  if (plan.openLocationSession) state.locationSessions.push(plan.openLocationSession);
  state.campusSessions = state.campusSessions.map(session => session.id === plan.closeCampusSessionId ? { ...session, endedAt: plan.event.occurredAt } : session);
  state.locationSessions = state.locationSessions.map(session => plan.closeLocationSessionIds.includes(session.id) ? { ...session, endedAt: plan.event.occurredAt } : session);
  state.lastRecordedLocations = [...state.lastRecordedLocations.filter(location => location.personId !== plan.event.personId), plan.lastRecordedLocation];
  state.personRevisions[plan.event.personId] = plan.event.personRevision;
  if (plan.event.purpose === 'guardhouse') {
    const stamp = getManilaTimeSnapshot(null, new Date(plan.event.occurredAt));
    if (plan.event.action === 'check-in') {
      state.presenceRecords.unshift({
        id: `presence-${plan.event.requestId}`, personId: plan.event.personId,
        personName: plan.event.personName, accountRole: plan.event.accountRole,
        date: stamp.dateISO, entryTime: stamp.timeWithSeconds, exitTime: null,
        status: 'Present on Campus', gate: plan.event.locationId,
      });
    } else {
      state.presenceRecords = state.presenceRecords.map(record => record.personId === plan.event.personId && record.status === 'Present on Campus'
        ? { ...record, exitTime: stamp.timeWithSeconds, status: 'Outside Campus' } : record);
    }
  }
}

app.post('/api/scans', route(async (req, res) => {
  await mutate(req, res, async (client, state, actorId) => {
    const now = new Date();
    const clock = getManilaTimeSnapshot(state.demoTimeOverride, now);
    try {
      const plan = planQrScan(state, actorId, req.body as ScanCommand, { occurredAt: now.toISOString(), minutesFromMidnight: clock.minutesFromMidnight });
      applyScanPlan(state, plan);
      await persistSessions(client, state, now.toISOString());
      await client.query('INSERT INTO gabay_scan_events(id,request_id,person_id,occurred_at,data) VALUES($1,$2,$3,$4,$5)', [plan.event.id, plan.event.requestId, plan.event.personId, plan.event.occurredAt, JSON.stringify(plan.event)]);
      await client.query('INSERT INTO gabay_last_locations(person_id,occurred_at,data) VALUES($1,$2,$3) ON CONFLICT(person_id) DO UPDATE SET occurred_at=EXCLUDED.occurred_at,data=EXCLUDED.data', [plan.event.personId, plan.event.occurredAt, JSON.stringify(plan.lastRecordedLocation)]);
      const action = plan.event.action;
      const message = `${plan.event.personName}: ${plan.event.purpose === 'guardhouse' ? 'campus' : plan.event.purpose === 'classroom' ? 'classroom' : 'office'} ${action === 'check-in' ? 'check-in' : 'check-out'} recorded.`;
      state.qrScanLogs.unshift({ id: plan.event.id, timestamp: getManilaTimeSnapshot(null, now).time12, scannedValue: req.body.qrValue, personName: plan.event.personName, accountRole: plan.event.accountRole, validationResult: action === 'check-in' ? 'Accepted - Entry' : 'Accepted - Exit', message });
      return { ok: true, message, action, personName: plan.event.personName, accountRole: plan.event.accountRole, event: plan.event };
    } catch (error) {
      if (!(error instanceof ScanValidationError)) throw error;
      if (error.status === 403 && error.code === 'scanner-forbidden') throw error;
      state.qrScanLogs.unshift({ id: `rejected-${req.body.requestId}`, timestamp: getManilaTimeSnapshot(null, now).time12, scannedValue: String(req.body.qrValue ?? '').slice(0, 512), personName: 'Unrecognized or unavailable pass', accountRole: 'unknown', validationResult: 'Rejected', message: error.message });
      return { ok: false, message: error.message, status: error.status, code: error.code };
    }
  });
}));

app.use('/api', (_req, res) => res.status(404).json({ ok: false, message: 'API route not found.' }));
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
app.use(express.static(path.join(root, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ScanValidationError) {
    res.status(error.status).json({ ok: false, message: error.message, code: error.code });
    return;
  }
  // Database URLs, SQL parameters, and credentials never enter response bodies or logs.
  console.error('GABAY API request failed.', error instanceof Error ? error.name : 'UnknownError', typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '');
  res.status(503).json({ ok: false, message: 'Shared service is unavailable. Your action was not confirmed. Reconnect and retry the same request.' });
});

const port = Number(process.env.PORT ?? 3001);
const server = app.listen(port, '0.0.0.0', () => console.log(`GABAY shared server listening on port ${port}`));
async function shutdown() {
  for (const res of listeners.keys()) res.end();
  server.close();
  await pool.end();
}
process.on('SIGTERM', () => void shutdown());
process.on('SIGINT', () => void shutdown());
