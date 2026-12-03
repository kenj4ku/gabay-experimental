import type { ClassSchedule, FloorRoomSpace } from '../types/gabay';
import type { ManilaTimeSnapshot } from './availability';
import { conflictingSchedules, isActiveAssignment, timeToMinutes } from './availability.ts';

type LocationKind = 'guardhouse' | 'classroom' | 'office';
export type ScanDirection = 'in' | 'out';
export interface DemoLocation { id: string; label: string; kind: LocationKind }
export interface PresenceEvent {
  id: string;
  facultyId: string;
  location: DemoLocation;
  direction: ScanDirection;
  date: string;
  time: string;
  at: number;
  scheduleId?: string;
}
export type PolicyAction = 'hold' | 'extend' | 'release' | 'reassign';
interface PolicyEvent {
  scheduleId: string;
  date: string;
  action: PolicyAction;
  actorId: string;
  at: number;
  destination?: string;
}
export interface RoomUseData {
  presence: PresenceEvent[];
  decisions: PolicyEvent[];
}
export const emptyRoomUse = (): RoomUseData => ({ presence: [], decisions: [] });
export const guardhouse: DemoLocation = { id: 'guard-house', label: 'Guard House', kind: 'guardhouse' };

export function getDemoRoomLocations(rooms: readonly FloorRoomSpace[]): DemoLocation[] {
  return rooms.filter((room) => (room.isClassroom && room.interactive) || room.kind === 'office')
    .map((room) => ({ id: room.id, label: room.label, kind: room.kind === 'office' ? 'office' : 'classroom' }));
}

function timestamp(date: string, time: string): number {
  return Date.parse(date + 'T' + (time.length === 5 ? time + ':00' : time) + '+08:00');
}

function clockTime(clock: ManilaTimeSnapshot) {
  return timestamp(clock.dateISO, clock.timeWithSeconds);
}

export function scanLocation(data: RoomUseData, facultyId: string, location: DemoLocation,
  direction: ScanDirection, clock: ManilaTimeSnapshot, schedules: readonly ClassSchedule[]) {
  const at = clockTime(clock);
  const events = data.presence.filter((event) => event.facultyId === facultyId);
  const campus = events.find((event) => event.location.kind === 'guardhouse');
  const indoor = events.find((event) => event.location.kind !== 'guardhouse');
  const last = location.kind === 'guardhouse' ? campus : indoor;
  const reject = (message: string) => ({ ok: false as const, message });
  if (!facultyId || !location.id || !Number.isFinite(at)) return reject('Invalid demo scan.');
  if (events[0] && events[0].at > at) return reject('Advance the demo clock before recording another event.');
  if (last?.location.id === location.id && last.direction === direction) return reject('Duplicate check-in or checkout ignored.');
  if (location.kind !== 'guardhouse' && campus?.direction !== 'in') return reject('Record supervised guardhouse entry first.');
  if (direction === 'out' && (last?.direction !== 'in' || last.location.id !== location.id)) {
    return reject('No matching check-in at this location.');
  }
  if (location.kind !== 'guardhouse' && direction === 'in' && indoor?.direction === 'in') {
    return reject('Check out of the previously recorded room before checking in elsewhere.');
  }
  if (location.kind === 'guardhouse' && direction === 'out' && indoor?.direction === 'in') {
    return reject('Record indoor checkout before guardhouse exit.');
  }

  const candidates = location.kind === 'classroom' ? schedules.filter((schedule) =>
    schedule.facultyId === facultyId && schedule.roomId === location.id && schedule.localDate === clock.dateISO &&
    isActiveAssignment(schedule) && timeToMinutes(schedule.startTime) <= clock.minutesFromMidnight &&
    clock.minutesFromMidnight < timeToMinutes(schedule.endTime)) : [];
  const match = candidates.length === 1 && !conflictingSchedules(candidates[0], schedules).length ? candidates[0] : undefined;
  const event: PresenceEvent = {
    id: 'presence-' + (data.presence.length + 1), facultyId, location, direction,
    date: clock.dateISO, time: clock.timeWithSeconds, at,
    scheduleId: direction === 'out' ? last?.scheduleId : match?.id,
  };
  return { ok: true as const, event, data: { ...data, presence: [event, ...data.presence] }, message:
    `Demo ${direction === 'in' ? 'check-in' : 'checkout'} recorded at ${location.label}.` };
}

