import type { ClassSchedule, RoomStatus } from '../types/gabay';

export function getRoomStatusLabel(status: RoomStatus, overdue = false): string {
  if (status === 'Release pending') return 'Scheduled \u00b7 Release pending';
  if (status === 'Pending') return overdue ? 'Scheduled \u00b7 Response overdue' : 'Scheduled \u00b7 Awaiting response';
  return status;
}

export interface ManilaTimeSnapshot {
  dateISO: string;
  dateReadable: string;
  time24: string;
  timeWithSeconds: string;
  time12: string;
  minutesFromMidnight: number;
  isDemoOverride: boolean;
}

export function getManilaTimeSnapshot(demoTimeOverride: string | null, now = new Date()): ManilaTimeSnapshot {
  const dateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const readableFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const dateISO = dateFormatter.format(now);
  const dateReadable = readableFormatter.format(now);

  if (demoTimeOverride && /^\d{2}:\d{2}$/.test(demoTimeOverride)) {
    const [hh, mm] = demoTimeOverride.split(':').map(Number);
    const minutesFromMidnight = hh * 60 + mm;
    return {
      dateISO,
      dateReadable,
      time24: demoTimeOverride,
      timeWithSeconds: `${demoTimeOverride}:00`,
      time12: format24To12(`${demoTimeOverride}:00`),
      minutesFromMidnight,
      isDemoOverride: true,
    };
  }

  const timeWithSeconds = timeFormatter.format(now);
  const [hhStr, mmStr] = timeWithSeconds.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  return {
    dateISO,
    dateReadable,
    time24: `${hhStr}:${mmStr}`,
    timeWithSeconds,
    time12: format24To12(timeWithSeconds),
    minutesFromMidnight: hh * 60 + mm,
    isDemoOverride: false,
  };
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function format24To12(timeStr: string): string {
  const parts = timeStr.split(':');
  const h = Number(parts[0]);
  const m = parts[1] ?? '00';
  const s = parts[2];
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return s !== undefined ? `${h12}:${m}:${s} ${period}` : `${h12}:${m} ${period}`;
}

export interface EvaluatedScheduleStatus {
  status: RoomStatus;
  reason: string;
  isConfirmationOverdue: boolean;
  timeRelation: 'before' | 'during' | 'after';
}

export function evaluateSingleSchedule(
  schedule: ClassSchedule,
  currentMinutes: number
): EvaluatedScheduleStatus {
  const start = timeToMinutes(schedule.startTime);
  const end = timeToMinutes(schedule.endTime);

  let timeRelation: 'before' | 'during' | 'after' = 'before';
  if (currentMinutes >= start && currentMinutes < end) {
    timeRelation = 'during';
  } else if (currentMinutes >= end) {
    timeRelation = 'after';
  }

  if (timeRelation === 'before') {
    return {
      status: 'No active schedule',
      reason: schedule.confirmation === 'declined'
        ? 'Future assignment reserved pending administrator cancellation.'
        : 'Upcoming assignment. Scheduled start time has not arrived.',
      isConfirmationOverdue: false,
      timeRelation,
    };
  }

  if (schedule.confirmation === 'declined' && timeRelation !== 'after') {
    return {
      status: 'Release pending',
      reason: 'Professor declined. Assignment remains reserved pending administrator cancellation.',
      isConfirmationOverdue: false,
      timeRelation,
    };
  }

  if (schedule.confirmation === 'cancelled') {
    return {
      status: 'No active schedule',
      reason: 'Scheduled class has been cancelled.',
      isConfirmationOverdue: false,
      timeRelation,
    };
  }

  if (schedule.confirmation === 'accepted') {
    if (timeRelation === 'during') {
      return {
        status: 'Scheduled',
        reason: 'Scheduled class accepted by professor. Physical room use is unconfirmed.',
        isConfirmationOverdue: false,
        timeRelation,
      };
    }
    return {
      status: 'No active schedule',
      reason: 'Scheduled class has ended. Physical vacancy is unconfirmed.',
      isConfirmationOverdue: false,
      timeRelation,
    };
  }

  if (timeRelation === 'during') {
    return {
      status: 'Pending',
      reason: 'Scheduled assignment remains reserved; awaiting professor response.',
      isConfirmationOverdue: currentMinutes >= start + 30,
      timeRelation,
    };
  }

  return {
    status: 'No active schedule',
    reason: 'Schedule ended without confirmation. Physical vacancy is unconfirmed.',
    isConfirmationOverdue: false,
    timeRelation,
  };
}

export interface RoomTwoSlotDisplay {
  mode: 'current-and-next' | 'next-two' | 'empty';
  primarySlot: { label: 'Current Schedule' | 'Next Schedule'; schedule: ClassSchedule } | null;
  secondarySlot: { label: 'Next Schedule' | 'Following Schedule'; schedule: ClassSchedule } | null;
}

/**
 * Section 4 Room Schedule Display Logic:
 * - Never display completed classes as upcoming.
 * - If a class is currently happening (start <= now < end), show Current Schedule + Next Schedule.
 * - If no class is currently happening, show Next Schedule + Following Schedule.
 * - If no upcoming classes exist, return empty mode.
 */
export function getRoomCurrentAndNextSchedules(
  roomId: string,
  allSchedules: ClassSchedule[],
  currentMinutes: number
): RoomTwoSlotDisplay {
  const roomSchedules = allSchedules
    .filter((s) => s.roomId === roomId && s.confirmation !== 'cancelled')
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const currentClass =
    roomSchedules.find((s) => {
      const start = timeToMinutes(s.startTime);
      const end = timeToMinutes(s.endTime);
      return currentMinutes >= start && currentMinutes < end;
    }) ?? null;

  const upcomingClasses = roomSchedules.filter(
    (s) => timeToMinutes(s.startTime) > currentMinutes
  );

  if (currentClass) {
    return {
      mode: 'current-and-next',
      primarySlot: { label: 'Current Schedule', schedule: currentClass },
      secondarySlot: upcomingClasses[0]
        ? { label: 'Next Schedule', schedule: upcomingClasses[0] }
        : null,
    };
  }

  if (upcomingClasses.length > 0) {
    return {
      mode: 'next-two',
      primarySlot: { label: 'Next Schedule', schedule: upcomingClasses[0] },
      secondarySlot: upcomingClasses[1]
        ? { label: 'Following Schedule', schedule: upcomingClasses[1] }
        : null,
    };
  }

  return {
    mode: 'empty',
    primarySlot: null,
    secondarySlot: null,
  };
}

export interface RoomAvailabilitySummary {
  roomId: string;
  status: RoomStatus;
  statusReason: string;
  isConfirmationOverdue: boolean;
  activeSchedule: ClassSchedule | null;
  nextSchedule: ClassSchedule | null;
  twoSlotDisplay: RoomTwoSlotDisplay;
}

export function evaluateRoomAvailability(
  roomId: string,
  allSchedules: ClassSchedule[],
  currentMinutes: number
): RoomAvailabilitySummary {
  const todaySchedules = allSchedules
    .filter((s) => s.roomId === roomId)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const twoSlotDisplay = getRoomCurrentAndNextSchedules(
    roomId,
    allSchedules,
    currentMinutes
  );

  if (todaySchedules.length === 0) {
    return {
      roomId,
      status: 'No active schedule',
      statusReason: 'No class scheduled for today.',
      isConfirmationOverdue: false,
      activeSchedule: null,
      nextSchedule: null,
      twoSlotDisplay,
    };
  }

  const currentWindowSchedules = todaySchedules.filter((s) => {
    const start = timeToMinutes(s.startTime);
    const end = timeToMinutes(s.endTime);
    return currentMinutes >= start && currentMinutes < end;
  });

  if (currentWindowSchedules.length > 0) {
    for (const s of currentWindowSchedules) {
      const ev = evaluateSingleSchedule(s, currentMinutes);
      if (ev.status === 'Scheduled' || (ev.status === 'Pending' || ev.status === 'Release pending')) {
        const nextSchedule =
          todaySchedules.find((n) => timeToMinutes(n.startTime) > currentMinutes) ?? null;
        return {
          roomId,
          status: ev.status,
          statusReason: ev.reason,
          isConfirmationOverdue: ev.isConfirmationOverdue,
          activeSchedule: s,
          nextSchedule,
          twoSlotDisplay,
        };
      }
    }
    const declinedOrCancelled = currentWindowSchedules[0];
    const ev = evaluateSingleSchedule(declinedOrCancelled, currentMinutes);
    const nextSchedule =
      todaySchedules.find((n) => timeToMinutes(n.startTime) > currentMinutes) ?? null;
    return {
      roomId,
      status: ev.status,
      statusReason: ev.reason,
      isConfirmationOverdue: false,
      activeSchedule: declinedOrCancelled,
      nextSchedule,
      twoSlotDisplay,
    };
  }

  const upcomingSchedules = todaySchedules.filter(
    (s) => timeToMinutes(s.startTime) > currentMinutes
  );

  if (upcomingSchedules.length > 0) {
    const next = upcomingSchedules[0];
    const nextActive = upcomingSchedules.find(
      (s) => s.confirmation !== 'cancelled'
    );
    if (nextActive) {
      return {
        roomId,
        status: 'No active schedule',
        statusReason:
          nextActive.confirmation === 'accepted'
            ? `Confirmed upcoming class (${format24To12(nextActive.startTime)}) - awaiting start time.`
            : nextActive.confirmation === 'declined'
              ? `Upcoming assignment (${format24To12(nextActive.startTime)}) reserved pending administrator cancellation. Professor response: declined.`
              : `Upcoming class (${format24To12(nextActive.startTime)}) awaiting professor confirmation.`,
        isConfirmationOverdue: false,
        activeSchedule: null,
        nextSchedule: nextActive,
        twoSlotDisplay,
      };
    }

    return {
      roomId,
      status: 'No active schedule',
      statusReason: 'Remaining scheduled classes today were cancelled.',
      isConfirmationOverdue: false,
      activeSchedule: null,
      nextSchedule: next,
      twoSlotDisplay,
    };
  }

  return {
    roomId,
    status: 'No active schedule',
    statusReason: 'All scheduled classes have ended. Physical vacancy is unconfirmed.',
    isConfirmationOverdue: false,
    activeSchedule: null,
    nextSchedule: null,
    twoSlotDisplay,
  };
}
