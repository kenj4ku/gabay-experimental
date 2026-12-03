import { applyRoomDecisions, decideRoomUse, emptyRoomUse, getDemoRoomLocations, guardhouse, scanLocation } from '../utils/roomUse';
import type { PolicyAction, PresenceEvent, RoomUseData, ScanDirection } from '../utils/roomUse';
import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CSD_FLOOR_SPACES,
  INITIAL_CAMPUS_ENTRIES,
} from '../data/campusData';
import {
  INITIAL_ACCOUNTS,
  INITIAL_CONSULTATION_SLOTS,
  INITIAL_FACULTY,
  INITIAL_SCHEDULES,
} from '../data/demoSeed';
import {
  AppModule,
  CampusBuildingOrFacility,
  CampusPresenceRecord,
  ClassSchedule,
  ConsultationSlot,
  FacultyMember,
  FloorPlanId,
  FloorRoomSpace,
  ProfessorConfirmation,
  QrScanLogEntry,
  UserAccount,
} from '../types/gabay';
import { conflictingSchedules, DEMO_TIME, getManilaTimeSnapshot, isValidSchedule, timeToMinutes, ManilaTimeSnapshot } from '../utils/availability';

const STORAGE_KEY = 'gabay_groupmate_mvp_v1';

interface PersistedState {
  accounts: UserAccount[];
  buildings: CampusBuildingOrFacility[];
  rooms: FloorRoomSpace[];
  faculty: FacultyMember[];
  schedules: ClassSchedule[];
  consultations: ConsultationSlot[];
  presenceRecords: CampusPresenceRecord[];
  qrScanLogs: QrScanLogEntry[];
  authenticatedUserId: string | null;
  demoTimeOverride: string | null;
}

export interface QrScanOutcome {
  ok: boolean;
  action?: 'check-in' | 'check-out';
  personName?: string;
  accountRole?: string;
  record?: CampusPresenceRecord;
  message: string;
}

export interface AuthResult {
  ok: boolean;
  message: string;
}

export interface GuestRegistrationInput {
  fullName: string;
  email: string;
  contactNumber: string;
  purposeOfVisit: string;
  password: string;
}

interface GabayContextValue {
  // Navigation & RBAC
  activeModule: AppModule;
  setActiveModule: (mod: AppModule) => void;
  accessDeniedNotice: string | null;
  clearAccessDeniedNotice: () => void;
  canAccessModule: (mod: AppModule, user?: UserAccount | null) => boolean;

  selectedMapEntryId: string | null;
  setSelectedMapEntryId: (id: string | null) => void;
  selectedCsdFloor: FloorPlanId;
  setSelectedCsdFloor: (floor: FloorPlanId) => void;
  selectedRoomId: string | null;
  setSelectedRoomId: (id: string | null) => void;
  directionsStartId: string;
  setDirectionsStartId: (id: string) => void;
  directionsEndId: string;
  setDirectionsEndId: (id: string) => void;
  openDirectionsTo: (destinationEntryId: string) => void;
  openBuildingInMap: (entryId: string) => void;
  openCsdRoomDirectory: (roomId?: string, floor?: FloorPlanId) => void;

  // Data collections
  accounts: UserAccount[];
  buildings: CampusBuildingOrFacility[];
  rooms: FloorRoomSpace[];
  faculty: FacultyMember[];
  schedules: ClassSchedule[];
  consultations: ConsultationSlot[];
  presenceRecords: CampusPresenceRecord[];
  qrScanLogs: QrScanLogEntry[];

  // Time
  manilaTime: ManilaTimeSnapshot;
  liveManilaTime: ManilaTimeSnapshot;
  lastUpdatedLabel: string;
  demoTimeOverride: string | null;
  setDemoTimeOverride: (hhmm: string | null) => void;

  // Authentication
  currentUser: UserAccount | null;
  login: (identifier: string, password: string) => AuthResult;
  logout: () => void;
  registerGuest: (input: GuestRegistrationInput) => AuthResult;

  // Faculty & Presence actions
  confirmSchedule: (scheduleId: string, decision: ProfessorConfirmation) => void;
  updateOwnFacultyProfile: (
    facultyId: string,
    updates: { contactNumber?: string; officeNote?: string }
  ) => boolean;
  processQrScan: (
    qrOrCode: string,
    mode?: 'auto' | 'check-in' | 'check-out'
  ) => QrScanOutcome;
  roomUse: RoomUseData;
  submitFacultyLocation: (locationCode: string, direction: ScanDirection) => AuthResult;
  submitRoomDecision: (scheduleId: string, action: PolicyAction, destination?: string) => AuthResult;
  getLatestFacultyEvent: (facultyId: string) => PresenceEvent | undefined;
  getPersonPresence: (personId: string) => CampusPresenceRecord | undefined;

