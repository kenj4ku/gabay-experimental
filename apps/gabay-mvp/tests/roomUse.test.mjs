import test from 'node:test';
import assert from 'node:assert/strict';
import { DEMO_DATE, evaluateRoomAvailability, conflictingSchedules, getManilaTimeSnapshot, isValidSchedule } from '../src/utils/availability.ts';
import { applyRoomDecisions, decideRoomUse, emptyRoomUse, evaluateRoomUse, guardhouse, scanLocation } from '../src/utils/roomUse.ts';

const schedule = { id: 'slot', localDate: DEMO_DATE, roomId: 'csd-1f-ecb-11', facultyId: 'synthetic-a',
  subjectCode: 'DEMO', subjectTitle: 'Demo class', block: 'A', startTime: '07:30', endTime: '09:00', confirmation: 'accepted' };
const clock = (time) => getManilaTimeSnapshot(time);
const room = { id: schedule.roomId, label: 'Demo classroom', kind: 'classroom' };
const office = { id: 'demo-office', label: 'Demo office', kind: 'office' };
const professor = { role: 'faculty', id: 'user-a', facultyId: schedule.facultyId };
const coordinator = { role: 'admin', id: 'coordinator' };
const alternate = { id: 'alternate', isClassroom: true, interactive: true };
const event = (data, location, direction, time) => scanLocation(data, schedule.facultyId, location, direction, clock(time), [schedule]);
const decision = (data, action, actor, time, destination, assignments = [schedule]) =>
  decideRoomUse(data, schedule, action, actor, clock(time), assignments, [alternate], destination);

test('Manila midnight, dated coverage, and timetable boundaries', () => {
  assert.equal(getManilaTimeSnapshot(null, new Date('2026-12-02T15:59:00Z')).dateISO, '2026-12-02');
  const midnight = getManilaTimeSnapshot(null, new Date('2026-12-02T16:00:00Z'));
  assert.equal(midnight.dateISO, DEMO_DATE);
  assert.equal(midnight.time24, '00:00');
  assert.equal(evaluateRoomAvailability(room.id, [schedule], clock('07:29')).status, 'No class scheduled');
  assert.equal(evaluateRoomAvailability(room.id, [schedule], clock('07:30')).status, 'Scheduled');
  assert.equal(evaluateRoomAvailability(room.id, [schedule], clock('09:00')).status, 'No class scheduled');
  assert.equal(evaluateRoomAvailability(room.id, [schedule], { ...clock('07:30'), dateISO: '2026-12-04' }).status, 'Unknown');
  assert.equal(evaluateRoomAvailability('uncovered', [], clock('07:30')).status, 'Unknown');
  const partial = { ...schedule, roomId: 'uncovered' };
  assert.equal(evaluateRoomAvailability('uncovered', [partial], clock('06:00')).status, 'Unknown');
});

test('conflicts match room or faculty and ignore cancelled instances and adjacent classes', () => {
  const overlap = { ...schedule, id: 'same-faculty', roomId: 'another' };
  const sameRoom = { ...schedule, id: 'same-room', facultyId: 'other' };
  assert.equal(conflictingSchedules(schedule, [schedule, overlap, sameRoom]).length, 2);
  assert.equal(conflictingSchedules(schedule, [{ ...overlap, startTime: '09:00', endTime: '10:00' }]).length, 0);
  assert.equal(evaluateRoomAvailability(room.id, [schedule, overlap], clock('08:00')).status, 'Conflict');
  assert.equal(evaluateRoomAvailability(room.id, [{ ...schedule, confirmation: 'cancelled' }], clock('08:00')).status, 'No class scheduled');
  assert.equal(evaluateRoomAvailability(room.id, [{ ...schedule, confirmation: 'declined' }], clock('08:00')).status, 'Tentative');
  assert.equal(isValidSchedule({ ...schedule, localDate: '2026-02-30' }), false);
  assert.equal(isValidSchedule({ ...schedule, endTime: '07:30' }), false);
});

test('guardhouse, classroom and office events require explicit matching transitions', () => {
  let data = emptyRoomUse();
  assert.equal(event(data, room, 'in', '07:30').ok, false);
  assert.equal(event(data, { ...room, id: '' }, 'in', '07:30').ok, false);
  data = event(data, guardhouse, 'in', '07:30').data;
  assert.equal(event(data, guardhouse, 'in', '07:31').ok, false);
  assert.equal(event(data, guardhouse, 'out', '07:29').ok, false);
  const entered = event(data, room, 'in', '07:35');
  assert.equal(entered.event.scheduleId, schedule.id);
  data = entered.data;
  assert.equal(event(data, room, 'in', '07:36').ok, false);
  assert.equal(event(data, office, 'in', '07:40').ok, false);
  assert.equal(event(data, guardhouse, 'out', '08:00').ok, false);
  assert.equal(evaluateRoomUse(schedule, data, clock('09:00')).phase, 'Closed · room use unconfirmed');
  data = event(data, room, 'out', '08:50').data;
  assert.equal(evaluateRoomUse(schedule, data, clock('09:00')).phase, 'Closed · checkout recorded');
  data = event(data, office, 'in', '09:00').data;
  assert.equal(data.presence[0].scheduleId, undefined);
  data = event(data, office, 'out', '09:10').data;
  data = event(data, guardhouse, 'out', '09:30').data;
  assert.equal(data.presence.length, 6);
});

test('no-show and one coordinator extension respect priority and closure', () => {
  const initial = emptyRoomUse();
  assert.equal(evaluateRoomUse(schedule, initial, clock('07:59')).phase, 'Awaiting check-in');
  assert.equal(evaluateRoomUse(schedule, initial, clock('08:00')).phase, 'No-show / room use unconfirmed');
  assert.equal(decision(initial, 'hold', coordinator, '07:31').ok, false);
  assert.equal(decision(initial, 'extend', coordinator, '07:31').ok, false);
  assert.equal(decision(initial, 'release', coordinator, '07:59').ok, false);
  const held = decision(initial, 'hold', professor, '07:31').data;
  assert.equal(evaluateRoomUse(schedule, held, clock('07:59')).phase, 'Professor hold active');
  assert.equal(decision(held, 'extend', professor, '07:45').ok, false);
  const extended = decision(held, 'extend', coordinator, '07:45').data;
  assert.equal(decision(extended, 'extend', coordinator, '07:46').ok, false);
  assert.equal(evaluateRoomUse(schedule, extended, clock('08:00')).phase, 'Coordinator extension active');
  assert.equal(evaluateRoomUse(schedule, extended, clock('08:30')).phase, 'No-show / room use unconfirmed');
  assert.equal(applyRoomDecisions([schedule], extended, clock('08:31'))[0].roomId, room.id);
  assert.equal(decision(extended, 'release', professor, '08:31').ok, false);
  const released = decision(extended, 'release', coordinator, '08:31').data;
  assert.equal(applyRoomDecisions([schedule], released, clock('08:31'))[0].confirmation, 'cancelled');
  assert.equal(evaluateRoomUse(schedule, extended, clock('09:00')).phase, 'Closed · room use unconfirmed');
  assert.equal(decision(extended, 'reassign', coordinator, '08:30', alternate.id,
    [schedule, { ...schedule, id: 'existing', roomId: alternate.id }]).ok, false);
  const moved = decision(extended, 'reassign', coordinator, '08:31', alternate.id).data;
  assert.equal(applyRoomDecisions([schedule], moved, clock('08:31'))[0].roomId, alternate.id);
});
