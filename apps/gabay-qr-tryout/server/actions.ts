import { randomUUID } from 'node:crypto';
import type {
  CampusBuildingOrFacility, ClassSchedule, ConsultationSlot, FacultyMember,
  FloorRoomSpace, ProfessorConfirmation, UserAccount,
} from '../src/types/gabay.ts';
import type { ActionResult, ServerState } from './model.ts';
import { ScanValidationError } from './qrDomain.ts';
import { createServerState } from './seed.ts';

const confirmations = ['pending', 'accepted', 'declined', 'cancelled'] as const;
const accountStatuses = ['active', 'pending', 'rejected', 'disabled'] as const;

function invalid(message: string): never {
  throw new ScanValidationError('invalid-action', message, 400);
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Provide a record with named fields.');
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string, max = 250, optional = false): string {
  if (value === undefined && optional) return '';
  if (typeof value !== 'string' || value.length > max || (!optional && !value.trim())) invalid(`${label} is missing or too long.`);
  return value.trim();
}

function choice<T extends string>(value: unknown, choices: readonly T[], label: string): T {
  if (typeof value !== 'string' || !choices.includes(value as T)) invalid(`${label} is invalid.`);
  return value as T;
}

function numeric(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) invalid(`${label} must be between ${min} and ${max}.`);
  return value;
}

function boolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') invalid(`${label} must be true or false.`);
  return value;
}

function email(value: unknown): string {
  const result = text(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) invalid('Provide a valid email address.');
  return result;
}

function time(value: unknown): string {
  const result = text(value, 'Time', 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(result)) invalid('Use a valid 24-hour time.');
  return result;
}

function timeRange(record: Record<string, unknown>): { startTime: string; endTime: string } {
  const startTime = time(record.startTime);
  const endTime = time(record.endTime);
  if (endTime <= startTime) invalid('The end time must follow the start time.');
  return { startTime, endTime };
}

function find<T extends { id: string }>(records: T[], id: unknown, label: string): T {
  const cleanId = text(id, `${label} identifier`);
  const record = records.find(candidate => candidate.id === cleanId);
  if (!record) throw new ScanValidationError('not-found', `${label} was not found.`, 404);
  return record;
}

function save<T extends { id: string }>(records: T[], record: T): void {
  const index = records.findIndex(candidate => candidate.id === record.id);
  if (index < 0) records.push(record);
  else records[index] = record;
}

function validateScheduleConflict(state: ServerState, schedule: ClassSchedule): void {
  if (schedule.confirmation === 'cancelled') return;
  const conflict = state.schedules.find(other => other.id !== schedule.id && other.confirmation !== 'cancelled' &&
    (other.roomId === schedule.roomId || other.facultyId === schedule.facultyId) &&
    other.startTime < schedule.endTime && schedule.startTime < other.endTime);
  if (conflict) throw new ScanValidationError('assignment-conflict', 'The room or professor already has a reserved assignment during this time.');
}

function issueQr(state: ServerState, account: UserAccount): void {
  if (!['faculty', 'guest'].includes(account.role) || account.status !== 'active') invalid('Only active faculty or approved guests may receive a QR pass.');
  const qrCodeValue = `GABAY-${account.role.toUpperCase()}-${randomUUID()}`;
  account.qrCodeValue = qrCodeValue;
  account.qrActive = true;
  if (account.facultyId) {
    const member = find(state.faculty, account.facultyId, 'Faculty profile');
    member.qrCodeValue = qrCodeValue;
    member.qrActive = true;
  }
}