  // Admin CRUD & Account/QR Management
  approveGuestAccount: (accountId: string) => void;
  rejectGuestAccount: (accountId: string, reason?: string) => void;
  toggleQrStatus: (accountId: string) => void;
  reissueQrCode: (accountId: string) => void;
  createAccount: (
    acc: Omit<UserAccount, 'id' | 'createdAt'>
  ) => AuthResult;
  updateAccountStatus: (
    accountId: string,
    status: UserAccount['status']
  ) => void;
  upsertBuilding: (entry: CampusBuildingOrFacility) => void;
  upsertRoom: (room: FloorRoomSpace) => void;
  upsertFaculty: (member: FacultyMember) => void;
  upsertSchedule: (schedule: ClassSchedule) => AuthResult;
  cancelSchedule: (scheduleId: string) => AuthResult;
  upsertConsultation: (slot: ConsultationSlot) => void;
  deleteConsultation: (slotId: string) => void;
  resetDemoData: () => void;
}

const GabayContext = createContext<GabayContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.accounts) &&
        Array.isArray(parsed.buildings) &&
        Array.isArray(parsed.rooms) &&
        Array.isArray(parsed.faculty) &&
        Array.isArray(parsed.schedules) &&
        Array.isArray(parsed.consultations) &&
        Array.isArray(parsed.presenceRecords)
      ) {
        return {
          accounts: parsed.accounts,
          // Update only exact legacy fixture text. Keep local edits and record IDs.
          buildings: parsed.buildings.map((building) => {
            if (building?.id === 'salceda-building' && building.mapLabel === 'SALCEDA BLDGG') {
              return { ...building, mapLabel: 'SALCEDA BLDG' };
            }
            const legacyDescription = 'Two-story academic building housing lecture classrooms (ECB 11-19, ECB 201-205) and computer laboratories (CL 2-CL 5), alongside department faculty offices.';
            if (building?.id === 'computer-studies-department' && building.description === legacyDescription) {
              return { ...building, description: legacyDescription.replace('(CL 2-CL 5)', '(CL 1-CL 5)') };
            }
            return building;
          }),
          rooms: parsed.rooms.map((room) => {
            if (room?.id !== 'csd-2f-cl3-north') return room;
            return {
              ...room,
              label: room.label === 'CL 3' ? 'CL 1' : room.label,
              description: room.description === 'Computer Laboratory 3 (North Wing, adjacent to CS Faculty Office).'
                ? 'Computer Laboratory 1 (North Wing, adjacent to CS Faculty Office).'
                : room.description,
            };
          }),
          faculty: parsed.faculty,
          schedules: parsed.schedules,
          consultations: parsed.consultations,
          presenceRecords: parsed.presenceRecords,
          qrScanLogs: Array.isArray(parsed.qrScanLogs) ? parsed.qrScanLogs : [],
          authenticatedUserId: parsed.authenticatedUserId ?? null,
          demoTimeOverride: parsed.demoTimeOverride ?? null,
        };
      }
    }
  } catch {
    // Fallback to seed
  }

  return {
    accounts: INITIAL_ACCOUNTS,
    buildings: INITIAL_CAMPUS_ENTRIES,
    rooms: CSD_FLOOR_SPACES,
    faculty: INITIAL_FACULTY,
    schedules: INITIAL_SCHEDULES,
    consultations: INITIAL_CONSULTATION_SLOTS,
    presenceRecords: [],
    qrScanLogs: [],
    authenticatedUserId: null,
    demoTimeOverride: DEMO_TIME,
  };
}

