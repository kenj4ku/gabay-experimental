import assert from 'node:assert/strict';
import test from 'node:test';
import { createServerState } from './seed.ts';
import { planQrScan, ScanValidationError, type ScanCommand } from './qrDomain.ts';

const clock = { occurredAt: '2026-12-08T00:15:00.000Z', minutesFromMidnight: 495 };
function fixture() {
  const state = createServerState(new Date(clock.occurredAt));
  const faculty = state.faculty.find(member => member.id === 'fac-juan')!;
  const schedule = state.schedules.find(record => record.facultyId === faculty.id && record.startTime === '07:30')!;
  return { state, faculty, schedule };
}
function command(qrValue: string, scannerId = 'guardhouse-main', action: ScanCommand['action'] = 'check-in'): ScanCommand {
  return { qrValue, scannerId, action, requestId: 'domain-request-0001' };
}
function rejects(code: string) {
  return (error: unknown) => error instanceof ScanValidationError && error.code === code;
}

test('a schedule does not create a classroom-use session', () => {
  const { state } = fixture();
  assert.equal(state.locationSessions.length, 0);
});

test('scanner grants and explicit action are enforced', () => {
  const { state, faculty } = fixture();
  assert.throws(() => planQrScan(state, 'acc-student-1', command(faculty.qrCodeValue), clock), rejects('scanner-forbidden'));
  assert.throws(() => planQrScan(state, 'acc-admin-1', { ...command(faculty.qrCodeValue), action: 'auto' as never }, clock), rejects('invalid-command'));
});

test('invalid, disabled, and revoked identities are rejected', () => {
  const { state, faculty } = fixture();
  assert.throws(() => planQrScan(state, 'acc-admin-1', command('invalid-pass'), clock), rejects('invalid-identity'));
  state.accounts.find(account => account.facultyId === faculty.id)!.status = 'disabled';
  assert.throws(() => planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue), clock), rejects('inactive-pass'));
});

test('duplicate campus entry and exit without entry cannot contradict records', () => {
  const { state, faculty } = fixture();
  assert.throws(() => planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue), clock), rejects('duplicate-entry'));
  state.campusSessions = [];
  assert.throws(() => planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue, 'guardhouse-main', 'check-out'), clock), rejects('exit-without-entry'));
});

test('classroom entry needs campus entry and a permitted current assignment', () => {
  const { state, faculty, schedule } = fixture();
  const scan = command(faculty.qrCodeValue, 'classroom-' + schedule.roomId);
  const plan = planQrScan(state, 'acc-admin-1', scan, clock);
  assert.equal(plan.openLocationSession?.scheduleId, schedule.id);
  assert.equal(plan.event.purpose, 'classroom');
  assert.equal(state.locationSessions.length, 0, 'planning must not mutate state');
  for (const confirmation of ['declined', 'cancelled'] as const) {
    schedule.confirmation = confirmation;
    assert.throws(() => planQrScan(state, 'acc-admin-1', scan, clock), rejects('assignment-required'));
  }
  schedule.confirmation = 'accepted';
  state.campusSessions = [];
  assert.throws(() => planQrScan(state, 'acc-admin-1', scan, clock), rejects('campus-entry-required'));
});

test('a person cannot open two locations and campus exit closes their active location', () => {
  const { state, faculty, schedule } = fixture();
  const scan = command(faculty.qrCodeValue, 'classroom-' + schedule.roomId);
  const roomEntry = planQrScan(state, 'acc-admin-1', scan, clock);
  state.locationSessions.push(roomEntry.openLocationSession!);
  assert.throws(() => planQrScan(state, 'acc-admin-1', scan, clock), rejects('location-already-active'));
  const campusExit = planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue, 'guardhouse-main', 'check-out'), clock);
  assert.deepEqual(campusExit.closeLocationSessionIds, [roomEntry.openLocationSession!.id]);
  assert.ok(campusExit.closeCampusSessionId);
});

test('checkout uses the recorded location after the schedule ends', () => {
  const { state, faculty, schedule } = fixture();
  const station = 'classroom-' + schedule.roomId;
  const entry = planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue, station), clock);
  state.locationSessions.push(entry.openLocationSession!);
  const exit = planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue, station, 'check-out'), { ...clock, minutesFromMidnight: 1200 });
  assert.deepEqual(exit.closeLocationSessionIds, [entry.openLocationSession!.id]);
});

test('stale person revisions cannot create a new event', () => {
  const { state, faculty } = fixture();
  assert.throws(() => planQrScan(state, 'acc-admin-1', { ...command(faculty.qrCodeValue), expectedPersonRevision: 99 }, clock), rejects('stale-person'));
});

test('office entry and exit are separate from classroom assignment', () => {
  const { state, faculty } = fixture();
  const office = state.scanners.find(scanner => scanner.purpose === 'faculty-office')!;
  const entry = planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue, office.id), clock);
  assert.equal(entry.event.purpose, 'faculty-office');
  assert.equal(entry.openLocationSession?.scheduleId, null);
  state.locationSessions.push(entry.openLocationSession!);
  const exit = planQrScan(state, 'acc-admin-1', command(faculty.qrCodeValue, office.id, 'check-out'), clock);
  assert.deepEqual(exit.closeLocationSessionIds, [entry.openLocationSession!.id]);
  assert.equal(exit.closeCampusSessionId, null);
});

test('approved guests cannot use faculty-office or classroom scanners', () => {
  const { state } = fixture();
  const guest = state.accounts.find(account => account.role === 'guest' && account.status === 'active')!;
  const office = state.scanners.find(scanner => scanner.purpose === 'faculty-office')!;
  assert.throws(() => planQrScan(state, 'acc-admin-1', command(guest.qrCodeValue!, office.id), clock), rejects('faculty-only'));
});
