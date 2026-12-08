import type { StateRow } from './database.ts';
import type { UserAccount } from '../src/types/gabay.ts';
import { requireSignedInAccount } from './access.ts';

function publicAccount(account: UserAccount) {
  const { password: _password, ...safe } = account;
  return safe;
}

export function projectSnapshot(row: StateRow, accountId: string | null) {
  const state = row.data;
  const account = requireSignedInAccount(state, accountId);
  const approved = account.status === 'active';
  const guest = account.role === 'guest';
  const memberData = approved && !guest;
  const ownAccount = guest && !approved ? { ...publicAccount(account), qrCodeValue: undefined, qrActive: false } : publicAccount(account);
  const scanners = approved && !guest
    ? state.scanners.filter(scanner => scanner.enabled && scanner.operatorAccountIds.includes(account.id))
    : [];
  const privileged = account?.role === 'admin';
  const showPasses = privileged || scanners.length > 0;
  const accounts = privileged ? state.accounts : state.accounts.filter(candidate => candidate.id === account?.id);
  return {
    state: {
      accounts: guest ? [ownAccount] : accounts.map(publicAccount),
      buildings: approved ? state.buildings : [],
      rooms: memberData ? state.rooms : [],
      faculty: memberData ? state.faculty.map(member => ({
        ...member,
        qrCodeValue: showPasses || account?.facultyId === member.id ? member.qrCodeValue : '',
      })) : [],
      schedules: memberData ? state.schedules : [],
      consultations: memberData ? state.consultations : [],
      presenceRecords: approved ? state.presenceRecords.filter(record => !guest || record.personId === account.id) : [],
      qrScanLogs: showPasses ? state.qrScanLogs : [],
      demoTimeOverride: memberData ? state.demoTimeOverride : null,
    },
    currentUser: ownAccount,
    serverNow: new Date().toISOString(),
    sync: { revision: row.revision, updatedAt: new Date(row.updated_at).toISOString() },
    scanners,
    campusSessions: approved ? state.campusSessions.filter(session => !guest || session.personId === account.id) : [],
    locationSessions: memberData ? state.locationSessions : [],
    lastRecordedLocations: memberData ? state.lastRecordedLocations : [],
    personRevisions: memberData ? state.personRevisions : {},
  };
}