export const GabayProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {

  const [state, setState] = useState<PersistedState>(() =>
    loadInitialState()
  );

  const [roomUse, setRoomUse] = useState(emptyRoomUse);
  const roomUseRef = useRef(roomUse);
  const saveRoomUse = (value: RoomUseData) => {
    roomUseRef.current = value;
    setRoomUse(value);
  };

  const [activeModuleState, setActiveModuleState] =
    useState<AppModule>('dashboard');
  const [accessDeniedNotice, setAccessDeniedNotice] = useState<string | null>(
    null
  );

  const [selectedMapEntryId, setSelectedMapEntryId] = useState<string | null>(
    'computer-studies-department'
  );
  const [selectedCsdFloor, setSelectedCsdFloor] =
    useState<FloorPlanId>('first-floor');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(
    'csd-1f-ecb-11'
  );
  const [directionsStartId, setDirectionsStartId] =
    useState<string>('guard-house');
  const [directionsEndId, setDirectionsEndId] = useState<string>(
    'computer-studies-department'
  );
  const [now, setNow] = useState(() => new Date());
  const [lastUpdatedLabel, setLastUpdatedLabel] = useState<string>(
    () => getManilaTimeSnapshot(null).time12
  );

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
    setLastUpdatedLabel(getManilaTimeSnapshot(state.demoTimeOverride).time12);
  }, [state]);

  const liveManilaTime = useMemo(() => getManilaTimeSnapshot(null, now), [now]);
  const simulatedManilaTime = useMemo(
    () => state.demoTimeOverride === null ? null : getManilaTimeSnapshot(state.demoTimeOverride),
    [state.demoTimeOverride]
  );
  const manilaTime = simulatedManilaTime?.isDemoOverride ? simulatedManilaTime : liveManilaTime;

  const schedules = useMemo(() => applyRoomDecisions(state.schedules, roomUse, manilaTime),
    [state.schedules, roomUse, manilaTime]);

  const currentUser = useMemo(
    () =>
      state.accounts.find((a) => a.id === state.authenticatedUserId) ?? null,
    [state.accounts, state.authenticatedUserId]
  );

  const canAccessModule = (
    mod: AppModule,
    user: UserAccount | null = currentUser
  ): boolean => {
    if (!user) return false;
    if (user.status === 'disabled') return false;

    if (user.role === 'admin') {
      return mod !== 'my-qr-profile';
    }

    if (user.role === 'faculty') {
      return (
        mod === 'dashboard' ||
        mod === 'campus-map' ||
        mod === 'directory' ||
        mod === 'room-directory' ||
        mod === 'room-schedules' ||
        mod === 'faculty-directory' ||
        mod === 'consultation-hours' ||
        mod === 'my-qr-profile' ||
        mod === 'walking-directions'
      );
    }

    if (user.role === 'student') {
      return (
        mod === 'dashboard' ||
        mod === 'campus-map' ||
        mod === 'directory' ||
        mod === 'room-directory' ||
        mod === 'room-schedules' ||
        mod === 'faculty-directory' ||
        mod === 'consultation-hours' ||
        mod === 'walking-directions'
      );
    }

    // Guest role
    if (user.role === 'guest') {
      if (user.status !== 'active') {
        // Pending or Rejected guests only see their Guest Profile / Status page
        return mod === 'my-qr-profile';
      }
      return (
        mod === 'dashboard' ||
        mod === 'campus-map' ||
        mod === 'directory' ||
        mod === 'walking-directions' ||
        mod === 'my-qr-profile'
      );
    }

    return false;
  };

  const setActiveModule = (mod: AppModule) => {
    if (!currentUser) return;
    if (!canAccessModule(mod, currentUser)) {
      const fallback: AppModule =
        currentUser.role === 'guest' && currentUser.status !== 'active'
          ? 'my-qr-profile'
          : 'dashboard';
      setActiveModuleState(fallback);
      setAccessDeniedNotice(
        `Access denied: Your account (${currentUser.role}) is not permitted to open that section.`
      );
      return;
    }
    setAccessDeniedNotice(null);
    setActiveModuleState(mod);
  };

  // Ensure current active module stays valid when user switches or status changes
  useEffect(() => {
    if (!currentUser) return;
    if (!canAccessModule(activeModuleState, currentUser)) {
      const fallback: AppModule =
        currentUser.role === 'guest' && currentUser.status !== 'active'
          ? 'my-qr-profile'
          : 'dashboard';
      setActiveModuleState(fallback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id, currentUser?.role, currentUser?.status]);

  const clearAccessDeniedNotice = () => setAccessDeniedNotice(null);

  const login = (identifier: string, password: string): AuthResult => {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password) {
      return {
        ok: false,
        message: 'Please enter both your email/username and password.',
      };
    }

    const found = state.accounts.find(
      (a) =>
        a.email.toLowerCase() === cleanId ||
        a.username.toLowerCase() === cleanId
    );

    if (!found || found.password !== password) {
      return {
        ok: false,
        message: 'Invalid email/username or password. Please check your credentials.',
      };
    }

    if (found.status === 'disabled') {
      return {
        ok: false,
        message: 'This account has been disabled by an administrator.',
      };
    }

    const landing: AppModule =
      found.role === 'guest' && found.status !== 'active'
        ? 'my-qr-profile'
        : 'dashboard';

    setAccessDeniedNotice(null);
    setActiveModuleState(landing);
    setState((prev) => ({ ...prev, authenticatedUserId: found.id }));

    return {
      ok: true,
      message: `Signed in as ${found.fullName} (${found.role}).`,
    };
  };

  const logout = () => {
    setAccessDeniedNotice(null);
    setActiveModuleState('dashboard');
    setState((prev) => ({ ...prev, authenticatedUserId: null }));
  };

  const registerGuest = (input: GuestRegistrationInput): AuthResult => {
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    const contactNumber = input.contactNumber.trim();
    const purposeOfVisit = input.purposeOfVisit.trim();

    if (!fullName || !email || !contactNumber || !purposeOfVisit || !input.password) {
      return {
        ok: false,
        message: 'All guest registration fields are required.',
      };
    }

    if (input.password.length < 6) {
      return {
        ok: false,
        message: 'Password must be at least 6 characters long.',
      };
    }

    const duplicate = state.accounts.some(
      (a) => a.email.toLowerCase() === email
    );
    if (duplicate) {
      return {
        ok: false,
        message: 'An account with this email address is already registered.',
      };
    }

    const username =
      email.split('@')[0].replace(/[^a-z0-9.]/g, '') +
      '-' +
      String(Math.floor(100 + Math.random() * 900));

    const snap = getManilaTimeSnapshot(state.demoTimeOverride);
    const newGuest: UserAccount = {
      id: `acc-guest-${Date.now()}`,
      username,
      email,
      password: input.password,
      fullName,
      role: 'guest',
      status: 'pending',
      contactNumber,
      purposeOfVisit,
      qrActive: false,
      createdAt: snap.dateISO,
    };

    setState((prev) => ({
      ...prev,
      accounts: [newGuest, ...prev.accounts],
      authenticatedUserId: newGuest.id,
    }));
    setActiveModuleState('my-qr-profile');
    setAccessDeniedNotice(null);

    return {
      ok: true,
      message:
        'Guest registration submitted. Your account is marked Pending Approval until reviewed by an administrator.',
    };
  };

  const setDemoTimeOverride = (hhmm: string | null) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => ({ ...prev, demoTimeOverride: hhmm }));
  };

  const confirmSchedule = (
    scheduleId: string,
    decision: ProfessorConfirmation
  ) => {
    if (!currentUser) return;
    const target = state.schedules.find((s) => s.id === scheduleId);
    if (!target || target.confirmation === 'cancelled') return;

    // Only the assigned faculty member or an admin may update confirmation
    const isOwner =
      currentUser.role === 'faculty' &&
      currentUser.facultyId === target.facultyId;
    if (!isOwner && currentUser.role !== 'admin') {
      setAccessDeniedNotice(
        'Access denied: Only the assigned professor can accept or decline this class.'
      );
      return;
    }

    const nowSnap = getManilaTimeSnapshot(state.demoTimeOverride);
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) =>
        s.id === scheduleId
          ? { ...s, confirmation: decision, confirmedAt: nowSnap.time12 }
          : s
      ),
    }));
  };

  const updateOwnFacultyProfile = (
    facultyId: string,
    updates: { contactNumber?: string; officeNote?: string }
  ): boolean => {
    if (
      !currentUser ||
      (currentUser.role === 'faculty' && currentUser.facultyId !== facultyId) ||
      (currentUser.role !== 'faculty' && currentUser.role !== 'admin')
    ) {
      setAccessDeniedNotice(
        'Access denied: You may only update your own permitted faculty profile fields.'
      );
      return false;
    }

    setState((prev) => ({
      ...prev,
      faculty: prev.faculty.map((f) =>
        f.id === facultyId
          ? {
              ...f,
              contactNumber:
                updates.contactNumber !== undefined
                  ? updates.contactNumber
                  : f.contactNumber,
              officeNote:
                updates.officeNote !== undefined
                  ? updates.officeNote
                  : f.officeNote,
            }
          : f
      ),
    }));
    return true;
  };

  const getLatestFacultyEvent = (facultyId: string) =>
    roomUse.presence.find((event) => event.facultyId === facultyId);
  const gateRecords = state.faculty.flatMap((member): CampusPresenceRecord[] => {
    const gateEvents = roomUse.presence.filter((event) => event.facultyId === member.id && event.location.kind === 'guardhouse');
    const last = gateEvents[0];
    if (!last) return [];
    return [{
      id: last.id, personId: member.id, personName: member.name, accountRole: 'faculty',
      date: last.date, entryTime: gateEvents.find((event) => event.direction === 'in')?.time ?? null,
      exitTime: last.direction === 'out' ? last.time : null,
      status: last.direction === 'in' ? 'Present on Campus' : 'Outside Campus', gate: guardhouse.label,
    }];
  });
  const presenceRecords = [...gateRecords, ...state.presenceRecords.filter((record) => record.accountRole === 'guest')];
  const getPersonPresence = (personId: string) => presenceRecords.find((record) => record.personId === personId);

  const submitFacultyLocation = (locationCode: string, direction: ScanDirection): AuthResult => {
    if (currentUser?.role !== 'faculty' || currentUser.status !== 'active' || !currentUser.facultyId) {
      return { ok: false, message: 'Use a synthetic faculty session.' };
    }
    const location = getDemoRoomLocations(state.rooms).find((room) => 'GABAY-LOCATION:' + room.id === locationCode.trim());
    if (!location) return { ok: false, message: 'Invalid demo location QR.' };
    const result = scanLocation(roomUseRef.current, currentUser.facultyId, location, direction, manilaTime, schedules);
    if (result.ok) saveRoomUse(result.data);
    return result;
  };

  const submitRoomDecision = (scheduleId: string, action: PolicyAction, destination?: string): AuthResult => {
    const schedule = schedules.find((entry) => entry.id === scheduleId);
    if (!schedule || !currentUser || currentUser.status !== 'active') return { ok: false, message: 'No active demo session or schedule.' };
    const result = decideRoomUse(roomUseRef.current, schedule, action, currentUser, manilaTime, schedules, state.rooms, destination);
    if (result.ok) saveRoomUse(result.data);
    return result;
  };

  const logQrAttempt = (entry: Omit<QrScanLogEntry, 'id'>) => {
    setState((prev) => ({
      ...prev,
      qrScanLogs: [
        { id: `qrlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, ...entry },
        ...prev.qrScanLogs,
      ].slice(0, 50),
    }));
  };

  const processQrScan = (
    qrOrCode: string,
    mode: 'auto' | 'check-in' | 'check-out' = 'auto'
  ): QrScanOutcome => {
    const snap = getManilaTimeSnapshot(state.demoTimeOverride);

    // Application-level RBAC: Guardhouse QR scanner is ONLY for authorized admin/guardhouse personnel
    if (!currentUser || currentUser.role !== 'admin' || currentUser.status !== 'active') {
      return {
        ok: false,
        message:
          'Access denied: Only authorized admin or guardhouse personnel may operate the QR scanner.',
      };
    }

    const rawInput = qrOrCode.trim();
    const normalized = rawInput.toUpperCase();
    if (!normalized) {
      return {
        ok: false,
        message: 'Please scan or enter a valid QR code.',
      };
    }

    // 1. Check if it belongs to a Student account (explicitly prohibited)
    const matchedStudent = state.accounts.find(
      (a) =>
        a.role === 'student' &&
        (a.qrCodeValue?.toUpperCase() === normalized ||
          a.studentIdNumber?.toUpperCase() === normalized ||
          a.email.toUpperCase() === normalized)
    );
    if (matchedStudent) {
      const msg = `Rejected: ${matchedStudent.fullName} is a Student account. Students do not scan QR codes at the Guardhouse.`;
      logQrAttempt({
        timestamp: snap.time12,
        scannedValue: rawInput,
        personName: matchedStudent.fullName,
        accountRole: 'student',
        validationResult: 'Rejected',
        message: msg,
      });
      return { ok: false, personName: matchedStudent.fullName, accountRole: 'student', message: msg };
    }

    // 2. Check Faculty members
    const matchedFaculty = state.faculty.find(
      (f) =>
        f.qrCodeValue.toUpperCase() === normalized
    );

    if (matchedFaculty) {
      // Verify QR is active on both faculty and linked account (if any)
      const linkedAcc = state.accounts.find(
        (a) => a.facultyId === matchedFaculty.id
      );
      if (
        !matchedFaculty.qrActive ||
        (linkedAcc && (linkedAcc.qrActive === false || linkedAcc.status !== 'active'))
      ) {
        const msg = `Rejected: QR code for ${matchedFaculty.name} has been disabled or revoked.`;
        logQrAttempt({
          timestamp: snap.time12,
          scannedValue: rawInput,
          personName: matchedFaculty.name,
          accountRole: 'faculty',
          validationResult: 'Rejected',
          message: msg,
        });
        return { ok: false, personName: matchedFaculty.name, accountRole: 'faculty', message: msg };
      }

      if (mode === 'auto') return { ok: false, message: 'Select Entry Only or Exit Only for a supervised faculty scan.' };
      const outcome = scanLocation(roomUseRef.current, matchedFaculty.id, guardhouse,
        mode === 'check-in' ? 'in' : 'out', snap, schedules);
      if (outcome.ok) saveRoomUse(outcome.data);
      logQrAttempt({
        timestamp: snap.dateISO + ' ' + snap.time24,
        scannedValue: '[demo faculty pass]',
        personName: matchedFaculty.name, accountRole: 'faculty',
        validationResult: outcome.ok ? (mode === 'check-in' ? 'Accepted - Entry' : 'Accepted - Exit') : 'Rejected',
        message: outcome.message,
      });
      return outcome;
    }

    // 3. Check Guest accounts
    const matchedGuest = state.accounts.find(
      (a) =>
        a.role === 'guest' &&
        (a.qrCodeValue?.toUpperCase() === normalized ||
          a.id.toUpperCase() === normalized ||
          a.email.toUpperCase() === normalized)
    );

    if (matchedGuest) {
      if (matchedGuest.status !== 'active') {
        const msg = `Rejected: Guest account (${matchedGuest.fullName}) is currently "${matchedGuest.status.toUpperCase()}". Admin approval and QR issuance are required.`;
        logQrAttempt({
          timestamp: snap.time12,
          scannedValue: rawInput,
          personName: matchedGuest.fullName,
          accountRole: 'guest',
          validationResult: 'Rejected',
          message: msg,
        });
        return { ok: false, personName: matchedGuest.fullName, accountRole: 'guest', message: msg };
      }
      if (!matchedGuest.qrCodeValue || !matchedGuest.qrActive) {
        const msg = `Rejected: QR code for guest ${matchedGuest.fullName} is revoked or not yet issued.`;
        logQrAttempt({
          timestamp: snap.time12,
          scannedValue: rawInput,
          personName: matchedGuest.fullName,
          accountRole: 'guest',
          validationResult: 'Rejected',
          message: msg,
        });
        return { ok: false, personName: matchedGuest.fullName, accountRole: 'guest', message: msg };
      }

      return executePresenceToggle(
        matchedGuest.id,
        matchedGuest.fullName,
        'guest',
        rawInput,
        mode,
        snap
      );
    }

    // 4. Unrecognized QR
    const msg = `Rejected: Unrecognized QR code "${rawInput}". Not linked to an authorized faculty member or approved guest.`;
    logQrAttempt({
      timestamp: snap.time12,
      scannedValue: rawInput,
      personName: 'Unregistered Code',
      accountRole: 'unknown',
      validationResult: 'Rejected',
      message: msg,
    });
    return { ok: false, message: msg };
  };

  const executePresenceToggle = (
    personId: string,
    personName: string,
    accountRole: 'faculty' | 'guest',
    rawInput: string,
    mode: 'auto' | 'check-in' | 'check-out',
    snap: ManilaTimeSnapshot
  ): QrScanOutcome => {
    const existing = state.presenceRecords.find(
      (r) => r.personId === personId && r.date === snap.dateISO
    );
    const isCurrentlyPresent = existing?.status === 'Present on Campus';

    if (mode === 'check-in' && isCurrentlyPresent) {
      const msg = `Duplicate entry blocked: ${personName} is already Present on Campus (Entry: ${existing?.entryTime}).`;
      logQrAttempt({
        timestamp: snap.time12,
        scannedValue: rawInput,
        personName,
        accountRole,
        validationResult: 'Rejected',
        message: msg,
      });
      return { ok: false, personName, accountRole, record: existing, message: msg };
    }

    if (mode === 'check-out' && (!isCurrentlyPresent || !existing?.entryTime)) {
      const msg = `Invalid exit blocked: ${personName} has no active campus entry record today.`;
      logQrAttempt({
        timestamp: snap.time12,
        scannedValue: rawInput,
        personName,
        accountRole,
        validationResult: 'Rejected',
        message: msg,
      });
      return { ok: false, personName, accountRole, record: existing, message: msg };
    }

    const shouldCheckOut =
      mode === 'check-out' || (mode === 'auto' && isCurrentlyPresent);

    if (shouldCheckOut) {
      if (!existing || !existing.entryTime) {
        const msg = `Invalid exit blocked: ${personName} does not have an active entry record.`;
        logQrAttempt({
          timestamp: snap.time12,
          scannedValue: rawInput,
          personName,
          accountRole,
          validationResult: 'Rejected',
          message: msg,
        });
        return { ok: false, personName, accountRole, message: msg };
      }
      const updatedRecord: CampusPresenceRecord = {
        ...existing,
        exitTime: snap.timeWithSeconds,
        status: 'Outside Campus',
      };
      const msg = `Guardhouse Exit Recorded: ${personName} (${accountRole}) is now Outside Campus (Exit: ${snap.time12}).`;
      setState((prev) => ({
        ...prev,
        presenceRecords: prev.presenceRecords.map((r) =>
          r.id === existing.id ? updatedRecord : r
        ),
        qrScanLogs: [
          {
            id: `qrlog-${Date.now()}`,
            timestamp: snap.time12,
            scannedValue: rawInput,
            personName,
            accountRole,
            validationResult: 'Accepted - Exit' as const,
            message: msg,
          },
          ...prev.qrScanLogs,
        ].slice(0, 50),
      }));
      return {
        ok: true,
        action: 'check-out',
        personName,
        accountRole,
        record: updatedRecord,
        message: msg,
      };
    }

    const newRecord: CampusPresenceRecord = {
      id: existing?.id ?? `pres-${personId}-${Date.now()}`,
      personId,
      personName,
      accountRole,
      date: snap.dateISO,
      entryTime: snap.timeWithSeconds,
      exitTime: null,
      status: 'Present on Campus',
      gate: 'Guardhouse Main Scanner',
    };

    const msg = `Guardhouse Entry Recorded: ${personName} (${accountRole}) is now Present on Campus (Entry: ${snap.time12}).`;
    setState((prev) => ({
      ...prev,
      presenceRecords: existing
        ? prev.presenceRecords.map((r) => (r.id === existing.id ? newRecord : r))
        : [newRecord, ...prev.presenceRecords],
      qrScanLogs: [
        {
          id: `qrlog-${Date.now()}`,
          timestamp: snap.time12,
          scannedValue: rawInput,
          personName,
          accountRole,
          validationResult: 'Accepted - Entry' as const,
          message: msg,
        },
        ...prev.qrScanLogs,
      ].slice(0, 50),
    }));

    return {
      ok: true,
      action: 'check-in',
      personName,
      accountRole,
      record: newRecord,
      message: msg,
    };
  };

  // Admin-only mutations
  const approveGuestAccount = (accountId: string) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => {
        if (a.id !== accountId || a.role !== 'guest') return a;
        const uniqueSuffix = Math.random().toString(36).slice(2, 6).toUpperCase();
        const slug = a.fullName
          .toUpperCase()
          .replace(/[^A-Z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 16);
        return {
          ...a,
          status: 'active',
          rejectionReason: undefined,
          qrCodeValue: a.qrCodeValue ?? `GABAY-GUEST-${uniqueSuffix}-${slug}`,
          qrActive: true,
        };
      }),
    }));
  };

  const rejectGuestAccount = (accountId: string, reason?: string) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId && a.role === 'guest'
          ? {
              ...a,
              status: 'rejected',
              rejectionReason:
                reason?.trim() || 'Registration request declined by campus admin.',
              qrActive: false,
              qrCodeValue: undefined,
            }
          : a
      ),
    }));
  };

  const toggleQrStatus = (accountId: string) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === accountId);
      const nextActive = !(target?.qrActive ?? false);
      return {
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === accountId ? { ...a, qrActive: nextActive } : a
        ),
        faculty:
          target?.facultyId
            ? prev.faculty.map((f) =>
                f.id === target.facultyId ? { ...f, qrActive: nextActive } : f
              )
            : prev.faculty,
      };
    });
  };

  const reissueQrCode = (accountId: string) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => {
      const target = prev.accounts.find((a) => a.id === accountId);
      if (!target) return prev;
      const token = Math.random().toString(36).slice(2, 7).toUpperCase();
      const prefix = target.role === 'faculty' ? 'GABAY-FAC' : 'GABAY-GUEST';
      const newCode = `${prefix}-${token}-${target.username.toUpperCase()}`;
      return {
        ...prev,
        accounts: prev.accounts.map((a) =>
          a.id === accountId ? { ...a, qrCodeValue: newCode, qrActive: true } : a
        ),
        faculty:
          target.facultyId
            ? prev.faculty.map((f) =>
                f.id === target.facultyId
                  ? { ...f, qrCodeValue: newCode, qrActive: true }
                  : f
              )
            : prev.faculty,
      };
    });
  };

  const createAccount = (
    acc: Omit<UserAccount, 'id' | 'createdAt'>
  ): AuthResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Unauthorized.' };
    }
    const emailLower = acc.email.trim().toLowerCase();
    if (state.accounts.some((a) => a.email.toLowerCase() === emailLower)) {
      return { ok: false, message: 'Email already exists.' };
    }
    const snap = getManilaTimeSnapshot(state.demoTimeOverride);
    const created: UserAccount = {
      ...acc,
      id: `acc-${Date.now()}`,
      email: emailLower,
      createdAt: snap.dateISO,
    };
    setState((prev) => ({ ...prev, accounts: [created, ...prev.accounts] }));
    return { ok: true, message: `Created ${created.role} account for ${created.fullName}.` };
  };

  const updateAccountStatus = (
    accountId: string,
    status: UserAccount['status']
  ) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) =>
        a.id === accountId ? { ...a, status } : a
      ),
    }));
  };

  const upsertBuilding = (entry: CampusBuildingOrFacility) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => {
      const exists = prev.buildings.some((b) => b.id === entry.id);
      return {
        ...prev,
        buildings: exists
          ? prev.buildings.map((b) => (b.id === entry.id ? entry : b))
          : [...prev.buildings, entry],
      };
    });
  };

  const upsertRoom = (room: FloorRoomSpace) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => {
      const exists = prev.rooms.some((r) => r.id === room.id);
      return {
        ...prev,
        rooms: exists
          ? prev.rooms.map((r) => (r.id === room.id ? room : r))
          : [...prev.rooms, room],
      };
    });
  };

  const upsertFaculty = (member: FacultyMember) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => {
      const exists = prev.faculty.some((f) => f.id === member.id);
      return {
        ...prev,
        faculty: exists
          ? prev.faculty.map((f) => (f.id === member.id ? member : f))
          : [...prev.faculty, member],
      };
    });
  };

  const upsertSchedule = (schedule: ClassSchedule) => {
    if (currentUser?.role !== 'admin') return { ok: false, message: 'Demo admin only.' };
    if (!isValidSchedule(schedule) || !state.rooms.some(r => r.id === schedule.roomId && r.isClassroom) || !state.faculty.some(f => f.id === schedule.facultyId)) return { ok: false, message: 'Enter a valid date, room, faculty and times.' };
    if (conflictingSchedules(schedule, state.schedules).length) return { ok: false, message: 'Conflict with another room or faculty assignment.' };
    setState((prev) => {
      const exists = prev.schedules.some((s) => s.id === schedule.id);
      return {
        ...prev,
        schedules: exists
          ? prev.schedules.map((s) => (s.id === schedule.id ? schedule : s))
          : [...prev.schedules, schedule],
      };
    });
    return { ok: true, message: 'Schedule saved.' };
  };

  const cancelSchedule = (scheduleId: string): AuthResult => {
    if (currentUser?.role !== 'admin' || currentUser.status !== 'active') return { ok: false, message: 'Demo coordinator only.' };
    const schedule = schedules.find((entry) => entry.id === scheduleId);
    if (!schedule || schedule.confirmation === 'cancelled') return { ok: false, message: 'No cancellable assignment.' };
    if (schedule.localDate < manilaTime.dateISO || (schedule.localDate === manilaTime.dateISO &&
      timeToMinutes(schedule.startTime) <= manilaTime.minutesFromMidnight)) {
      return { ok: false, message: 'This slot has started. Use the room-use workflow for an authorized release.' };
    }
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((entry) => entry.id === scheduleId ? { ...entry, confirmation: 'cancelled' } : entry),
    }));
    return { ok: true, message: 'Dated schedule instance cancelled.' };
  };

  const upsertConsultation = (slot: ConsultationSlot) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => {
      const exists = prev.consultations.some((c) => c.id === slot.id);
      return {
        ...prev,
        consultations: exists
          ? prev.consultations.map((c) => (c.id === slot.id ? slot : c))
          : [...prev.consultations, slot],
      };
    });
  };

  const deleteConsultation = (slotId: string) => {
    if (currentUser?.role !== 'admin') return;
    setState((prev) => ({
      ...prev,
      consultations: prev.consultations.filter((c) => c.id !== slotId),
    }));
  };

  const resetDemoData = () => {
    if (currentUser?.role !== 'admin' || currentUser.status !== 'active') return;
    saveRoomUse(emptyRoomUse());
    const snap = getManilaTimeSnapshot(null);
    setState({
      accounts: INITIAL_ACCOUNTS,
      buildings: INITIAL_CAMPUS_ENTRIES,
      rooms: CSD_FLOOR_SPACES,
      faculty: INITIAL_FACULTY,
      schedules: INITIAL_SCHEDULES,
      consultations: INITIAL_CONSULTATION_SLOTS,
      presenceRecords: [],
      qrScanLogs: [],
      authenticatedUserId: state.authenticatedUserId,
      demoTimeOverride: DEMO_TIME,
    });
  };

  const openDirectionsTo = (destinationEntryId: string) => {
    setDirectionsEndId(destinationEntryId);
    setActiveModule('walking-directions');
  };

  const openBuildingInMap = (entryId: string) => {
    setSelectedMapEntryId(entryId);
    setActiveModule('campus-map');
  };

  const openCsdRoomDirectory = (roomId?: string, floor?: FloorPlanId) => {
    if (!canAccessModule('room-directory', currentUser)) {
      setAccessDeniedNotice(
        'Access denied: Indoor room directory is available for students, faculty, and administrators.'
      );
      return;
    }
    if (floor) {
      setSelectedCsdFloor(floor);
    } else if (roomId) {
      const found = state.rooms.find((r) => r.id === roomId);
      if (found) setSelectedCsdFloor(found.floor);
    }
    if (roomId) setSelectedRoomId(roomId);
    setActiveModule('room-directory');
  };

  return (
    <GabayContext.Provider
      value={{
        activeModule: activeModuleState,
        setActiveModule,
        accessDeniedNotice,
        clearAccessDeniedNotice,
        canAccessModule,
        selectedMapEntryId,
        setSelectedMapEntryId,
        selectedCsdFloor,
        setSelectedCsdFloor,
        selectedRoomId,
        setSelectedRoomId,
        directionsStartId,
        setDirectionsStartId,
        directionsEndId,
        setDirectionsEndId,
        openDirectionsTo,
        openBuildingInMap,
        openCsdRoomDirectory,
        accounts: state.accounts,
        buildings: state.buildings,
        rooms: state.rooms,
        faculty: state.faculty,
        schedules,
        consultations: state.consultations,
        presenceRecords,
        roomUse,
        submitFacultyLocation,
        submitRoomDecision,
        getLatestFacultyEvent,
        qrScanLogs: state.qrScanLogs,
        manilaTime,
        liveManilaTime,
        lastUpdatedLabel,
        demoTimeOverride: state.demoTimeOverride,
        setDemoTimeOverride,
        currentUser,
        login,
        logout,
        registerGuest,
        confirmSchedule,
        updateOwnFacultyProfile,
        processQrScan,
        getPersonPresence,
        approveGuestAccount,
        rejectGuestAccount,
        toggleQrStatus,
        reissueQrCode,
        createAccount,
        updateAccountStatus,
        upsertBuilding,
        upsertRoom,
        upsertFaculty,
        upsertSchedule,
        cancelSchedule,
        upsertConsultation,
        deleteConsultation,
        resetDemoData,
      }}
    >
      {children}
    </GabayContext.Provider>
  );
};

export function useGabay(): GabayContextValue {
  const ctx = useContext(GabayContext);
  if (!ctx) throw new Error('useGabay must be used inside GabayProvider');
  return ctx;
}
