import type { ClassSchedule, FacultyMember, FloorRoomSpace, UserAccount } from '../src/types/gabay.ts';

export type ScannerPurpose = 'guardhouse' | 'faculty-office' | 'classroom';
export type ScanAction = 'check-in' | 'check-out';

export interface ScannerStation {
  id: string;
  name: string;
  purpose: ScannerPurpose;
  locationId: string;
  enabled: boolean;
  operatorAccountIds: string[];
  allowedActions: ScanAction[];
}

export interface CampusSession {
  id: string;
  personId: string;
  startedAt: string;
  endedAt: string | null;
  entryScannerId: string;
}

export interface LocationSession {
  id: string;
  personId: string;
  purpose: 'faculty-office' | 'classroom';
  locationId: string;
  scheduleId: string | null;
  startedAt: string;
  endedAt: string | null;
  entryScannerId: string;
}

export type ScanAccount = Pick<UserAccount,
  'id' | 'fullName' | 'role' | 'status' | 'facultyId' | 'qrActive' | 'qrCodeValue'>;

/** Loaded by the API inside the transaction that will commit the resulting plan. */
export interface ScanSnapshot {
  accounts: ScanAccount[];
  faculty: Pick<FacultyMember, 'id' | 'name' | 'qrCodeValue' | 'qrActive'>[];
  rooms: Pick<FloorRoomSpace, 'id' | 'kind' | 'isClassroom'>[];
  schedules: ClassSchedule[];
  scanners: ScannerStation[];
  campusSessions: CampusSession[];
  locationSessions: LocationSession[];
  personRevisions: Record<string, number>;
}

export interface ScanCommand {
  requestId: string;
  scannerId: string;
  qrValue: string;
  action: ScanAction;
  expectedPersonRevision?: number;
}

export interface RecordedScanEvent {
  id: string;
  requestId: string;
  operatorAccountId: string;
  scannerId: string;
  personId: string;
  personName: string;
  accountRole: 'faculty' | 'guest';
  purpose: ScannerPurpose;
  locationId: string;
  action: ScanAction;
  occurredAt: string;
  scheduleId: string | null;
  personRevision: number;
  closedLocationSessionIds: string[];
}

export interface LastRecordedLocation {
  personId: string;
  purpose: ScannerPurpose;
  locationId: string;
  action: ScanAction;
  occurredAt: string;
  eventId: string;
}

export interface ScanPlan {
  event: RecordedScanEvent;
  openCampusSession: CampusSession | null;
  closeCampusSessionId: string | null;
  openLocationSession: LocationSession | null;
  closeLocationSessionIds: string[];
  lastRecordedLocation: LastRecordedLocation;
}

export class ScanValidationError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 409) {
    super(message);
    this.name = 'ScanValidationError';
    this.code = code;
    this.status = status;
  }
}

/**
 * Pure validation and event planning. The caller supplies the authenticated actor and
 * server clock, deduplicates requestId, then commits every returned mutation atomically.
 * Rejected scans produce no state mutations. The API may append a separate audit record.
 */