export function applyRoomDecisions(schedules: readonly ClassSchedule[], data: RoomUseData, clock: ManilaTimeSnapshot) {
  const at = clockTime(clock);
  return schedules.map((schedule) => {
    const decision = data.decisions.find((item) => item.scheduleId === schedule.id && item.date === schedule.localDate &&
      item.at <= at && (item.action === 'release' || item.action === 'reassign'));
    if (!decision) return schedule;
    return decision.action === 'release' ? { ...schedule, confirmation: 'cancelled' as const }
      : { ...schedule, roomId: decision.destination! };
  });
}

export function evaluateRoomUse(schedule: ClassSchedule, data: RoomUseData, clock: ManilaTimeSnapshot) {
  const at = clockTime(clock);
  const start = timestamp(schedule.localDate, schedule.startTime);
  const end = timestamp(schedule.localDate, schedule.endTime);
  const records = data.presence.filter((item) => item.scheduleId === schedule.id && item.date === schedule.localDate &&
    item.at <= at && item.at <= end);
  const wasCheckedIn = records.some((item) => item.direction === 'in');
  const checkedOut = records[0]?.direction === 'out';
  const decisions = data.decisions.filter((item) => item.scheduleId === schedule.id && item.date === schedule.localDate && item.at <= at);
  const held = decisions.some((item) => item.action === 'hold');
  const extended = decisions.some((item) => item.action === 'extend');
  const deadline = Math.min(end, start + (extended ? 60 : 30) * 60_000);
  const phase = !isActiveAssignment(schedule) ? 'Cancelled or released'
    : at >= end ? (wasCheckedIn && checkedOut ? 'Closed · checkout recorded' : 'Closed · room use unconfirmed')
    : at < start ? 'Upcoming'
    : checkedOut ? 'Checkout recorded'
    : wasCheckedIn ? 'Check-in recorded'
    : at >= deadline ? 'No-show / room use unconfirmed'
    : held ? (extended ? 'Coordinator extension active' : 'Professor hold active')
    : 'Awaiting check-in';
  return { phase, checkedIn: wasCheckedIn, held, extended, decisions, deadline, start, end };
}

export function decideRoomUse(data: RoomUseData, schedule: ClassSchedule, action: PolicyAction,
  actor: { id: string; role: string; facultyId?: string }, clock: ManilaTimeSnapshot,
  schedules: readonly ClassSchedule[], rooms: readonly FloorRoomSpace[], destination?: string) {
  const at = clockTime(clock);
  const summary = evaluateRoomUse(schedule, data, clock);
  const reject = (message: string) => ({ ok: false as const, message });
  if (!isActiveAssignment(schedule) || schedule.localDate !== clock.dateISO || at < summary.start || at >= summary.end) {
    return reject('This demonstration action requires an active timeslot.');
  }
  if (data.decisions.some((item) => item.scheduleId === schedule.id && (item.action === action || item.at > at))) {
    return reject('This action was already recorded or the demo clock was moved backwards.');
  }
  if (summary.checkedIn) return reject('A check-in is already recorded for this slot.');
  if (summary.decisions.some((item) => item.action === 'reassign' || item.action === 'release')) return reject('A coordinator decision is already recorded.');
  if (action === 'hold') {
    if (actor.role !== 'faculty' || actor.facultyId !== schedule.facultyId) return reject('Only the assigned professor can authorize the initial hold.');
    if (at >= summary.deadline || summary.deadline >= summary.end) return reject('There is no remaining initial hold window to authorize.');
  } else {
    if (actor.role !== 'admin') return reject('Demo coordinator approval is required.');
    if (action === 'extend' && (!summary.held || summary.extended || at >= summary.deadline || summary.deadline >= summary.end)) {
      return reject('A live professor hold and time remaining are required for the one extension.');
    }
    if ((action === 'release' || action === 'reassign') && at < summary.deadline) {
      return reject('Scheduled classroom priority is still active.');
    }
    if (action === 'reassign') {
      if (!destination || destination === schedule.roomId || !rooms.some((room) => room.id === destination && room.isClassroom && room.interactive)) {
        return reject('Choose another mapped classroom.');
      }
      if (conflictingSchedules({ ...schedule, roomId: destination }, schedules).length) return reject('Reassignment would conflict with another scheduled assignment.');
    }
  }

  const item: PolicyEvent = { scheduleId: schedule.id, date: schedule.localDate, action, actorId: actor.id, at, destination };
  return { ok: true as const, data: { ...data, decisions: [item, ...data.decisions] }, message: 'Demo decision recorded: ' + action + '.' };
}
