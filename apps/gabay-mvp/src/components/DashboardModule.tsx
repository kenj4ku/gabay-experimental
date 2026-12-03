import React, { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Clock,
  Compass,
  DoorOpen,
  Navigation,
  QrCode,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import {
  evaluateRoomAvailability,
  evaluateSingleSchedule,
  format24To12,
  timeToMinutes,
} from '../utils/availability';
import { PresenceStatusText, RoomStatusText } from './StatusIndicators';

export const DashboardModule: React.FC = () => {
  const {
    currentUser,
    accounts,
    buildings,
    rooms,
    faculty,
    schedules,
    consultations,
    manilaTime,
    getPersonPresence,
    setActiveModule,
    openCsdRoomDirectory,
  } = useGabay();

  const interactiveClassrooms = useMemo(
    () => rooms.filter((r) => r.isClassroom && r.interactive),
    [rooms]
  );

  const roomCounts = useMemo(() => {
    let occupied = 0;
    let pending = 0;
    let unoccupied = 0;
    for (const r of interactiveClassrooms) {
      const av = evaluateRoomAvailability(
        r.id,
        schedules,
        manilaTime
      );
      if (av.status === 'Scheduled') occupied++;
      else if (av.status === 'Tentative') pending++;
      else if (av.status === 'No class scheduled') unoccupied++;
    }
    return { occupied, pending, unoccupied };
  }, [interactiveClassrooms, schedules, manilaTime.minutesFromMidnight, manilaTime.dateISO]);

  const presentFacultyCount = useMemo(
    () =>
      faculty.filter(
        (f) => getPersonPresence(f.id)?.status === 'Present on Campus'
      ).length,
    [faculty, getPersonPresence]
  );

  const pendingGuestsCount = useMemo(
    () =>
      accounts.filter((a) => a.role === 'guest' && a.status === 'pending').length,
    [accounts]
  );

  const upcomingClasses = useMemo(() => {
    return schedules
      .filter((s) => s.localDate === manilaTime.dateISO && s.confirmation !== 'cancelled' && timeToMinutes(s.endTime) > manilaTime.minutesFromMidnight)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime))
      .slice(0, 6);
  }, [schedules, manilaTime.minutesFromMidnight, manilaTime.dateISO]);

  const featuredConsultations = useMemo(
    () => consultations.slice(0, 4),
    [consultations]
  );

  const role = currentUser?.role ?? 'student';

  // Approved Guest Dashboard View (no classroom/faculty management exposure)
  if (role === 'guest') {
    const guestPresence = currentUser
      ? getPersonPresence(currentUser.id)
      : undefined;
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-bold text-orange-700">Approved Guest Visitor</span>
              <span aria-hidden="true">·</span>
              <span>Bicol University Polangui Campus</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{manilaTime.time12} Asia/Manila</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome to GABAY, {currentUser?.fullName}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Explore the interactive 3D campus map, browse campus buildings and facilities, follow paved walking directions, and view your issued Guest QR pass.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModule('campus-map')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              <Compass className="w-4 h-4" />
              Open Campus Map
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('my-qr-profile')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors"
            >
              <QrCode className="w-4 h-4" />
              View My Guest QR Pass
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => setActiveModule('directory')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors space-y-1"
          >
            <Building2 className="w-5 h-5 text-blue-600" />
            <div className="text-sm font-bold text-slate-900 pt-1">
              Campus Directory ({buildings.length})
            </div>
            <p className="text-xs text-slate-600">
              Search offices, academic buildings, and campus service facilities.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveModule('walking-directions')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-orange-300 transition-colors space-y-1"
          >
            <Navigation className="w-5 h-5 text-orange-600" />
            <div className="text-sm font-bold text-slate-900 pt-1">
              Walking Directions
            </div>
            <p className="text-xs text-slate-600">
              Follow verified paved campus pathways from the Guardhouse to your destination.
            </p>
          </button>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="text-xs font-semibold text-slate-500">
              Your Visit &amp; Presence Status
            </div>
            <PresenceStatusText
              status={guestPresence?.status}
              unrecordedFallback
            />
            <p className="text-xs text-slate-600">
              Purpose: {currentUser?.purposeOfVisit || 'Campus Visit'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner with Role-Appropriate Shortcuts */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-blue-700">
              Bicol University Polangui Campus
            </span>
            <span aria-hidden="true">·</span>
            <span className="capitalize font-semibold text-orange-700">
              {role} Portal
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{manilaTime.time12} Asia/Manila</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Welcome to GABAY, {currentUser?.fullName}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Explore the interactive 3D campus map, check CSD classroom availability confirmed by faculty, view consultation hours, and navigate paved campus pathways.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('campus-map')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4" />
            Open Campus Map
          </button>
          <button
            type="button"
            onClick={() => setActiveModule('walking-directions')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Navigation className="w-4 h-4 text-orange-600" />
            Walking Directions
          </button>
          {role === 'faculty' && (
            <button
              type="button"
              onClick={() => setActiveModule('my-qr-profile')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              My Profile &amp; QR Pass
            </button>
          )}
          {role === 'admin' && (
            <button
              type="button"
              onClick={() => setActiveModule('guardhouse-scanner')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              Guardhouse QR Scanner
            </button>
          )}
        </div>
      </div>

      {/* Admin Notice for Pending Guest Approvals */}
      {role === 'admin' && pendingGuestsCount > 0 && (
        <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-orange-950">
            <ShieldCheck className="w-4 h-4 text-orange-600 shrink-0" />
            <span>
              <strong>{pendingGuestsCount}</strong> guest registration request
              {pendingGuestsCount === 1 ? ' is' : 's are'} awaiting administrator approval and QR issuance.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('admin')}
            className="px-3.5 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors self-start"
          >
            Review in Admin Management
          </button>
        </div>
      )}

      {/* Live KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <button
          type="button"
          onClick={() => setActiveModule('directory')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors"
        >
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            Buildings &amp; Facilities
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {buildings.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Registered on map</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('room-directory')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors"
        >
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <DoorOpen className="w-3.5 h-3.5 text-orange-600" />
            CSD Classrooms
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {interactiveClassrooms.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">1F &amp; 2F classrooms</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('faculty-directory')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors"
        >
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
            Faculty with a last gate entry
          </div>
          <div className="text-2xl font-bold text-blue-700 mt-1.5 tabular-nums">
            {presentFacultyCount}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            of {faculty.length} faculty members
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('room-schedules')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors"
        >
          <div className="text-xs text-slate-500">Classrooms scheduled now</div>
          <div className="text-2xl font-bold text-blue-700 mt-1.5 tabular-nums">
            {roomCounts.occupied}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Confirmed &amp; active</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('room-schedules')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-orange-300 transition-colors"
        >
          <div className="text-xs text-slate-500">Tentative timetable entries</div>
          <div className="text-2xl font-bold text-orange-600 mt-1.5 tabular-nums">
            {roomCounts.pending}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Awaiting start/reply</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('room-schedules')}
          className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-300 transition-colors"
        >
          <div className="text-xs text-slate-500">Covered rooms without a current class</div>
          <div className="text-2xl font-bold text-slate-700 mt-1.5 tabular-nums">
            {roomCounts.unoccupied}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Available / ended</div>
        </button>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Today&apos;s Active &amp; Upcoming Classes
              </h2>
              <p className="text-xs text-slate-500">
                {manilaTime.dateReadable} · Daily classroom schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('room-schedules')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
            >
              View Schedules
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingClasses.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <p>
                No remaining scheduled classes after {manilaTime.time12} today.
              </p>
              {role === 'admin' && (
                <button
                  type="button"
                  onClick={() => setActiveModule('admin')}
                  className="text-blue-600 font-semibold hover:underline"
                >
                  Open Admin Time Simulator to preview morning or afternoon classes
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingClasses.map((sched) => {
                const rm = rooms.find((r) => r.id === sched.roomId);
                const prof = faculty.find((f) => f.id === sched.facultyId);
                const ev = evaluateSingleSchedule(
                  sched,
                  manilaTime, schedules
                );
                return (
                  <div
                    key={sched.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-slate-900">
                        {sched.subjectCode} — {sched.subjectTitle}
                      </div>
                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{sched.block}</span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => openCsdRoomDirectory(sched.roomId, rm?.floor)}
                          className="text-blue-600 font-medium hover:underline"
                        >
                          {rm?.label ?? sched.roomId}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span>{prof?.name}</span>
                      </div>
                    </div>

                    <div className="sm:text-right space-y-1 shrink-0">
                      <div className="text-xs tabular-nums text-slate-700 font-medium">
                        {format24To12(sched.startTime)} – {format24To12(sched.endTime)}
                      </div>
                      <div>
                        <RoomStatusText
                          status={ev.status}
                          overdue={ev.isConfirmationOverdue}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Stack: Consultation Hours & Faculty Presence Summary */}
        <div className="xl:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-orange-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Faculty Consultation Hours
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('consultation-hours')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                Browse Departments
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {featuredConsultations.map((slot) => {
                const prof = faculty.find((f) => f.id === slot.facultyId);
                return (
                  <div key={slot.id} className="px-5 py-3 text-xs space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{prof?.name}</span>
                      <span className="tabular-nums text-blue-700 font-medium inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {slot.day} · {format24To12(slot.startTime)}–
                        {format24To12(slot.endTime)}
                      </span>
                    </div>
                    <div className="text-slate-500">{slot.location}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">
                  Faculty Presence Status
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('faculty-directory')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
              >
                Faculty Directory
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {faculty.slice(0, 5).map((member) => {
                const pres = getPersonPresence(member.id);
                return (
                  <div
                    key={member.id}
                    className="px-5 py-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-900">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {member.department}
                      </div>
                    </div>
                    <PresenceStatusText
                      status={pres?.status}
                      unrecordedFallback
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
