import React, { useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  DoorOpen,
  Lock,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import {
  CampusBuildingOrFacility,
  ClassSchedule,
  ConsultationSlot,
  FacultyMember,
  FloorPlanId,
  FloorRoomSpace,
  ProfessorConfirmation,
  UserRole,
} from '../types/gabay';
import { evaluateRoomAvailability, format24To12 } from '../utils/availability';
import { QrCodePreview } from './QrCodePreview';
import {
  ConfirmationStatusText,
  PresenceStatusText,
  RoomStatusText,
} from './StatusIndicators';

type AdminTab =
  | 'overview'
  | 'accounts'
  | 'buildings'
  | 'rooms'
  | 'faculty'
  | 'schedules'
  | 'consultations'
  | 'presence';

export const AdminModule: React.FC = () => {
  const [scheduleDate, setScheduleDate] = useState('');
  const {
    currentUser,
    accounts,
    buildings,
    rooms,
    faculty,
    schedules,
    consultations,
    presenceRecords,
    manilaTime,
    demoTimeOverride,
    setDemoTimeOverride,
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
  } = useGabay();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Account Creation Form State
  const [newAccRole, setNewAccRole] = useState<UserRole>('student');
  const [newAccName, setNewAccName] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccUsername, setNewAccUsername] = useState('');
  const [newAccPassword, setNewAccPassword] = useState('password123');
  const [newAccFacultyId, setNewAccFacultyId] = useState(
    faculty[0]?.id ?? 'fac-roberto'
  );
  const [newAccStudentId, setNewAccStudentId] = useState('2026-BUP-0201');
  const [newAccBlock, setNewAccBlock] = useState('BSCS-3A');

  // Building Edit Form State
  const [editingBuildingId, setEditingBuildingId] = useState<string>(
    buildings[0]?.id ?? ''
  );
  const selectedBuildingForEdit = useMemo(
    () => buildings.find((b) => b.id === editingBuildingId) ?? buildings[0],
    [buildings, editingBuildingId]
  );
  const [bldgCategory, setBldgCategory] = useState('');
  const [bldgDesc, setBldgDesc] = useState('');
  const [bldgFloors, setBldgFloors] = useState<number>(1);

  // New Classroom Form State
  const [newRoomLabel, setNewRoomLabel] = useState('');
  const [newRoomFloor, setNewRoomFloor] = useState<FloorPlanId>('first-floor');
  const [newRoomCapacity, setNewRoomCapacity] = useState(40);

  // New Faculty Form State
  const [facName, setFacName] = useState('');
  const [facDept, setFacDept] = useState('Computer Studies Department');
  const [facDesignation, setFacDesignation] = useState('Instructor I');
  const [facEmail, setFacEmail] = useState('');

  // New Schedule Form State (Classrooms Only)
  const interactiveClassrooms = useMemo(
    () => rooms.filter((r) => r.isClassroom && r.interactive),
    [rooms]
  );
  const [schedRoomId, setSchedRoomId] = useState(
    interactiveClassrooms[0]?.id ?? 'csd-1f-ecb-11'
  );
  const [schedSubjectCode, setSchedSubjectCode] = useState('');
  const [schedSubjectTitle, setSchedSubjectTitle] = useState('');
  const [schedBlock, setSchedBlock] = useState('BSCS-3A');
  const [schedFacultyId, setSchedFacultyId] = useState(
    faculty[0]?.id ?? 'fac-juan'
  );
  const [schedStart, setSchedStart] = useState('10:30');
  const [schedEnd, setSchedEnd] = useState('12:00');
  const [schedConf, setSchedConf] = useState<ProfessorConfirmation>('pending');

  // New Consultation Form State
  const [consFacultyId, setConsFacultyId] = useState(
    faculty[0]?.id ?? 'fac-juan'
  );
  const [consDay, setConsDay] = useState('Tuesday');
  const [consStart, setConsStart] = useState('13:00');
  const [consEnd, setConsEnd] = useState('15:00');
  const [consLocation, setConsLocation] = useState(
    'Computer Studies Faculty Office (CSD 2F)'
  );
  const [consNotes, setConsNotes] = useState('');

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 4000);
  };

  // Application-level RBAC check (No free demo role switching!)
  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-xl mx-auto text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6 text-orange-600" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Administrator Access Required
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          You do not have permission to access the GABAY Admin Management dashboard. Only authorized administrator accounts may approve guests, issue QR codes, or modify campus records.
        </p>
      </div>
    );
  }

  const roomStatusSummary = interactiveClassrooms.reduce(
    (acc, r) => {
      const ev = evaluateRoomAvailability(
        r.id,
        schedules,
        manilaTime
      );
      if (ev.status === 'Scheduled') acc.occupied++;
      else if (ev.status === 'Tentative') acc.pending++;
      else if (ev.status === 'No class scheduled') acc.unoccupied++;
      return acc;
    },
    { occupied: 0, pending: 0, unoccupied: 0 }
  );

  const presentCount = presenceRecords.filter(
    (p) => p.status === 'Present on Campus'
  ).length;

  const guestAccounts = accounts.filter((a) => a.role === 'guest');
  const pendingGuestsCount = guestAccounts.filter(
    (g) => g.status === 'pending'
  ).length;
  const nonGuestAccounts = accounts.filter((a) => a.role !== 'guest');

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim() || !newAccEmail.trim() || !newAccPassword.trim()) {
      return;
    }
    const username =
      newAccUsername.trim() ||
      newAccEmail.trim().split('@')[0].toLowerCase();
    const linkedFac =
      newAccRole === 'faculty'
        ? faculty.find((f) => f.id === newAccFacultyId)
        : undefined;

    const res = createAccount({
      username,
      email: newAccEmail.trim(),
      password: newAccPassword,
      fullName: newAccName.trim(),
      role: newAccRole,
      status: 'active',
      facultyId: linkedFac?.id,
      studentIdNumber: newAccRole === 'student' ? newAccStudentId : undefined,
      block: newAccRole === 'student' ? newAccBlock : undefined,
      qrCodeValue: linkedFac?.qrCodeValue,
      qrActive: linkedFac ? linkedFac.qrActive : false,
    });

    notify(res.message);
    if (res.ok) {
      setNewAccName('');
      setNewAccEmail('');
      setNewAccUsername('');
    }
  };

  const handleLoadBuildingIntoForm = (b: CampusBuildingOrFacility) => {
    setEditingBuildingId(b.id);
    setBldgCategory(b.category);
    setBldgDesc(b.description);
    setBldgFloors(b.floors);
  };

  const handleSaveBuilding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBuildingForEdit) return;
    upsertBuilding({
      ...selectedBuildingForEdit,
      category: bldgCategory || selectedBuildingForEdit.category,
      description: bldgDesc || selectedBuildingForEdit.description,
      floors: bldgFloors,
    });
    notify(`Updated ${selectedBuildingForEdit.fullName}.`);
  };

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomLabel.trim()) return;
    const id = `csd-${newRoomFloor === 'first-floor' ? '1f' : '2f'}-custom-${Date.now()}`;
    const room: FloorRoomSpace = {
      id,
      label: newRoomLabel.trim().toUpperCase(),
      buildingId: 'computer-studies-department',
      floor: newRoomFloor,
      floorLabel: newRoomFloor === 'first-floor' ? 'First Floor' : 'Second Floor',
      kind: 'classroom',
      interactive: true,
      isClassroom: true,
      capacity: newRoomCapacity,
      description: `Admin-added classroom on ${
        newRoomFloor === 'first-floor' ? 'First Floor' : 'Second Floor'
      }.`,
      rect: {
        x: 775,
        y: newRoomFloor === 'first-floor' ? 742 : 200,
        width: 80,
        height: 60,
      },
    };
    upsertRoom(room);
    setNewRoomLabel('');
    notify(`Added classroom ${room.label} to CSD Directory.`);
  };

  const handleAddFaculty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!facName.trim()) return;
    const idx = faculty.length + 1;
    const code = `FAC-DEMO-${String(idx).padStart(3, '0')}`;
    const parts = facName.trim().split(/\s+/);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : facName.trim().slice(0, 2).toUpperCase();
    const member: FacultyMember = {
      id: `fac-${Date.now()}`,
      employeeCode: code,
      name: facName.trim(),
      department: facDept.trim() || 'Computer Studies Department',
      designation: facDesignation.trim() || 'Instructor',
      email:
        facEmail.trim() ||
        `${facName.trim().toLowerCase().replace(/\s+/g, '.')}@gabay.invalid`,
      qrCodeValue: `GABAY-${code}-${facName.trim().toUpperCase().replace(/\s+/g, '-')}`,
      qrActive: true,
      initials,
    };
    upsertFaculty(member);
    setFacName('');
    setFacEmail('');
    notify(`Added faculty profile for ${member.name} with QR code ${member.qrCodeValue}.`);
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedSubjectCode.trim() || !schedSubjectTitle.trim()) return;
    const sched: ClassSchedule = {
      id: `sched-${Date.now()}`,
      roomId: schedRoomId,
      localDate: scheduleDate || manilaTime.dateISO,
      subjectCode: schedSubjectCode.trim().toUpperCase(),
      subjectTitle: schedSubjectTitle.trim(),
      block: schedBlock.trim().toUpperCase() || 'BSCS-3A',
      facultyId: schedFacultyId,
      startTime: schedStart,
      endTime: schedEnd,
      confirmation: schedConf,
    };
    const result = upsertSchedule(sched);
    if (!result.ok) { notify(result.message); return; }
    setSchedSubjectCode('');
    setSchedSubjectTitle('');
    notify(
      `Scheduled ${sched.subjectCode} (${sched.block}) from ${sched.startTime} to ${sched.endTime}.`
    );
  };

  const handleAddConsultation = (e: React.FormEvent) => {
    e.preventDefault();
    const slot: ConsultationSlot = {
      id: `cons-${Date.now()}`,
      facultyId: consFacultyId,
      day: consDay,
      startTime: consStart,
      endTime: consEnd,
      location: consLocation.trim() || 'Computer Studies Faculty Office',
      notes: consNotes.trim() || undefined,
    };
    upsertConsultation(slot);
    setConsNotes('');
    notify('Added faculty consultation schedule.');
  };

  return (
    <div className="space-y-5">
      {/* Header + Time Simulator */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold text-blue-700">
              ADMIN MANAGEMENT · AUTHORIZED PORTAL
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              Campus Operations, Account Approvals &amp; QR Issuance
            </h2>
            <p className="text-xs text-slate-500">
              Manage guest approvals, user accounts, QR code issuance, buildings, classrooms, schedules, and consultation hours.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              resetDemoData();
              notify('Reset demo data and restored the initial simulated schedule time.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>

        {/* Demo Time Override Control */}
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Clock className="w-4 h-4 text-orange-600 shrink-0" />
            <div>
              <span className="font-bold text-slate-800">
                Schedule evaluation (Asia/Manila):
              </span>{' '}
              <span className="font-bold text-blue-700 tabular-nums">
                {manilaTime.time12}
              </span>{' '}
              <span className="text-slate-500">
                ({manilaTime.isDemoOverride ? 'Simulated, synthetic date ' + manilaTime.dateISO : 'Live Manila time'})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { label: '07:30 AM', val: '07:30' },
              { label: '08:00 AM', val: '08:00' },
              { label: '08:15 AM', val: '08:15' },
              { label: '08:30 AM', val: '08:30' },
              { label: '09:30 AM', val: '09:30' },
              { label: '13:30 PM', val: '13:30' },
              { label: '16:15 PM', val: '16:15' },
              { label: '20:00 PM', val: '20:00' },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => {
                  setDemoTimeOverride(preset.val);
                  notify(`Simulated Asia/Manila time set to ${preset.label}.`);
                }}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                  demoTimeOverride === preset.val
                    ? 'bg-orange-600 text-white border-orange-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <input
              type="time"
              value={demoTimeOverride ?? manilaTime.time24}
              onChange={(e) => setDemoTimeOverride(e.target.value)}
              aria-label="Custom demo time"
              className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-md"
            />
            <button
              type="button"
              onClick={() => {
                setDemoTimeOverride(null);
                notify('Schedule evaluation now uses live Asia/Manila time.');
              }}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold border transition-colors ${
                demoTimeOverride === null
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Use Live Manila Time
            </button>
          </div>
        </div>

        {feedback && (
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs font-medium text-blue-900">
            {feedback}
          </div>
        )}
      </div>

      {/* Admin Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        {(
          [
            { id: 'overview', label: 'Overview' },
            {
              id: 'accounts',
              label:
                pendingGuestsCount > 0
                  ? `Accounts & QR (${pendingGuestsCount} Pending)`
                  : 'Accounts & QR',
            },
            { id: 'buildings', label: 'Buildings' },
            { id: 'rooms', label: 'Classrooms' },
            { id: 'faculty', label: 'Faculty' },
            { id: 'schedules', label: 'Schedules' },
            { id: 'consultations', label: 'Consultation Hours' },
            { id: 'presence', label: 'Campus Presence' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-white text-blue-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                Buildings &amp; Facilities
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {buildings.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <DoorOpen className="w-3.5 h-3.5 text-orange-600" />
                Classrooms
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {interactiveClassrooms.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                Total Accounts
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                {accounts.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                Campus entry last recorded
              </div>
              <div className="text-2xl font-bold text-blue-700 mt-1 tabular-nums">
                {presentCount}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTab('accounts')}
              className="text-left bg-white border border-orange-200 rounded-xl p-4 hover:border-orange-400 transition-colors"
            >
              <div className="text-xs text-orange-700 font-semibold">
                Pending Guest Approvals
              </div>
              <div className="text-2xl font-bold text-orange-600 mt-1 tabular-nums">
                {pendingGuestsCount}
              </div>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Classroom Status Summary ({schedules.length} Classes Today)
              </h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                  <div className="text-xl font-bold text-blue-700 tabular-nums">
                    {roomStatusSummary.occupied}
                  </div>
                  <div className="text-xs font-medium text-blue-700">Scheduled</div>
                </div>
                <div className="p-3 rounded-lg bg-orange-50 border border-orange-200">
                  <div className="text-xl font-bold text-orange-700 tabular-nums">
                    {roomStatusSummary.pending}
                  </div>
                  <div className="text-xs font-medium text-orange-700">Pending</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xl font-bold text-slate-700 tabular-nums">
                    {roomStatusSummary.unoccupied}
                  </div>
                  <div className="text-xs font-medium text-slate-600">No class scheduled</div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Recent Guardhouse Entry / Exit Records
              </h3>
              <div className="divide-y divide-slate-100 text-xs">
                {presenceRecords.slice(0, 5).map((rec) => (
                  <div
                    key={rec.id}
                    className="py-2 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {rec.personName}{' '}
                        <span className="font-normal text-slate-500 capitalize">
                          ({rec.accountRole})
                        </span>
                      </div>
                      <div className="text-[11px] tabular-nums text-slate-500">
                        {rec.entryTime ? `In: ${format24To12(rec.entryTime)}` : 'No entry'}
                        {rec.exitTime ? ` · Out: ${format24To12(rec.exitTime)}` : ''}
                      </div>
                    </div>
                    <PresenceStatusText status={rec.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ACCOUNTS, GUEST APPROVALS & QR ISSUANCE */}
      {tab === 'accounts' && (
        <div className="space-y-5">
          {/* Guest Approval Queue */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-orange-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Guest Registrations &amp; QR Issuance ({guestAccounts.length})
                </h3>
              </div>
              <span className="text-xs font-semibold text-orange-700">
                {pendingGuestsCount} Pending Review
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {guestAccounts.map((guest) => (
                <div
                  key={guest.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {guest.fullName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold capitalize ${
                          guest.status === 'active'
                            ? 'bg-blue-100 text-blue-800'
                            : guest.status === 'pending'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {guest.status === 'pending'
                          ? 'Pending Approval'
                          : guest.status === 'active'
                            ? 'Approved'
                            : guest.status}
                      </span>
                    </div>
                    <div className="text-slate-600">
                      {guest.email} · {guest.contactNumber || 'No contact'}
                    </div>
                    <div className="text-slate-700">
                      <strong>Purpose:</strong> {guest.purposeOfVisit || 'Not specified'}
                    </div>
                    {guest.qrCodeValue && (
                      <div className="text-[11px] text-blue-700 font-semibold">
                        Assigned QR: {guest.qrCodeValue} ({guest.qrActive ? 'Active' : 'Disabled'})
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {guest.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => {
                          approveGuestAccount(guest.id);
                          notify(`Approved guest ${guest.fullName} and issued a unique QR code.`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve &amp; Issue QR
                      </button>
                    )}
                    {guest.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          rejectGuestAccount(guest.id);
                          notify(`Rejected guest request for ${guest.fullName}. QR issuance blocked.`);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-300 bg-orange-50 text-orange-800 font-semibold hover:bg-orange-100 transition-colors"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                    {guest.status === 'active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            toggleQrStatus(guest.id);
                            notify(`Toggled QR pass status for ${guest.fullName}.`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
                        >
                          <QrCode className="w-3.5 h-3.5 text-orange-600" />
                          {guest.qrActive ? 'Disable QR' : 'Enable QR'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            reissueQrCode(guest.id);
                            notify(`Reissued new unique QR code for ${guest.fullName}.`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Reissue QR
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* User Accounts & Creation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 text-xs font-bold text-slate-900">
                Registered Student, Faculty &amp; Admin Accounts ({nonGuestAccounts.length})
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {nonGuestAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {acc.fullName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-semibold capitalize">
                          {acc.role}
                        </span>
                        {acc.status !== 'active' && (
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[11px] font-semibold">
                            {acc.status}
                          </span>
                        )}
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        {acc.email} · @{acc.username}
                      </div>
                      {acc.qrCodeValue && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          QR: {acc.qrCodeValue} ({acc.qrActive ? 'Active' : 'Disabled'})
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {acc.role === 'faculty' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              toggleQrStatus(acc.id);
                              notify(`Updated QR status for ${acc.fullName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
                          >
                            {acc.qrActive ? 'Disable QR' : 'Enable QR'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              reissueQrCode(acc.id);
                              notify(`Reissued QR pass for ${acc.fullName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100"
                          >
                            Reissue QR
                          </button>
                        </>
                      )}
                      {acc.id !== currentUser.id && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus =
                              acc.status === 'active' ? 'disabled' : 'active';
                            updateAccountStatus(acc.id, nextStatus);
                            notify(`Set ${acc.fullName} status to ${nextStatus}.`);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-800 font-semibold hover:bg-orange-100"
                        >
                          {acc.status === 'active' ? 'Disable Account' : 'Reactivate'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleCreateAccount}
              className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Create Authorized Account
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Assigned Role
                </label>
                <select
                  value={newAccRole}
                  onChange={(e) => setNewAccRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="student">Student</option>
                  <option value="faculty">Faculty (Admin-Authorized)</option>
                  <option value="admin">Admin / Guardhouse</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={newAccEmail}
                  onChange={(e) => setNewAccEmail(e.target.value)}
                  placeholder="user@gabay.invalid"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Username (Optional)
                </label>
                <input
                  type="text"
                  value={newAccUsername}
                  onChange={(e) => setNewAccUsername(e.target.value)}
                  placeholder="Auto from email if blank"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              {newAccRole === 'faculty' && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Link Faculty Profile
                  </label>
                  <select
                    value={newAccFacultyId}
                    onChange={(e) => setNewAccFacultyId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {faculty.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {newAccRole === 'student' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Student ID
                    </label>
                    <input
                      type="text"
                      value={newAccStudentId}
                      onChange={(e) => setNewAccStudentId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Block
                    </label>
                    <input
                      type="text"
                      value={newAccBlock}
                      onChange={(e) => setNewAccBlock(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Initial Password
                </label>
                <input
                  type="text"
                  required
                  value={newAccPassword}
                  onChange={(e) => setNewAccPassword(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB: BUILDINGS */}
      {tab === 'buildings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-800">
              Select a Building or Facility to Edit
            </div>
            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100">
              {buildings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleLoadBuildingIntoForm(b)}
                  className={`w-full text-left px-4 py-3 text-xs flex items-center justify-between hover:bg-slate-50 ${
                    editingBuildingId === b.id ? 'bg-blue-50/70' : ''
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-900">{b.fullName}</div>
                    <div className="text-slate-500">{b.category}</div>
                  </div>
                  <span className="text-slate-400">
                    {b.floors > 0 ? `${b.floors}F` : 'Facility'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveBuilding}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Edit: {selectedBuildingForEdit?.fullName}
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Category / Purpose
              </label>
              <input
                type="text"
                value={bldgCategory || selectedBuildingForEdit?.category || ''}
                onChange={(e) => setBldgCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Description
              </label>
              <textarea
                rows={4}
                value={bldgDesc || selectedBuildingForEdit?.description || ''}
                onChange={(e) => setBldgDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Available Floors
              </label>
              <select
                value={bldgFloors}
                onChange={(e) => setBldgFloors(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value={0}>0 (Open / Outdoor Facility)</option>
                <option value={1}>1 Floor</option>
                <option value={2}>2 Floors</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <Save className="w-3.5 h-3.5" />
              Save Building Changes
            </button>
          </form>
        </div>
      )}

      {/* TAB: CLASSROOMS */}
      {tab === 'rooms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-800">
              CSD Interactive Classrooms ({interactiveClassrooms.length}) · Faculty &amp; Dept Chair Offices Excluded
            </div>
            <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 text-xs">
              {interactiveClassrooms.map((r) => {
                const av = evaluateRoomAvailability(
                  r.id,
                  schedules,
                  manilaTime
                );
                return (
                  <div
                    key={r.id}
                    className="px-4 py-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        {r.label}{' '}
                        <span className="font-normal text-slate-400">({r.id})</span>
                      </div>
                      <div className="text-slate-500">
                        {r.floorLabel} · Classroom
                        {r.capacity ? ` · ${r.capacity} seats` : ''}
                      </div>
                    </div>
                    <RoomStatusText
                      status={av.status}
                      overdue={av.isConfirmationOverdue}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleAddRoom}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Add Classroom to CSD
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Classroom Label
              </label>
              <input
                type="text"
                required
                value={newRoomLabel}
                onChange={(e) => setNewRoomLabel(e.target.value)}
                placeholder="e.g. ECB 206 or CL 6"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Assigned Floor
              </label>
              <select
                value={newRoomFloor}
                onChange={(e) => setNewRoomFloor(e.target.value as FloorPlanId)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="first-floor">First Floor</option>
                <option value="second-floor">Second Floor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Capacity
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={newRoomCapacity}
                onChange={(e) => setNewRoomCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Register Classroom
            </button>
          </form>
        </div>
      )}

      {/* TAB: FACULTY */}
      {tab === 'faculty' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            <div className="px-4 py-3 text-xs font-bold text-slate-800">
              Faculty Profiles &amp; Assigned QR Codes ({faculty.length})
            </div>
            {faculty.map((f) => (
              <div
                key={f.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    {f.name}{' '}
                    <span className="font-normal text-slate-400">
                      ({f.employeeCode})
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {f.designation} · {f.department}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {f.email} · QR Status:{' '}
                    <strong className={f.qrActive ? 'text-blue-700' : 'text-orange-700'}>
                      {f.qrActive ? 'Active' : 'Disabled'}
                    </strong>
                  </div>
                </div>
                <QrCodePreview value={f.qrCodeValue} size={64} label={f.name} />
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddFaculty}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Add Faculty Profile
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={facName}
                onChange={(e) => setFacName(e.target.value)}
                placeholder="e.g. Dr. Liza Bautista"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Department
              </label>
              <input
                type="text"
                value={facDept}
                onChange={(e) => setFacDept(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Position / Designation
              </label>
              <input
                type="text"
                value={facDesignation}
                onChange={(e) => setFacDesignation(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Email (Optional)
              </label>
              <input
                type="email"
                value={facEmail}
                onChange={(e) => setFacEmail(e.target.value)}
                placeholder="name@gabay.invalid"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Faculty &amp; Generate QR
            </button>
          </form>
        </div>
      )}

      {/* TAB: SCHEDULES */}
      {tab === 'schedules' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-800">
              Manage Daily Classroom Schedules ({schedules.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
                    <th className="py-2 px-3">Subject &amp; Block</th>
                    <th className="py-2 px-3">Classroom</th>
                    <th className="py-2 px-3">Professor</th>
                    <th className="py-2 px-3">Time</th>
                    <th className="py-2 px-3">Response</th>
                    <th className="py-2 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedules.map((s) => {
                    const rm = rooms.find((r) => r.id === s.roomId);
                    const prof = faculty.find((f) => f.id === s.facultyId);
                    return (
                      <tr key={s.id}>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {s.subjectCode} · {s.block}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {s.subjectTitle}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-medium">
                          {rm?.label ?? s.roomId}
                        </td>
                        <td className="py-2.5 px-3">{prof?.name ?? s.facultyId}</td>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap">
                          {format24To12(s.startTime)}–{format24To12(s.endTime)}
                        </td>
                        <td className="py-2.5 px-3">
                          <ConfirmationStatusText confirmation={s.confirmation} />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              notify(cancelSchedule(s.id).message);
                            }}
                            aria-label="Cancel schedule instance"
                            className="p-1.5 rounded text-orange-700 hover:bg-orange-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleAddSchedule}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Create Dated Class Schedule
            </h3>
            <label className="block text-xs">Schedule date (Asia/Manila)
              <input type="date" required value={scheduleDate || manilaTime.dateISO} onChange={(event) => setScheduleDate(event.target.value)} className="block w-full border rounded p-2" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Subject Code
                </label>
                <input
                  type="text"
                  required
                  value={schedSubjectCode}
                  onChange={(e) => setSchedSubjectCode(e.target.value)}
                  placeholder="CS 309"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Block
                </label>
                <input
                  type="text"
                  required
                  value={schedBlock}
                  onChange={(e) => setSchedBlock(e.target.value)}
                  placeholder="BSCS-3A"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Subject Title
              </label>
              <input
                type="text"
                required
                value={schedSubjectTitle}
                onChange={(e) => setSchedSubjectTitle(e.target.value)}
                placeholder="Computer Graphics & Visualization"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Assigned Classroom
              </label>
              <select
                value={schedRoomId}
                onChange={(e) => setSchedRoomId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {interactiveClassrooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label} ({r.floorLabel})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Assigned Professor
              </label>
              <select
                value={schedFacultyId}
                onChange={(e) => setSchedFacultyId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Start Time
                </label>
                <input
                  type="time"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  End Time
                </label>
                <input
                  type="time"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Initial Confirmation State
              </label>
              <select
                value={schedConf}
                onChange={(e) =>
                  setSchedConf(e.target.value as ProfessorConfirmation)
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="pending">Pending (Awaiting Professor)</option>
                <option value="accepted">Accepted</option>
                <option value="declined">Declined</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Class Schedule
            </button>
          </form>
        </div>
      )}

      {/* TAB: CONSULTATION HOURS */}
      {tab === 'consultations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            <div className="px-4 py-3 text-xs font-bold text-slate-800 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-orange-600" />
              Registered Consultation Slots ({consultations.length})
            </div>
            {consultations.map((c) => {
              const prof = faculty.find((f) => f.id === c.facultyId);
              return (
                <div
                  key={c.id}
                  className="p-4 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {prof?.name} · {c.day} ({format24To12(c.startTime)} –{' '}
                      {format24To12(c.endTime)})
                    </div>
                    <div className="text-slate-600">{c.location}</div>
                    {c.notes && (
                      <div className="text-[11px] text-slate-400">{c.notes}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      deleteConsultation(c.id);
                      notify('Removed consultation slot.');
                    }}
                    aria-label="Delete consultation slot"
                    className="p-1.5 rounded text-orange-700 hover:bg-orange-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddConsultation}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Add Consultation Slot
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Faculty Member
              </label>
              <select
                value={consFacultyId}
                onChange={(e) => setConsFacultyId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Consultation Day
              </label>
              <select
                value={consDay}
                onChange={(e) => setConsDay(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Start
                </label>
                <input
                  type="time"
                  value={consStart}
                  onChange={(e) => setConsStart(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  End
                </label>
                <input
                  type="time"
                  value={consEnd}
                  onChange={(e) => setConsEnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Location
              </label>
              <input
                type="text"
                value={consLocation}
                onChange={(e) => setConsLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={consNotes}
                onChange={(e) => setConsNotes(e.target.value)}
                placeholder="e.g. Capstone advising"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Consultation Slot
            </button>
          </form>
        </div>
      )}

      {/* TAB: PRESENCE */}
      {tab === 'presence' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Guardhouse Campus Presence Log ({presenceRecords.length})
            </h3>
            <span className="text-xs text-slate-500">
              Campus entry last recorded:{' '}
              <strong className="tabular-nums text-blue-700">
                {presentCount}
              </strong>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500">
                  <th className="py-2.5 px-4">Person</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Entry Time</th>
                  <th className="py-2.5 px-4">Exit Time</th>
                  <th className="py-2.5 px-4">Gate</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {presenceRecords.map((rec) => (
                  <tr key={rec.id}>
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {rec.personName}
                    </td>
                    <td className="py-2.5 px-4 capitalize text-slate-600">
                      {rec.accountRole}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums">{rec.date}</td>
                    <td className="py-2.5 px-4 tabular-nums">
                      {rec.entryTime ? format24To12(rec.entryTime) : '—'}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums">
                      {rec.exitTime ? format24To12(rec.exitTime) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500">{rec.gate}</td>
                    <td className="py-2.5 px-4">
                      <PresenceStatusText status={rec.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
