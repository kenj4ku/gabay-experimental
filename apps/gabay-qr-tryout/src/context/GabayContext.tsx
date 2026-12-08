import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import type { AppModule, CampusBuildingOrFacility, CampusPresenceRecord, ClassSchedule, ConsultationSlot, FacultyMember, FloorPlanId, FloorRoomSpace, ProfessorConfirmation, QrScanLogEntry, UserAccount } from '../types/gabay';
import type { CampusSession, LastRecordedLocation, LocationSession, ScannerStation } from '../../server/qrDomain';
import { evaluateRoomAvailability, getManilaTimeSnapshot } from '../utils/availability';

interface SharedState {
  accounts: UserAccount[];
  buildings: CampusBuildingOrFacility[];
  rooms: FloorRoomSpace[];
  faculty: FacultyMember[];
  schedules: ClassSchedule[];
  consultations: ConsultationSlot[];
  presenceRecords: CampusPresenceRecord[];
  qrScanLogs: QrScanLogEntry[];
  demoTimeOverride: string | null;
}

export interface SharedSnapshot {
  state: SharedState;
  currentUser: UserAccount | null;
  sync: { revision: number; updatedAt: string; serverNow?: string };
  serverNow?: string;
  scanners: ScannerStation[];
  campusSessions: CampusSession[];
  locationSessions: LocationSession[];
  lastRecordedLocations: LastRecordedLocation[];
  personRevisions: Record<string, number>;
}

export interface AuthResult { ok: boolean; message: string }
export interface QrScanOutcome extends AuthResult {
  action?: 'check-in' | 'check-out';
  personName?: string;
  accountRole?: string;
  record?: CampusPresenceRecord;
}
export interface GuestRegistrationInput {
  fullName: string; email: string; contactNumber: string; purposeOfVisit: string; password: string;
}
interface ApiResult extends QrScanOutcome { snapshot?: SharedSnapshot }

const EMPTY_STATE: SharedState = {
  accounts: [], buildings: [], rooms: [],
  faculty: [], schedules: [], consultations: [], presenceRecords: [], qrScanLogs: [], demoTimeOverride: null,
};
const MEMBER_MODULES: AppModule[] = ['dashboard', 'campus-map', 'directory', 'room-directory', 'room-schedules', 'faculty-directory', 'consultation-hours', 'walking-directions'];

