import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateRoomAvailability, evaluateSingleSchedule } from '../src/utils/availability.ts';
import { createServerState } from './seed.ts';

test('declined ECB 12 remains reserved and never requests another professor response', () => {
  const schedules = createServerState(new Date('2026-12-08T00:15:00Z')).schedules;
  const assignment = schedules.find(s => s.roomId === 'csd-1f-ecb-12' && s.confirmation === 'declined')!;
  const future = evaluateRoomAvailability(assignment.roomId, schedules, 8 * 60 + 15);
  assert.equal(future.status, 'No active schedule');
  assert.match(future.statusReason, /reserved pending administrator cancellation/);
  assert.doesNotMatch(future.statusReason, /awaiting professor/i);
  const active = evaluateRoomAvailability(assignment.roomId, schedules, 14 * 60 + 15);
  assert.equal(active.status, 'Release pending');
  assert.equal(active.activeSchedule?.id, assignment.id);
  assert.equal(evaluateRoomAvailability(assignment.roomId, schedules, 15 * 60 + 30).status, 'No active schedule');
});

test('assignment response states share the same time boundaries and overdue threshold', () => {
  const assignment = createServerState(new Date()).schedules[0];
  const base = { ...assignment, startTime: '08:00', endTime: '09:00' };
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'pending' }, 509).isConfirmationOverdue, false);
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'pending' }, 510).isConfirmationOverdue, true);
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'accepted' }, 510).status, 'Scheduled');
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'declined' }, 510).status, 'Release pending');
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'cancelled' }, 510).status, 'No active schedule');
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'accepted' }, 479).status, 'No active schedule');
  assert.equal(evaluateSingleSchedule({ ...base, confirmation: 'accepted' }, 540).status, 'No active schedule');
});
