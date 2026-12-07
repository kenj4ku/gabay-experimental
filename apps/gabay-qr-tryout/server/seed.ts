import { CSD_FLOOR_SPACES, INITIAL_CAMPUS_ENTRIES } from '../src/data/campusData.ts';
import {
  INITIAL_ACCOUNTS, INITIAL_CONSULTATION_SLOTS, INITIAL_FACULTY,
  INITIAL_SCHEDULES, createInitialPresenceRecords,
} from '../src/data/demoSeed.ts';
import { getManilaTimeSnapshot } from '../src/utils/availability.ts';
import type { UserAccount } from '../src/types/gabay.ts';
import type { ServerState } from './model.ts';

export function createServerState(now = new Date()): ServerState {
  const dateISO = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  const accounts = INITIAL_ACCOUNTS.map(({ password: _password, ...account }) => ({ ...account })) as UserAccount[];
  const admin = accounts.find(account => account.role === 'admin')!;
  admin.email = process.env.GABAY_ADMIN_EMAIL ?? admin.email;
  for (const member of INITIAL_FACULTY) {
    if (accounts.some(account => account.facultyId === member.id)) continue;
    accounts.push({
      id: `account-${member.id}`, username: member.employeeCode.toLowerCase(),
      email: member.email, fullName: member.name, role: 'faculty', status: 'active',
      facultyId: member.id, qrCodeValue: member.qrCodeValue, qrActive: member.qrActive,
      createdAt: dateISO,
    } as UserAccount);
  }
  const presenceRecords = createInitialPresenceRecords(dateISO);
  const state: ServerState = {
    accounts,
    buildings: structuredClone(INITIAL_CAMPUS_ENTRIES),
    rooms: structuredClone(CSD_FLOOR_SPACES),
    faculty: structuredClone(INITIAL_FACULTY),
    schedules: structuredClone(INITIAL_SCHEDULES),
    consultations: structuredClone(INITIAL_CONSULTATION_SLOTS),
    presenceRecords,
    qrScanLogs: [],
    demoTimeOverride: null,
    scanners: [{
      id: 'guardhouse-main', name: 'Main guardhouse', purpose: 'guardhouse',
      locationId: 'guard-house', enabled: true, operatorAccountIds: [admin.id],
      allowedActions: ['check-in', 'check-out'],
    }],
    campusSessions: presenceRecords.filter(record => record.status === 'Present on Campus').map(record => ({
      id: `seed-campus-${record.id}`, personId: record.personId,
      startedAt: `${dateISO}T${record.entryTime ?? '00:00:00'}+08:00`, endedAt: null,
      entryScannerId: 'guardhouse-main',
    })),
    locationSessions: [], lastRecordedLocations: [], personRevisions: {},
  };
  for (const room of state.rooms) {
    if (!room.isClassroom && room.kind !== 'office') continue;
    state.scanners.push({
      id: `${room.isClassroom ? 'classroom' : 'office'}-${room.id}`,
      name: `${room.label} - ${room.floorLabel}`,
      purpose: room.isClassroom ? 'classroom' : 'faculty-office',
      locationId: room.id, enabled: true, operatorAccountIds: [admin.id],
      allowedActions: ['check-in', 'check-out'],
    });
  }
  return state;
}