export function planQrScan(
  snapshot: ScanSnapshot,
  operatorAccountId: string,
  command: ScanCommand,
  clock: { occurredAt: string; minutesFromMidnight: number },
): ScanPlan {
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(command.requestId ?? '') ||
      !['check-in', 'check-out'].includes(command.action) ||
      typeof command.qrValue !== 'string' || !command.qrValue.trim() || command.qrValue.length > 512) {
    throw new ScanValidationError('invalid-command', 'Provide a QR value, explicit entry or exit action, and a valid request identifier.', 400);
  }

  const operator = snapshot.accounts.find(account => account.id === operatorAccountId);
  const scanner = snapshot.scanners.find(station => station.id === command.scannerId);
  if (!operator || operator.status !== 'active' || !scanner?.enabled ||
      !scanner.operatorAccountIds.includes(operatorAccountId) || !scanner.allowedActions.includes(command.action)) {
    throw new ScanValidationError('scanner-forbidden', 'This account is not authorized for this scanner and action.', 403);
  }

  const value = command.qrValue.trim().toUpperCase();
  const faculty = snapshot.faculty.find(member => member.qrCodeValue.toUpperCase() === value);
  const account = faculty
    ? snapshot.accounts.find(candidate => candidate.role === 'faculty' && candidate.facultyId === faculty.id)
    : snapshot.accounts.find(candidate => candidate.qrCodeValue?.toUpperCase() === value);
  if (!account || !['faculty', 'guest'].includes(account.role)) {
    throw new ScanValidationError('invalid-identity', 'This QR does not identify an authorized faculty member or approved guest.', 400);
  }
  if (account.status !== 'active' || !account.qrActive || (faculty && !faculty.qrActive)) {
    throw new ScanValidationError('inactive-pass', 'This account or QR pass is pending, disabled, or revoked.', 403);
  }
  if (account.role === 'faculty' && !faculty) {
    throw new ScanValidationError('invalid-identity', 'The faculty pass has no matching faculty profile.', 400);
  }
  if (account.role === 'guest' && scanner.purpose !== 'guardhouse') {
    throw new ScanValidationError('faculty-only', 'Office and classroom scanners require a faculty pass.', 403);
  }

  const personId = faculty?.id ?? account.id;
  const revision = snapshot.personRevisions[personId] ?? 0;
  if (command.expectedPersonRevision !== undefined && command.expectedPersonRevision !== revision) {
    throw new ScanValidationError('stale-person', 'This person’s records changed. Review the latest status before scanning again.');
  }
  const campusSessions = snapshot.campusSessions.filter(session => session.personId === personId && !session.endedAt);
  const locationSessions = snapshot.locationSessions.filter(session => session.personId === personId && !session.endedAt);
  if (campusSessions.length > 1 || locationSessions.length > 1 || (!campusSessions.length && locationSessions.length)) {
    throw new ScanValidationError('inconsistent-session', 'The recorded sessions need administrator review before another scan.');
  }
  const campusSession = campusSessions[0];
  const locationSession = locationSessions[0];
  const event: RecordedScanEvent = {
    id: `event-${command.requestId}`,
    requestId: command.requestId,
    operatorAccountId,
    scannerId: scanner.id,
    personId,
    personName: faculty?.name ?? account.fullName,
    accountRole: account.role as 'faculty' | 'guest',
    purpose: scanner.purpose,
    locationId: scanner.locationId,
    action: command.action,
    occurredAt: clock.occurredAt,
    scheduleId: null,
    personRevision: revision + 1,
    closedLocationSessionIds: [],
  };
  const plan: ScanPlan = {
    event,
    openCampusSession: null,
    closeCampusSessionId: null,
    openLocationSession: null,
    closeLocationSessionIds: [],
    lastRecordedLocation: {
      personId, purpose: scanner.purpose, locationId: scanner.locationId,
      action: command.action, occurredAt: clock.occurredAt, eventId: event.id,
    },
  };

  if (scanner.purpose === 'guardhouse') {
    if (command.action === 'check-in') {
      if (campusSession) throw new ScanValidationError('duplicate-entry', 'A campus entry is already recorded.');
      plan.openCampusSession = {
        id: `campus-${command.requestId}`, personId, startedAt: clock.occurredAt,
        endedAt: null, entryScannerId: scanner.id,
      };
    } else {
      if (!campusSession) throw new ScanValidationError('exit-without-entry', 'No active campus entry is recorded.');
      plan.closeCampusSessionId = campusSession.id;
      plan.closeLocationSessionIds = locationSessions.map(session => session.id);
      event.closedLocationSessionIds = plan.closeLocationSessionIds;
    }
    return plan;
  }

  const room = snapshot.rooms.find(candidate => candidate.id === scanner.locationId);
  if (!room || (scanner.purpose === 'classroom' ? !room.isClassroom : room.kind !== 'office')) {
    throw new ScanValidationError('invalid-station', 'This scanner has no valid office or classroom location.', 403);
  }
  if (!campusSession) throw new ScanValidationError('campus-entry-required', 'Record campus entry at the guardhouse first.');
  if (command.action === 'check-out') {
    if (!locationSession || locationSession.locationId !== scanner.locationId || locationSession.purpose !== scanner.purpose) {
      throw new ScanValidationError('location-exit-without-entry', 'No matching active check-in exists at this location.');
    }
    plan.closeLocationSessionIds = [locationSession.id];
    event.closedLocationSessionIds = plan.closeLocationSessionIds;
    event.scheduleId = locationSession.scheduleId;
    return plan;
  }
  if (locationSession) throw new ScanValidationError('location-already-active', 'Check out of the recorded location before checking in again.');

  let scheduleId: string | null = null;
  if (scanner.purpose === 'classroom') {
    const assignment = snapshot.schedules.find(schedule => {
      const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
      return schedule.facultyId === personId && schedule.roomId === scanner.locationId &&
        schedule.confirmation !== 'cancelled' && schedule.confirmation !== 'declined' &&
        clock.minutesFromMidnight >= minutes(schedule.startTime) && clock.minutesFromMidnight < minutes(schedule.endTime);
    });
    if (!assignment) throw new ScanValidationError('assignment-required', 'No permitted class assignment is active for this faculty member and classroom.', 403);
    if (snapshot.locationSessions.some(session => !session.endedAt && session.purpose === 'classroom' && session.locationId === scanner.locationId)) {
      throw new ScanValidationError('classroom-in-use', 'Another classroom-use session is already recorded here.');
    }
    scheduleId = assignment.id;
  }
  event.scheduleId = scheduleId;
  plan.openLocationSession = {
    id: `location-${command.requestId}`, personId, purpose: scanner.purpose,
    locationId: scanner.locationId, scheduleId, startedAt: clock.occurredAt,
    endedAt: null, entryScannerId: scanner.id,
  };
  return plan;
}