/** Runs only against a transaction clone after the API authenticates the actor. */
export function applyAction(state: ServerState, actorId: string, action: string, args: unknown[], now: Date): ActionResult {
  const actor = find(state.accounts, actorId, 'Account');
  if (actor.status !== 'active') throw new ScanValidationError('account-disabled', 'This account cannot change campus records.', 403);
  if (!Array.isArray(args)) invalid('Action arguments must be an array.');
  const timestamp = now.toISOString();

  if (action === 'confirmSchedule') {
    const schedule = find(state.schedules, args[0], 'Schedule');
    const decision = choice(args[1], confirmations, 'Professor response');
    const owner = actor.role === 'faculty' && actor.facultyId === schedule.facultyId;
    if (actor.role !== 'admin' && (!owner || decision === 'cancelled' || schedule.confirmation === 'cancelled')) {
      throw new ScanValidationError('schedule-forbidden', 'Only the assigned professor may respond. Cancellation and restoration require an administrator.', 403);
    }
    validateScheduleConflict(state, { ...schedule, confirmation: decision });
    schedule.confirmation = decision;
    schedule.confirmedAt = timestamp;
    return { ok: true, message: decision === 'declined' ? 'Professor response recorded. Assignment remains reserved pending administrator cancellation.' : 'Schedule response saved.' };
  }

  if (action === 'updateOwnFacultyProfile') {
    const member = find(state.faculty, args[0], 'Faculty profile');
    if (actor.role !== 'admin' && (actor.role !== 'faculty' || actor.facultyId !== member.id)) {
      throw new ScanValidationError('profile-forbidden', 'You may update only your own faculty contact details.', 403);
    }
    const updates = object(args[1]);
    if (Object.keys(updates).some(key => !['contactNumber', 'officeNote'].includes(key))) invalid('Only contact number and office note can be updated here.');
    if (updates.contactNumber !== undefined) member.contactNumber = text(updates.contactNumber, 'Contact number', 100, true);
    if (updates.officeNote !== undefined) member.officeNote = text(updates.officeNote, 'Office note', 1000, true);
    return { ok: true, message: 'Faculty contact details saved.' };
  }

  if (actor.role !== 'admin') throw new ScanValidationError('admin-required', 'Administrator authorization is required for this action.', 403);

  switch (action) {
    case 'setDemoTimeOverride':
      state.demoTimeOverride = args[0] === null ? null : time(args[0]);
      return { ok: true, message: state.demoTimeOverride ? `Shared rehearsal time set to ${state.demoTimeOverride} Asia/Manila.` : 'Live Asia/Manila time restored.' };

    case 'approveGuestAccount': {
      const account = find(state.accounts, args[0], 'Guest account');
      if (account.role !== 'guest') invalid('Select a guest account.');
      account.status = 'active';
      account.rejectionReason = undefined;
      issueQr(state, account);
      return { ok: true, message: 'Guest approved and QR pass issued.' };
    }
    case 'rejectGuestAccount': {
      const account = find(state.accounts, args[0], 'Guest account');
      if (account.role !== 'guest') invalid('Select a guest account.');
      account.status = 'rejected';
      account.rejectionReason = text(args[1], 'Rejection reason', 1000, true) || 'Registration request declined by campus administrator.';
      account.qrActive = false;
      account.qrCodeValue = undefined;
      return { ok: true, message: 'Guest request declined.' };
    }
    case 'toggleQrStatus': {
      const account = find(state.accounts, args[0], 'Account');
      if (!['faculty', 'guest'].includes(account.role)) invalid('This account cannot receive a scanner pass.');
      const active = !account.qrActive;
      if (active && (account.status !== 'active' || !account.qrCodeValue)) invalid('Approve the account and issue a QR pass before enabling it.');
      account.qrActive = active;
      if (account.facultyId) find(state.faculty, account.facultyId, 'Faculty profile').qrActive = active;
      return { ok: true, message: active ? 'QR pass enabled.' : 'QR pass disabled.' };
    }
    case 'reissueQrCode':
      issueQr(state, find(state.accounts, args[0], 'Account'));
      return { ok: true, message: 'A new QR pass was issued. The previous code is revoked.' };

    case 'updateAccountStatus': {
      const account = find(state.accounts, args[0], 'Account');
      const status = choice(args[1], accountStatuses, 'Account status');
      if (account.id === actor.id && status !== 'active') invalid('Use another administrator account to deactivate this administrator.');
      account.status = status;
      return { ok: true, message: 'Account status saved.' };
    }
    case 'createAccount': {
      const input = object(args[0]);
      const accountEmail = email(input.email);
      const username = text(input.username, 'Username', 100).toLowerCase();
      if (state.accounts.some(account => account.email.toLowerCase() === accountEmail || account.username.toLowerCase() === username)) invalid('Email or username already exists.');
      const role = choice(input.role, ['guest', 'student', 'faculty', 'admin'] as const, 'Account role');
      const status = choice(input.status, accountStatuses, 'Account status');
      text(input.password, 'Password', 256);
      const password = input.password as string;
      const minimumLength = role === 'admin' ? 16 : 6;
      if (password.length < minimumLength) invalid(`The password must contain at least ${minimumLength} characters.`);
      const member = role === 'faculty' ? find(state.faculty, input.facultyId, 'Faculty profile') : undefined;
      if (member && state.accounts.some(account => account.role === 'faculty' && account.facultyId === member.id)) invalid('This faculty profile already has a linked account.');
      const account = {
        id: `acc-${randomUUID()}`, email: accountEmail, username, fullName: text(input.fullName, 'Full name'), role, status,
        facultyId: member?.id, createdAt: timestamp,
        studentIdNumber: role === 'student' ? text(input.studentIdNumber, 'Student identifier', 100, true) : undefined,
        block: role === 'student' ? text(input.block, 'Block', 100, true) : undefined,
        contactNumber: text(input.contactNumber, 'Contact number', 100, true) || undefined,
        purposeOfVisit: role === 'guest' ? text(input.purposeOfVisit, 'Purpose of visit', 1000, true) : undefined,
        qrCodeValue: member?.qrCodeValue, qrActive: member?.qrActive ?? false,
      } as UserAccount;
      if (role === 'guest' && status === 'active') issueQr(state, account);
      state.accounts.push(account);
      return { ok: true, message: 'Account created.', passwordUpdates: [{ accountId: account.id, password }] };
    }
    case 'upsertBuilding': {
      const input = object(args[0]);
      const existing = find(state.buildings, input.id, 'Building');
      // Existing UI edits descriptions and floor counts. Map geometry stays server-held.
      const building: CampusBuildingOrFacility = {
        ...existing, category: text(input.category, 'Category'), description: text(input.description, 'Description', 5000),
        floors: numeric(input.floors, 'Floor count', 1, 50),
      };
      if (!Number.isInteger(building.floors)) invalid('Floor count must be an integer.');
      save(state.buildings, building);
      return { ok: true, message: 'Building details saved.' };
    }
    case 'upsertRoom': {
      const input = object(args[0]);
      const building = find(state.buildings, input.buildingId, 'Building');
      const rect = object(input.rect);
      const kind = choice(input.kind, ['classroom', 'office', 'utility', 'common'] as const, 'Room kind');
      const isClassroom = boolean(input.isClassroom, 'Classroom flag');
      if (isClassroom !== (kind === 'classroom')) invalid('Classroom kind and classroom flag must agree.');
      const room: FloorRoomSpace = {
        id: text(input.id, 'Room identifier'), label: text(input.label, 'Room label', 100), buildingId: building.id,
        floor: choice(input.floor, ['first-floor', 'second-floor'] as const, 'Floor'), floorLabel: text(input.floorLabel, 'Floor label', 100),
        kind, isClassroom, interactive: boolean(input.interactive, 'Interactive flag'),
        capacity: numeric(input.capacity ?? 0, 'Capacity', 0, 10000), description: text(input.description, 'Description', 5000, true),
        rect: { x: numeric(rect.x, 'Map x', 0, 10000), y: numeric(rect.y, 'Map y', 0, 10000), width: numeric(rect.width, 'Map width', 1, 10000), height: numeric(rect.height, 'Map height', 1, 10000) },
      };
      if (state.rooms.some(other => other.id !== room.id && other.buildingId === room.buildingId && other.floor === room.floor && other.label.toLowerCase() === room.label.toLowerCase())) invalid('A room with this label already exists on this floor.');
      save(state.rooms, room);
      return { ok: true, message: 'Room saved.' };
    }
    case 'upsertFaculty': {
      const input = object(args[0]);
      const id = text(input.id, 'Faculty identifier');
      const existing = state.faculty.find(member => member.id === id);
      const employeeCode = text(input.employeeCode, 'Employee code', 100);
      const accountEmail = email(input.email);
      if (state.faculty.some(member => member.id !== id && (member.employeeCode.toLowerCase() === employeeCode.toLowerCase() || member.email.toLowerCase() === accountEmail))) invalid('Faculty email or employee code already exists.');
      const member: FacultyMember = {
        id, employeeCode, name: text(input.name, 'Faculty name'), email: accountEmail,
        department: text(input.department, 'Department'), designation: text(input.designation, 'Designation'),
        initials: text(input.initials, 'Initials', 10), contactNumber: text(input.contactNumber, 'Contact number', 100, true),
        officeNote: text(input.officeNote, 'Office note', 1000, true),
        qrCodeValue: existing?.qrCodeValue ?? `GABAY-FACULTY-${randomUUID()}`, qrActive: existing?.qrActive ?? true,
      };
      save(state.faculty, member);
      return { ok: true, message: 'Faculty profile saved. Link an account to enable this faculty member’s scanner pass.' };
    }
    case 'upsertSchedule': {
      const input = object(args[0]);
      const room = find(state.rooms, input.roomId, 'Classroom');
      if (!room.isClassroom) invalid('Select a classroom for a teaching assignment.');
      const member = find(state.faculty, input.facultyId, 'Faculty profile');
      const schedule: ClassSchedule = {
        id: text(input.id, 'Schedule identifier'), roomId: room.id, facultyId: member.id,
        subjectCode: text(input.subjectCode, 'Subject code', 100), subjectTitle: text(input.subjectTitle, 'Subject title'),
        block: text(input.block, 'Block', 100), ...timeRange(input),
        confirmation: choice(input.confirmation, confirmations, 'Professor response'),
        notes: text(input.notes, 'Schedule notes', 1000, true) || undefined,
      };
      validateScheduleConflict(state, schedule);
      save(state.schedules, schedule);
      return { ok: true, message: 'Schedule saved.' };
    }
    case 'deleteSchedule': {
      const schedule = find(state.schedules, args[0], 'Schedule');
      schedule.confirmation = 'cancelled';
      schedule.confirmedAt = timestamp;
      return { ok: true, message: 'Assignment cancelled. Schedule and recorded-use history retained.' };
    }
    case 'upsertConsultation': {
      const input = object(args[0]);
      const member = find(state.faculty, input.facultyId, 'Faculty profile');
      const slot: ConsultationSlot = {
        id: text(input.id, 'Consultation identifier'), facultyId: member.id,
        day: choice(input.day, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const, 'Consultation day'),
        ...timeRange(input), location: text(input.location, 'Consultation location'), notes: text(input.notes, 'Consultation notes', 1000, true) || undefined,
      };
      save(state.consultations, slot);
      return { ok: true, message: 'Consultation hours saved.' };
    }
    case 'deleteConsultation': {
      const slot = find(state.consultations, args[0], 'Consultation');
      state.consultations = state.consultations.filter(candidate => candidate.id !== slot.id);
      return { ok: true, message: 'Consultation slot removed.' };
    }
    case 'resetDemoData': {
      const reset = createServerState(now);
      // Accounts and station grants retain server-provisioned operator identities.
      reset.accounts = state.accounts;
      reset.scanners = state.scanners;
      const linkedFacultyIds = new Set(state.accounts.map(account => account.facultyId).filter(Boolean));
      const seedFacultyIds = new Set(reset.faculty.map(member => member.id));
      reset.faculty.push(...state.faculty.filter(member => linkedFacultyIds.has(member.id) && !seedFacultyIds.has(member.id)));
      for (const member of reset.faculty) {
        const account = reset.accounts.find(candidate => candidate.facultyId === member.id);
        if (account?.qrCodeValue) member.qrCodeValue = account.qrCodeValue;
        if (account?.qrActive !== undefined) member.qrActive = account.qrActive;
      }
      const seedRoomIds = new Set(reset.rooms.map(room => room.id));
      const scannerLocationIds = new Set(state.scanners.map(scanner => scanner.locationId));
      reset.rooms.push(...state.rooms.filter(room => scannerLocationIds.has(room.id) && !seedRoomIds.has(room.id)));
      Object.assign(state, reset);
      return { ok: true, message: 'Fictional campus records reset. Accounts and scanner grants retained.' };
    }
    default:
      throw new ScanValidationError('unknown-action', 'This action is not supported.', 400);
  }
}
