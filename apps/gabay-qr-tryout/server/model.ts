import type {
  UserAccount, CampusBuildingOrFacility, FloorRoomSpace, FacultyMember,
  ClassSchedule, ConsultationSlot, CampusPresenceRecord, QrScanLogEntry,
} from '../src/types/gabay.ts';
import type { CampusSession, LocationSession, LastRecordedLocation, ScannerStation } from './qrDomain.ts';

export interface ServerState {
  accounts: UserAccount[];
  buildings: CampusBuildingOrFacility[];
  rooms: FloorRoomSpace[];
  faculty: FacultyMember[];
  schedules: ClassSchedule[];
  consultations: ConsultationSlot[];
  presenceRecords: CampusPresenceRecord[];
  qrScanLogs: QrScanLogEntry[];
  demoTimeOverride: string | null;
  scanners: ScannerStation[];
  campusSessions: CampusSession[];
  locationSessions: LocationSession[];
  lastRecordedLocations: LastRecordedLocation[];
  personRevisions: Record<string, number>;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  passwordUpdates?: Array<{ accountId: string; password: string }>;
}
