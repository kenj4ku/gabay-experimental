import type { StateRow } from './database.ts';
import type { UserAccount } from '../src/types/gabay.ts';

function publicAccount(account: UserAccount) {
  const { password: _password, ...safe } = account;
  return safe;
}

export function projectSnapshot(row: StateRow, accountId: string | null) {
  const state = row.data;
  const account = state.accounts.find(candidate => candidate.id === accountId && candidate.status !== 'disabled');
  const scanners = account?.status === 'active'
    ? state.scanners.filter(scanner => scanner.enabled && scanner.operatorAccountIds.includes(account.id))
    : [];
  const privileged = account?.role === 'admin';
  const showPasses = privileged || scanners.length > 0;
  const accounts = privileged ? state.accounts : state.accounts.filter(candidate => candidate.id === account?.id);
  return {
    state: {
      accounts: accounts.map(publicAccount),
      buildings: state.buildings,
      rooms: state.rooms,
      faculty: state.faculty.map(member => ({
        ...member,
        qrCodeValue: showPasses || account?.facultyId === member.id ? member.qrCodeValue : '',
      })),
      schedules: state.schedules,
      consultations: state.consultations,
      presenceRecords: state.presenceRecords,
      qrScanLogs: showPasses ? state.qrScanLogs : [],
      demoTimeOverride: state.demoTimeOverride,
    },
    currentUser: account ? publicAccount(account) : null,
    serverNow: new Date().toISOString(),
    sync: { revision: row.revision, updatedAt: new Date(row.updated_at).toISOString() },
    scanners,
    campusSessions: state.campusSessions,
    locationSessions: state.locationSessions,
    lastRecordedLocations: state.lastRecordedLocations,
    personRevisions: state.personRevisions,
  };
}
