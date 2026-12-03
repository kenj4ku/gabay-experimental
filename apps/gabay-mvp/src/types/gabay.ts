export type UserRole = 'guest' | 'student' | 'faculty' | 'admin';

export type AccountStatus = 'active' | 'pending' | 'rejected' | 'disabled';

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  facultyId?: string;
  studentIdNumber?: string;
  block?: string;
  contactNumber?: string;
  purposeOfVisit?: string;
  rejectionReason?: string;
  qrCodeValue?: string;
  qrActive?: boolean;
  createdAt: string;
}

export type CampusEntryKind = 'building' | 'facility';

export interface MapShape {
  type: 'rect' | 'polygon';
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  points?: string;
}

export interface CampusBuildingOrFacility {
  id: string;
  fullName: string;
  mapLabel?: string;
  kind: CampusEntryKind;
  category: string;
  description: string;
  floors: number;
  hasIndoorFloorPlan: boolean;
  indoorNotice?: string;
  operatingInfo?: string;
  shapes: MapShape[];
  labelAnchor: { x: number; y: number };
  graphNodeId: string;
}

export type FloorPlanId = 'first-floor' | 'second-floor';

export interface FloorRoomSpace {
  id: string;
  label: string;
  buildingId: string;
  floor: FloorPlanId;
  floorLabel: string;
  kind: 'classroom' | 'office' | 'utility' | 'common';
  interactive: boolean;
  isClassroom: boolean;
  capacity?: number;
  description?: string;
  rect: { x: number; y: number; width: number; height: number };
}

export type ProfessorConfirmation = 'pending' | 'accepted' | 'declined' | 'cancelled';

export type RoomStatus = 'Scheduled' | 'Tentative' | 'No class scheduled' | 'Unknown' | 'Conflict';

export interface ClassSchedule {
  id: string;
  roomId: string;
  localDate: string; // YYYY-MM-DD in Asia/Manila
  subjectCode: string;
  subjectTitle: string;
  block: string;
  facultyId: string;
  startTime: string; // HH:mm (24h Asia/Manila)
  endTime: string; // HH:mm (24h Asia/Manila)
  confirmation: ProfessorConfirmation;
  confirmedAt?: string;
  notes?: string;
}

export interface ConsultationSlot {
  id: string;
  facultyId: string;
  day: string;
  startTime: string;
  endTime: string;
  location: string;
  notes?: string;
}

export interface FacultyMember {
  id: string;
  employeeCode: string;
  name: string;
  department: string;
  designation: string;
  email: string;
  contactNumber?: string;
  officeNote?: string;
  qrCodeValue: string;
  qrActive: boolean;
  initials: string;
}

export type PresenceStatus = 'Present on Campus' | 'Outside Campus';

export interface CampusPresenceRecord {
  id: string;
  personId: string; // facultyId or guest userId
  personName: string;
  accountRole: 'faculty' | 'guest';
  date: string;
  entryTime: string | null;
  exitTime: string | null;
  status: PresenceStatus;
  gate: string;
}

export interface QrScanLogEntry {
  id: string;
  timestamp: string;
  scannedValue: string;
  personName: string;
  accountRole: UserRole | 'unknown';
  validationResult: 'Accepted - Entry' | 'Accepted - Exit' | 'Rejected';
  message: string;
}

export type AppModule =
  | 'dashboard'
  | 'campus-map'
  | 'directory'
  | 'room-directory'
  | 'room-schedules'
  | 'faculty-directory'
  | 'consultation-hours'
  | 'my-qr-profile'
  | 'guardhouse-scanner'
  | 'walking-directions'
  | 'admin';
