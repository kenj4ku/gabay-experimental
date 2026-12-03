import type { ClassSchedule, RoomStatus } from '../types/gabay';

export const DEMO_DATE = '2026-12-03';
export const DEMO_TIME = '07:30';
// Explicit fixture coverage. Unlisted room-days have no availability assertion.
const coveredRooms = new Set(['csd-1f-ecb-11', 'csd-1f-ecb-12', 'csd-2f-cl-2']);

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Manila', weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

const dateFormatter = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'full' });

export function getManilaTimeSnapshot(override: string | null, now = new Date()) {
  const parts = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  const isDemoOverride = override !== null && Number.isFinite(timeToMinutes(override));
  const dateISO = isDemoOverride ? DEMO_DATE : [parts.year, parts.month, parts.day].join('-');
  const time24 = isDemoOverride ? override : parts.hour + ':' + parts.minute;
  const timeWithSeconds = time24 + ':' + (isDemoOverride ? '00' : parts.second);
  return {
    dateISO, time24, timeWithSeconds, time12: format24To12(timeWithSeconds), isDemoOverride,
    dateReadable: dateFormatter.format(new Date(dateISO + 'T12:00:00+08:00')),
    minutesFromMidnight: timeToMinutes(time24),
  };
}

export type ManilaTimeSnapshot = ReturnType<typeof getManilaTimeSnapshot>;

export function timeToMinutes(time: string): number {
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

export function format24To12(value: string): string {
  const [hour, minute, seconds] = value.split(':');
  const h = Number(hour);
  return (h % 12 || 12) + ':' + minute + (seconds === undefined ? '' : ':' + seconds) + (h >= 12 ? ' PM' : ' AM');
}

export function isValidSchedule(schedule: ClassSchedule) {
  const date = new Date(schedule.localDate + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(schedule.localDate) && Number.isFinite(+date) &&
    date.toISOString().slice(0, 10) === schedule.localDate &&
    timeToMinutes(schedule.startTime) < timeToMinutes(schedule.endTime);
}

export function isActiveAssignment(schedule: ClassSchedule) {
  return isValidSchedule(schedule) && schedule.confirmation !== 'cancelled';
}

export function conflictingSchedules(schedule: ClassSchedule, all: readonly ClassSchedule[]) {
  if (!isActiveAssignment(schedule)) return [];
  return all.filter((other) => other.id !== schedule.id && other.localDate === schedule.localDate &&
    isActiveAssignment(other) && (other.roomId === schedule.roomId || other.facultyId === schedule.facultyId) &&
    timeToMinutes(other.startTime) < timeToMinutes(schedule.endTime) &&
    timeToMinutes(schedule.startTime) < timeToMinutes(other.endTime));
}

export function evaluateSingleSchedule(schedule: ClassSchedule, current: ManilaTimeSnapshot, all: readonly ClassSchedule[] = []) {
  const { dateISO, minutesFromMidnight: now } = current;
  const start = timeToMinutes(schedule.startTime);
  const end = timeToMinutes(schedule.endTime);
  const timeRelation = now < start ? 'before' : now < end ? 'during' : 'after';
  let status: RoomStatus = 'No class scheduled';
  let reason = 'No scheduled use at this time.';
  if (!isValidSchedule(schedule) || schedule.localDate !== dateISO) {
    status = 'Unknown';
    reason = 'No matching dated schedule.';
  } else if (!isActiveAssignment(schedule)) {
    reason = 'This instance was cancelled.';
  } else if (conflictingSchedules(schedule, all).length && timeRelation !== 'after') {
    status = 'Conflict';
    reason = 'Overlapping room or faculty assignment.';
  } else if (timeRelation === 'during') {
    status = schedule.confirmation === 'accepted' ? 'Scheduled' : 'Tentative';
    reason = 'Timetable evidence only. Physical occupancy is unknown.';
  }
  return { status, reason, timeRelation, isConfirmationOverdue: false };
}

export function evaluateRoomAvailability(roomId: string, all: readonly ClassSchedule[], clock: ManilaTimeSnapshot) {
  const rows = all.filter((s) => s.roomId === roomId && s.localDate === clock.dateISO);
  const covered = clock.dateISO === DEMO_DATE && coveredRooms.has(roomId);
  const sorted = rows.filter(isActiveAssignment).sort((a, b) => a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
  const now = clock.minutesFromMidnight;
  const active = sorted.filter((s) => timeToMinutes(s.startTime) <= now && now < timeToMinutes(s.endTime));
  const next = sorted.filter((s) => now < timeToMinutes(s.startTime));
  const current = active[0];
  const evaluation = current ? evaluateSingleSchedule(current, clock, all) : undefined;
  const status: RoomStatus = active.length > 1 ? 'Conflict' : evaluation?.status ?? (covered ? 'No class scheduled' : 'Unknown');
  return {
    roomId, status,
    statusReason: ({
      Unknown: 'Schedule coverage is unavailable.',
      Conflict: 'Overlapping room or faculty assignments require review.',
      Scheduled: 'Timetable assigns this room now. Physical occupancy is unknown.',
      Tentative: 'A tentative timetable entry is active. Physical occupancy is unknown.',
      'No class scheduled': 'No current class in the covered timetable. Physical occupancy is unknown.',
    })[status],
    isConfirmationOverdue: false,
    activeSchedule: active.length === 1 ? current : null,
    nextSchedule: next[0] ?? null,
    twoSlotDisplay: {
      mode: current ? 'current-and-next' : next.length ? 'next-two' : 'empty',
      primarySlot: current ? { label: active.length > 1 ? 'Conflicting Schedule' : 'Current Schedule', schedule: current }
        : next[0] ? { label: 'Next Schedule', schedule: next[0] } : null,
      secondarySlot: (active[1] ?? (current ? next[0] : next[1]))
        ? { label: active[1] ? 'Conflicting Schedule' : current ? 'Next Schedule' : 'Following Schedule',
            schedule: active[1] ?? (current ? next[0] : next[1]) }
        : null,
    },
  };
}