function useGabayState() {
  const [state, setState] = useState<SharedState>(EMPTY_STATE);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [activeModule, setActiveModuleState] = useState<AppModule>(() => {
    const requested = new URLSearchParams(window.location.search).get('view') as AppModule;
    return [...MEMBER_MODULES, 'my-qr-profile', 'guardhouse-scanner', 'admin'].includes(requested) ? requested : 'dashboard';
  });
  const [selectedMapEntryId, setSelectedMapEntryId] = useState<string | null>(null);
  const [selectedCsdFloor, setSelectedCsdFloor] = useState<FloorPlanId>('first-floor');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [selectedRoomBuildingId, setSelectedRoomBuildingId] = useState('computer-studies-department');
  const [directionsStartId, setDirectionsStartId] = useState('administration-building');
  const [directionsEndId, setDirectionsEndId] = useState('computer-studies-department');
  const [directionsActive, setDirectionsActive] = useState(false);
  const [accessDeniedNotice, setAccessDeniedNotice] = useState<string | null>(null);
  const [scanners, setScanners] = useState<ScannerStation[]>([]);
  const [campusSessions, setCampusSessions] = useState<CampusSession[]>([]);
  const [locationSessions, setLocationSessions] = useState<LocationSession[]>([]);
  const [lastRecordedLocations, setLastRecordedLocations] = useState<LastRecordedLocation[]>([]);
  const [personRevisions, setPersonRevisions] = useState<Record<string, number>>({});
  const [connectionStatus, setConnectionStatus] = useState<'loading' | 'connected' | 'offline'>('loading');
  const [syncFeedback, setSyncFeedback] = useState<AuthResult | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [serverOffset, setServerOffset] = useState(0);
  const [tick, setTick] = useState(0);
  const revisionRef = useRef(-1);
  const generationRef = useRef(0);
  const loadingRef = useRef(false);
  const savingRef = useRef(false);
  const retryRequestsRef = useRef(new Map<string, string>());

  const clearSession = useCallback(() => {
    setCurrentUser(null); setState(EMPTY_STATE); revisionRef.current = -1;
    setScanners([]); setCampusSessions([]); setLocationSessions([]);
    setLastRecordedLocations([]); setPersonRevisions({});
    setSyncFeedback(null); setAccessDeniedNotice(null); setLastSyncedAt(null);
    retryRequestsRef.current.clear();
    setActiveModuleState('dashboard');
    const url = new URL(window.location.href);
    url.searchParams.delete('view');
    window.history.replaceState(null, '', url);
  }, []);

  const applySnapshot = useCallback((snapshot: SharedSnapshot) => {
    if (!snapshot?.state || !snapshot.sync) return;
    if (snapshot.sync.revision < revisionRef.current) return;
    revisionRef.current = snapshot.sync.revision;
    setState(snapshot.state);
    setCurrentUser(snapshot.currentUser ?? null);
    setScanners(snapshot.scanners ?? []);
    setCampusSessions(snapshot.campusSessions ?? []);
    setLocationSessions(snapshot.locationSessions ?? []);
    setLastRecordedLocations(snapshot.lastRecordedLocations ?? []);
    setPersonRevisions(snapshot.personRevisions ?? {});
    const now = snapshot.serverNow ?? snapshot.sync.serverNow;
    if (now && Number.isFinite(Date.parse(now))) setServerOffset(Date.parse(now) - Date.now());
    setLastSyncedAt(new Date().toISOString());
    setConnectionStatus('connected');
  }, []);

  const refreshSharedState = useCallback(async () => {
    if (loadingRef.current || savingRef.current) return;
    loadingRef.current = true;
    const generation = generationRef.current;
    try {
      const response = await fetch('/api/auth/session', { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error('Shared data could not be loaded.');
      const snapshot = await response.json() as SharedSnapshot;
      if (generation === generationRef.current) {
        if (snapshot.currentUser) applySnapshot(snapshot);
        else { clearSession(); setConnectionStatus('connected'); }
      }
    } catch {
      if (generation === generationRef.current) setConnectionStatus('offline');
    } finally {
      loadingRef.current = false;
    }
  }, [applySnapshot, clearSession]);

  useEffect(() => {
    void refreshSharedState();
    const events = currentUser ? new EventSource('/api/events', { withCredentials: true }) : null;
    const refresh = () => { void refreshSharedState(); };
    if (events) {
      events.onmessage = refresh;
      events.addEventListener('revision', refresh);
      events.onopen = refresh;
    }
    const poll = window.setInterval(refresh, 5000);
    const clock = window.setInterval(() => setTick(value => value + 1), 1000);
    window.addEventListener('online', refresh);
    const offline = () => setConnectionStatus('offline');
    window.addEventListener('offline', offline);
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) { generationRef.current += 1; clearSession(); loadingRef.current = false; refresh(); }
    };
    window.addEventListener('pageshow', restore);
    return () => {
      events?.close(); window.clearInterval(poll); window.clearInterval(clock);
      window.removeEventListener('online', refresh); window.removeEventListener('offline', offline);
      window.removeEventListener('pageshow', restore);
    };
  }, [refreshSharedState, currentUser?.id, clearSession]);

  const request = async (path: string, body: unknown, retryKey?: string): Promise<ApiResult> => {
    if (savingRef.current) return { ok: false, message: 'Another update is saving. Please wait for its result.' };
    savingRef.current = true;
    setIsSaving(true);
    setSyncFeedback(null);
    try {
      const response = await fetch(path, { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
      const result = await response.json() as ApiResult & Partial<SharedSnapshot>;
      if (response.status === 401 && !path.startsWith('/api/auth/')) clearSession();
      if (retryKey && response.status < 500) retryRequestsRef.current.delete(retryKey);
      if (response.status >= 500) setConnectionStatus("offline");
      if (result.snapshot) applySnapshot(result.snapshot);
      else if (result.state && result.sync) applySnapshot(result as SharedSnapshot);
      const outcome = { ...result, ok: response.ok && result.ok !== false,
        message: result.message ?? (response.ok ? 'Saved to shared records.' : 'The server rejected this update.') };
      setSyncFeedback(outcome);
      if (!outcome.ok) setAccessDeniedNotice(outcome.message);
      return outcome;
    } catch {
      setConnectionStatus('offline');
      const outcome = { ok: false, message: 'Connection lost. The update is unconfirmed. Retry the same action to check its saved result.' };
      setSyncFeedback(outcome);
      setAccessDeniedNotice(outcome.message);
      return outcome;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const runAction = async (action: string, args: unknown[]): Promise<ApiResult> => {
    const key = JSON.stringify({ action, args });
    const requestId = retryRequestsRef.current.get(key) ?? crypto.randomUUID();
    retryRequestsRef.current.set(key, requestId);
    return request('/api/actions', { action, args, requestId, expectedRevision: revisionRef.current }, key);
  };
  const canAccessModule = (module: AppModule, user: UserAccount | null = currentUser): boolean => {
    if (!user) return false;
    if (user.status === 'disabled') return false;
    if (user.role === 'admin') return module !== 'my-qr-profile';
    if (user.role === 'guest' && user.status !== 'active') return module === 'my-qr-profile';
    if (user.role === 'guest') return ['dashboard', 'campus-map', 'directory', 'walking-directions', 'my-qr-profile'].includes(module);
    return MEMBER_MODULES.includes(module) || (user.role === 'faculty' && module === 'my-qr-profile');
  };
  const setActiveModule = (module: AppModule) => {
    if (!canAccessModule(module)) { setAccessDeniedNotice('Sign in with an authorized account to open this section.'); return; }
    setAccessDeniedNotice(null);
    setActiveModuleState(module);
    const url = new URL(window.location.href);
    url.searchParams.set('view', module);
    window.history.replaceState(null, '', url);
  };
  useEffect(() => {
    if (connectionStatus === 'loading') return;
    if (currentUser?.role === 'guest' && currentUser.status !== 'active') setActiveModuleState('my-qr-profile');
    else if (!canAccessModule(activeModule)) setActiveModuleState('dashboard');
  }, [currentUser?.id, currentUser?.role, currentUser?.status, connectionStatus]);

  const login = async (identifier: string, password: string): Promise<AuthResult> => {
    generationRef.current += 1;
    const result = await request('/api/auth/login', { identifier, password });
    if (result.ok) { setAccessDeniedNotice(null); setActiveModuleState('dashboard'); }
    return result;
  };
  const registerGuest = async (input: GuestRegistrationInput): Promise<AuthResult> => {
    generationRef.current += 1;
    const result = await request('/api/auth/register', input);
    if (result.ok) { setAccessDeniedNotice(null); setActiveModuleState('my-qr-profile'); }
    return result;
  };
  const logout = async () => {
    generationRef.current += 1;
    const result = await request('/api/auth/logout', {});
    if (result.ok) clearSession();
  };

  const manilaTime = useMemo(() => getManilaTimeSnapshot(state.demoTimeOverride, new Date(Date.now() + serverOffset)), [state.demoTimeOverride, serverOffset, tick]);
  const roomAvailability = useMemo(() => Object.fromEntries(state.rooms.map(room => [room.id,
    evaluateRoomAvailability(room.id, state.schedules, manilaTime.minutesFromMidnight)])), [state.rooms, state.schedules, manilaTime.minutesFromMidnight]);
  const getPersonPresence = (personId: string) => {
    const active = campusSessions.some(session => session.personId === personId && !session.endedAt);
    return state.presenceRecords.find(record => record.personId === personId &&
      (active ? record.status === 'Present on Campus' : record.date === manilaTime.dateISO));
  };
  const processQrScan = async (qrValue: string, action: 'check-in' | 'check-out', scannerId?: string): Promise<QrScanOutcome> => {
    const station = scanners.find(scanner => scanner.id === scannerId) ?? scanners[0];
    if (!station) return { ok: false, message: 'No authorized scanner is available for this account.' };
    const key = JSON.stringify({ scannerId: station.id, qrValue, action });
    const requestId = retryRequestsRef.current.get(key) ?? crypto.randomUUID();
    retryRequestsRef.current.set(key, requestId);
    const person = state.faculty.find(member => member.qrCodeValue === qrValue);
    return request('/api/scans', { scannerId: station.id, qrValue, action, requestId,
      expectedPersonRevision: person ? personRevisions[person.id] ?? 0 : undefined }, key);
  };
  const openDirectionsTo = (destination: string) => { setDirectionsEndId(destination); setDirectionsActive(true); setActiveModule('walking-directions'); };
  const openBuildingInMap = (id: string) => { setSelectedMapEntryId(id); setActiveModule('campus-map'); };
  const openRoomDirectory = (buildingId: string, roomId?: string, floor?: FloorPlanId) => {
    if (!canAccessModule('room-directory')) { setActiveModule('room-directory'); return; }
    const room = roomId ? state.rooms.find(candidate => candidate.id === roomId && candidate.buildingId === buildingId) : null;
    setSelectedRoomBuildingId(buildingId);
    if (floor) setSelectedCsdFloor(floor);
    else if (room) setSelectedCsdFloor(room.floor);
    if (room) setSelectedRoomId(room.id);
    setActiveModule('room-directory');
  };
  const openCsdRoomDirectory = (roomId?: string, floor?: FloorPlanId) => openRoomDirectory('computer-studies-department', roomId, floor);

  return {
    ...state, currentUser, activeModule, setActiveModule,
    canAccessModule, accessDeniedNotice, clearAccessDeniedNotice: () => setAccessDeniedNotice(null),
    selectedMapEntryId, setSelectedMapEntryId, selectedCsdFloor, setSelectedCsdFloor, selectedRoomId, setSelectedRoomId,
    selectedRoomBuildingId, setSelectedRoomBuildingId, openRoomDirectory,
    directionsStartId, setDirectionsStartId, directionsEndId, setDirectionsEndId, directionsActive, setDirectionsActive,
    openDirectionsTo, openBuildingInMap, openCsdRoomDirectory, manilaTime, roomAvailability, getPersonPresence,
    login, logout, registerGuest, processQrScan, scanners, campusSessions, locationSessions, lastRecordedLocations,
    isSaving, syncFeedback, connectionStatus, lastSyncedAt, refreshSharedState,
    lastUpdatedLabel: lastSyncedAt ? getManilaTimeSnapshot(null, new Date(lastSyncedAt)).time12 : 'Waiting for shared records',
    setDemoTimeOverride: (value: string | null) => runAction('setDemoTimeOverride', [value]),
    confirmSchedule: (id: string, decision: ProfessorConfirmation) => runAction('confirmSchedule', [id, decision]),
    updateOwnFacultyProfile: async (id: string, updates: {contactNumber?: string; officeNote?: string}) => (await runAction('updateOwnFacultyProfile', [id, updates])).ok,
    approveGuestAccount: (id: string) => runAction('approveGuestAccount', [id]),
    rejectGuestAccount: (id: string, reason?: string) => runAction('rejectGuestAccount', [id, reason]),
    toggleQrStatus: (id: string) => runAction('toggleQrStatus', [id]),
    reissueQrCode: (id: string) => runAction('reissueQrCode', [id]),
    createAccount: (account: Omit<UserAccount, 'id' | 'createdAt'>) => runAction('createAccount', [account]),
    updateAccountStatus: (id: string, status: UserAccount['status']) => runAction('updateAccountStatus', [id, status]),
    upsertBuilding: (entry: CampusBuildingOrFacility) => runAction('upsertBuilding', [entry]),
    upsertRoom: (room: FloorRoomSpace) => runAction('upsertRoom', [room]),
    upsertFaculty: (member: FacultyMember) => runAction('upsertFaculty', [member]),
    upsertSchedule: (schedule: ClassSchedule) => runAction('upsertSchedule', [schedule]),
    deleteSchedule: (id: string) => runAction('deleteSchedule', [id]),
    upsertConsultation: (slot: ConsultationSlot) => runAction('upsertConsultation', [slot]),
    deleteConsultation: (id: string) => runAction('deleteConsultation', [id]),
    resetDemoData: () => runAction('resetDemoData', []),
  };
}

const GabayContext = createContext<ReturnType<typeof useGabayState> | null>(null);
export function GabayProvider({ children }: { children: React.ReactNode }) {
  return <GabayContext.Provider value={useGabayState()}>{children}</GabayContext.Provider>;
}
export function useGabay() {
  const context = useContext(GabayContext);
  if (!context) throw new Error('useGabay must be used inside GabayProvider');
  return context;
}
