import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import type { Request } from 'express';
import { requireSignedInAccount } from './access.ts';
import { requestSessionHash, tokenHash } from './auth.ts';
import { projectSnapshot } from './projection.ts';
import { createServerState } from './seed.ts';

test('anonymous, unknown and disabled identities cannot receive application snapshots', () => {
  const state = createServerState(new Date());
  const row = { data: state, revision: 1, updated_at: new Date() };
  for (const id of [null, 'nonexistent']) assert.throws(() => projectSnapshot(row, id), /Sign in/);
  const account = state.accounts[0];
  account.status = 'disabled';
  assert.throws(() => requireSignedInAccount(state, account.id), /Sign in/);
});

test('signed-in roles retain their identities while unapproved guests receive only their own account', () => {
  const state = createServerState(new Date());
  const row = { data: state, revision: 1, updated_at: new Date() };
  for (const role of ['student', 'faculty', 'admin'] as const) {
    const account = state.accounts.find(a => a.role === role)!;
    assert.equal(projectSnapshot(row, account.id).currentUser?.role, role);
  }
  const guest = state.accounts.find(a => a.role === 'guest')!;
  guest.status = 'pending';
  const snapshot = projectSnapshot(row, guest.id);
  assert.deepEqual(snapshot.state.accounts.map(a => a.id), [guest.id]);
  for (const key of ['buildings', 'rooms', 'faculty', 'schedules', 'consultations', 'presenceRecords', 'qrScanLogs'] as const) assert.deepEqual(snapshot.state[key], []);
  assert.deepEqual(snapshot.scanners, []);
  assert.deepEqual(snapshot.campusSessions, []);
});

test('legacy password-free session cookies and hashes cannot be reused as credential sessions', () => {
  const token = 'a'.repeat(64);
  const request = (cookie: string) => ({ headers: { cookie } }) as Request;
  assert.equal(requestSessionHash(request(`gabay_session=${token}`)), null);
  assert.equal(requestSessionHash(request(`gabay_session_v2=${token}`)), tokenHash(token));
  assert.notEqual(tokenHash(token), createHash('sha256').update(token).digest('hex'));
  assert.equal(requestSessionHash(request('gabay_session_v2=invalid')), null);
});

test('approved guest responses expose navigation and own pass/presence only', () => {
  const state = createServerState(new Date());
  const guest = state.accounts.find(a => a.role === 'guest' && a.status === 'active')!;
  state.presenceRecords.push({ ...state.presenceRecords[0], id: 'own-guest-presence', personId: guest.id });
  const snapshot = projectSnapshot({ data: state, revision: 1, updated_at: new Date() }, guest.id);
  assert.ok(snapshot.state.buildings.length > 0);
  assert.deepEqual(snapshot.state.accounts.map(a => a.id), [guest.id]);
  assert.equal(snapshot.currentUser.qrCodeValue, guest.qrCodeValue);
  assert.ok(snapshot.state.presenceRecords.some(r => r.id === 'own-guest-presence'));
  assert.ok(snapshot.state.presenceRecords.every(r => r.personId === guest.id));
  assert.ok(snapshot.campusSessions.every(r => r.personId === guest.id));
  for (const key of ['rooms', 'faculty', 'schedules', 'consultations', 'qrScanLogs'] as const) assert.deepEqual(snapshot.state[key], []);
  assert.deepEqual(snapshot.scanners, []);
  assert.deepEqual(snapshot.locationSessions, []);
  assert.deepEqual(snapshot.lastRecordedLocations, []);
  assert.deepEqual(snapshot.personRevisions, {});
  assert.equal(snapshot.state.demoTimeOverride, null);
});
