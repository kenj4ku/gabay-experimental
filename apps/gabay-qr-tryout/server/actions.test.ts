import assert from 'node:assert/strict';
import test from 'node:test';
import { applyAction } from './actions.ts';
import { createServerState } from './seed.ts';
import { ScanValidationError } from './qrDomain.ts';

const now = new Date('2026-12-08T06:15:00.000Z');
const adminId = 'acc-admin-1';
const facultyId = 'acc-faculty-juan';

function rejects(code: string) {
  return (error: unknown) => error instanceof ScanValidationError && error.code === code;
}

test('faculty decline retains assignment and only admin can cancel or restore', () => {
  const state = createServerState(now);
  const schedule = state.schedules.find(record => record.facultyId === 'fac-juan')!;
  const count = state.schedules.length;
  applyAction(state, facultyId, 'confirmSchedule', [schedule.id, 'declined'], now);
  assert.equal(schedule.confirmation, 'declined');
  assert.equal(state.schedules.length, count);
  assert.throws(() => applyAction(state, facultyId, 'confirmSchedule', [schedule.id, 'cancelled'], now), rejects('schedule-forbidden'));
  applyAction(state, adminId, 'deleteSchedule', [schedule.id], now);
  assert.equal(schedule.confirmation, 'cancelled');
  assert.equal(state.schedules.length, count);
  assert.throws(() => applyAction(state, facultyId, 'confirmSchedule', [schedule.id, 'accepted'], now), rejects('schedule-forbidden'));
  applyAction(state, adminId, 'confirmSchedule', [schedule.id, 'accepted'], now);
  assert.equal(schedule.confirmation, 'accepted');
});

test('student cannot mutate schedules or time and faculty cannot change another profile', () => {
  const state = createServerState(now);
  assert.throws(() => applyAction(state, 'acc-student-1', 'setDemoTimeOverride', ['14:15'], now), rejects('admin-required'));
  assert.throws(() => applyAction(state, facultyId, 'updateOwnFacultyProfile', ['fac-maria', { officeNote: 'Changed' }], now), rejects('profile-forbidden'));
  assert.throws(() => applyAction(state, facultyId, 'updateOwnFacultyProfile', ['fac-juan', { qrActive: true }], now), rejects('invalid-action'));
  applyAction(state, facultyId, 'updateOwnFacultyProfile', ['fac-juan', { officeNote: 'Contact the faculty office.' }], now);
  assert.equal(state.faculty.find(member => member.id === 'fac-juan')?.officeNote, 'Contact the faculty office.');
});

test('declined assignments block overlapping reservations until administrator cancellation', () => {
  const state = createServerState(now);
  const original = state.schedules.find(record => record.facultyId === 'fac-juan')!;
  original.confirmation = 'declined';
  const replacement = { ...original, id: 'new-assignment', confirmation: 'pending' };
  assert.throws(() => applyAction(state, adminId, 'upsertSchedule', [replacement], now), rejects('assignment-conflict'));
  applyAction(state, adminId, 'deleteSchedule', [original.id], now);
  applyAction(state, adminId, 'upsertSchedule', [replacement], now);
  assert.equal(state.schedules.find(schedule => schedule.id === replacement.id)?.confirmation, 'pending');
});

test('account creation returns password only for server hashing and ignores QR fields', () => {
  const state = createServerState(now);
  const result = applyAction(state, adminId, 'createAccount', [{
    username: 'new.student', email: 'new.student@example.test', fullName: 'Fictional Student',
    password: 'fictional-passphrase', role: 'student', status: 'active', qrActive: true, qrCodeValue: 'FORGED',
  }], now);
  const account = state.accounts.find(candidate => candidate.username === 'new.student')!;
  assert.ok(account);
  assert.equal('password' in account, false);
  assert.equal(account.qrCodeValue, undefined);
  assert.equal(account.qrActive, false);
  assert.deepEqual(result.passwordUpdates, [{ accountId: account.id, password: 'fictional-passphrase' }]);
  assert.throws(() => applyAction(state, adminId, 'createAccount', [{
    username: 'another', email: account.email, fullName: 'Duplicate', password: 'fictional-passphrase', role: 'student', status: 'active',
  }], now), rejects('invalid-action'));
});

test('guest approval, rejection, and QR revocation validate account role and status', () => {
  const state = createServerState(now);
  const guest = state.accounts.find(account => account.id === 'acc-guest-pending')!;
  applyAction(state, adminId, 'approveGuestAccount', [guest.id], now);
  const oldQr = guest.qrCodeValue;
  assert.equal(guest.status, 'active');
  assert.equal(guest.qrActive, true);
  applyAction(state, adminId, 'reissueQrCode', [guest.id], now);
  assert.notEqual(guest.qrCodeValue, oldQr);
  applyAction(state, adminId, 'rejectGuestAccount', [guest.id, 'Try another date.'], now);
  assert.equal(guest.qrActive, false);
  assert.equal(guest.qrCodeValue, undefined);
  assert.throws(() => applyAction(state, adminId, 'toggleQrStatus', [guest.id], now), rejects('invalid-action'));
});

test('invalid schedule times, room references, and rehearsal times are rejected', () => {
  const state = createServerState(now);
  const original = state.schedules[0];
  assert.throws(() => applyAction(state, adminId, 'setDemoTimeOverride', ['25:61'], now), rejects('invalid-action'));
  assert.throws(() => applyAction(state, adminId, 'upsertSchedule', [{ ...original, startTime: '12:00', endTime: '10:00' }], now), rejects('invalid-action'));
  assert.throws(() => applyAction(state, adminId, 'upsertSchedule', [{ ...original, roomId: 'missing' }], now), rejects('not-found'));
});

test('reset preserves account identities and reissued faculty QR linkage', () => {
  const state = createServerState(now);
  applyAction(state, adminId, 'reissueQrCode', [facultyId], now);
  const code = state.accounts.find(account => account.id === facultyId)?.qrCodeValue;
  applyAction(state, adminId, 'setDemoTimeOverride', ['14:15'], now);
  applyAction(state, adminId, 'resetDemoData', [], now);
  assert.equal(state.demoTimeOverride, null);
  assert.equal(state.accounts.find(account => account.id === facultyId)?.qrCodeValue, code);
  assert.equal(state.faculty.find(member => member.id === 'fac-juan')?.qrCodeValue, code);
  assert.equal(state.scanners[0].operatorAccountIds.includes(adminId), true);
});
