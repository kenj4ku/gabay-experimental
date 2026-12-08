import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Request, Response } from 'express';
import type { Pool } from 'pg';
import { INITIAL_ACCOUNTS } from '../src/data/demoSeed.ts';
import { readState } from './database.ts';

const SESSION_HOURS = 12;
// Previous sessions did not distinguish password-free trials from credential sign-in.
// Both a new cookie and hash namespace require a fresh credential sign-in once.
const COOKIE_NAME = 'gabay_session_v2';

function derivePassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await derivePassword(password, salt);
  return `scrypt:${salt}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, encoded: string) {
  const [algorithm, salt, expected] = encoded.split(':');
  if (algorithm !== 'scrypt' || !salt || !expected) return false;
  const key = await derivePassword(password, salt);
  const hash = Buffer.from(expected, 'hex');
  return hash.length === key.length && timingSafeEqual(hash, key);
}

export function tokenHash(token: string) {
  return createHash('sha256').update(`credential-session-v2:${token}`).digest('hex');
}

export function requestSessionHash(req: Request): string | null {
  const value = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${COOKIE_NAME}=`));
  const token = value?.slice(COOKIE_NAME.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? tokenHash(token) : null;
}

export async function sessionAccountId(pool: Pick<Pool, 'query'>, req: Request): Promise<string | null> {
  const hash = requestSessionHash(req);
  if (!hash) return null;
  const result = await pool.query<{ account_id: string }>(
    'SELECT account_id FROM gabay_auth_sessions WHERE token_hash=$1 AND expires_at>now()', [hash],
  );
  return result.rows[0]?.account_id ?? null;
}

export async function issueSession(pool: Pick<Pool, 'query'>, req: Request, res: Response, accountId: string) {
  const oldHash = requestSessionHash(req);
  if (oldHash) await pool.query('DELETE FROM gabay_auth_sessions WHERE token_hash=$1', [oldHash]);
  const token = randomBytes(32).toString('hex');
  const maxAge = SESSION_HOURS * 60 * 60 * 1000;
  await pool.query('INSERT INTO gabay_auth_sessions(token_hash,account_id,expires_at) VALUES($1,$2,$3)',
    [tokenHash(token), accountId, new Date(Date.now() + maxAge)]);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production' || req.secure,
    sameSite: 'strict', path: '/', maxAge,
  });
}

export function clearSessionCookie(req: Request, res: Response) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production' || req.secure,
    sameSite: 'strict', path: '/',
  });
}

export async function initializePasswords(pool: Pool) {
  if (!process.env.GABAY_ADMIN_PASSWORD || process.env.GABAY_ADMIN_PASSWORD.length < 16) {
    throw new Error('Set GABAY_ADMIN_PASSWORD to a private server-only value of at least 16 characters.');
  }
  const { data: state } = await readState(pool);
  for (const account of state.accounts) {
    const existing = await pool.query('SELECT 1 FROM gabay_passwords WHERE account_id=$1', [account.id]);
    if (existing.rowCount) continue;
    const seed = INITIAL_ACCOUNTS.find(candidate => candidate.id === account.id);
    const password = account.role === 'admin'
      ? process.env.GABAY_ADMIN_PASSWORD
      : seed?.password ?? randomBytes(32).toString('hex');
    const hash = await hashPassword(password);
    await pool.query('INSERT INTO gabay_passwords(account_id,password_hash) VALUES($1,$2) ON CONFLICT(account_id) DO NOTHING', [account.id, hash]);
  }
  await pool.query('DELETE FROM gabay_auth_sessions WHERE expires_at<=now()');
}
