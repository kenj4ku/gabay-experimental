import { MobileDisclosure } from './MobileDisclosure';
import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  Clock,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { RoomStatus } from '../types/gabay';
import {
  evaluateSingleSchedule,
  format24To12,
  timeToMinutes,
} from '../utils/availability';
import { ConfirmationStatusText, RoomStatusText } from './StatusIndicators';

export const RoomSchedulesModule: React.FC = () => {
  const {
    buildings,
    rooms,
    faculty,
    schedules,
    manilaTime,
    lastUpdatedLabel,
    currentUser,
    confirmSchedule,
    getPersonPresence,
    openCsdRoomDirectory,
    setActiveModule,
  } = useGabay();

  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [floorFilter, setFloorFilter] = useState<string>('all');
  const [roomFilter, setRoomFilter] = useState<string>('all');
  const [facultyFilter, setFacultyFilter] = useState<string>('all');
  const [blockFilter, setBlockFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | RoomStatus>('all');

  const interactiveClassrooms = useMemo(
    () => rooms.filter((r) => r.isClassroom && r.interactive),
    [rooms]
  );

  const uniqueBlocks = useMemo(
    () => Array.from(new Set(schedules.map((s) => s.block))).sort(),
    [schedules]
  );

  const enrichedSchedules = useMemo(() => {
    return schedules
      .filter((sched) => {
        const rm = rooms.find((r) => r.id === sched.roomId);
        return rm ? rm.isClassroom && rm.interactive : false;
      })
      .map((sched) => {
        const room = rooms.find((r) => r.id === sched.roomId);
        const prof = faculty.find((f) => f.id === sched.facultyId);
        const building = buildings.find((b) => b.id === room?.buildingId);
        const evaluated = evaluateSingleSchedule(
          sched,
          manilaTime.minutesFromMidnight
        );
        return { sched, room, prof, building, evaluated };
      })
      .sort(
        (a, b) =>
          timeToMinutes(a.sched.startTime) - timeToMinutes(b.sched.startTime)
      );
  }, [schedules, rooms, faculty, buildings, manilaTime.minutesFromMidnight]);

  const filteredSchedules = useMemo(() => {
    return enrichedSchedules.filter(({ sched, room, evaluated }) => {
      if (buildingFilter !== 'all' && room?.buildingId !== buildingFilter)
        return false;
      if (floorFilter !== 'all' && room?.floor !== floorFilter) return false;
      if (roomFilter !== 'all' && sched.roomId !== roomFilter) return false;
      if (facultyFilter !== 'all' && sched.facultyId !== facultyFilter)
        return false;
      if (blockFilter !== 'all' && sched.block !== blockFilter) return false;
      if (statusFilter !== 'all' && evaluated.status !== statusFilter)
        return false;
      return true;
    });
  }, [
    enrichedSchedules,
    buildingFilter,
    floorFilter,
    roomFilter,
    facultyFilter,
    blockFilter,
    statusFilter,
  ]);

  const activeFacultyId =
    currentUser?.role === 'faculty' ? currentUser.facultyId : undefined;
  const activeFacultyMember = faculty.find((f) => f.id === activeFacultyId);
  const activeFacultyPresence = activeFacultyId
    ? getPersonPresence(activeFacultyId)
    : undefined;

  const facultyOwnSchedules = useMemo(() => {
    if (!activeFacultyId) return [];
    return enrichedSchedules.filter(
      (item) => item.sched.facultyId === activeFacultyId
    );
  }, [enrichedSchedules, activeFacultyId]);

  const resetFilters = () => {
    setBuildingFilter('all');
    setFloorFilter('all');
    setRoomFilter('all');
    setFacultyFilter('all');
    setBlockFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Daily Date & Asia/Manila Time Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
              <CalendarDays className="w-3.5 h-3.5" />
              Daily Schedule Only
            </span>
            <span aria-hidden="true">·</span>
            <span>{manilaTime.dateReadable}</span>
            <span aria-hidden="true">·</span>

          </div>
          <h2 className="text-lg font-bold text-slate-900">
            Daily Classroom Schedules & Confirmations
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <div>
              <div className="font-bold text-slate-900 tabular-nums">
                {manilaTime.time12} (Asia/Manila)
              </div>
              <div className="text-[11px] text-slate-500 flex items-center gap-1 tabular-nums">
                <RefreshCw className="w-3 h-3" />
                Last updated: {lastUpdatedLabel}

              </div>
            </div>
          </div>

          {currentUser?.role === 'admin' && (
            <button
              type="button"
              onClick={() => setActiveModule('admin')}
              className="px-3 py-2 rounded-lg border border-orange-200 bg-orange-50 text-orange-800 font-semibold hover:bg-orange-100 transition-colors whitespace-nowrap"
            >
              Rehearsal settings
            </button>
          )}
        </div>
      </div>

      {/* Faculty Individual Class Confirmation Panel (Visible ONLY to authenticated Faculty) */}
      {currentUser?.role === 'faculty' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-blue-50/40">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              My Class Confirmations ({activeFacultyMember?.name})
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Accept or decline each scheduled class individually. Accepting a class updates room status only and does not record campus presence.
            </p>
          </div>

          <div className="p-5 space-y-3">
            {facultyOwnSchedules.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No classes assigned to {activeFacultyMember?.name} today.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {facultyOwnSchedules.map(({ sched, room, evaluated }) => {
                  const isPresent =
                    activeFacultyPresence?.status === 'Present on Campus';
                  const acceptedWithoutPresence =
                    sched.confirmation === 'accepted' && !isPresent;

                  return (
                    <div
                      key={sched.id}
                      className="border border-slate-200 rounded-lg p-3.5 flex flex-col justify-between gap-3 bg-slate-50/40"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {sched.subjectCode} — {sched.subjectTitle}
                          </span>
                          <ConfirmationStatusText
                            confirmation={sched.confirmation}
                          />
                        </div>
                        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                          <span>
                            Block <strong>{sched.block}</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Room <strong>{room?.label ?? sched.roomId}</strong>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {format24To12(sched.startTime)} –{' '}
                            {format24To12(sched.endTime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <span className="text-[11px] text-slate-500">
                            Room Status:
                          </span>
                          <RoomStatusText
                            status={evaluated.status}
                            overdue={evaluated.isConfirmationOverdue}
                          />
                        </div>
                        {acceptedWithoutPresence && (
                          <div className="mt-1.5 px-2.5 py-1.5 rounded bg-orange-50 border border-orange-200 text-[11px] font-medium text-orange-800 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                            <span>
                              Class accepted. Campus presence not yet recorded.
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                        <button
                          type="button"
                          onClick={() => confirmSchedule(sched.id, 'accepted')}
                          disabled={sched.confirmation === 'accepted' || sched.confirmation === 'cancelled'}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-45 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => confirmSchedule(sched.id, 'declined')}
                          disabled={sched.confirmation === 'declined' || sched.confirmation === 'cancelled'}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-300 bg-white text-orange-700 text-xs font-semibold hover:bg-orange-50 disabled:opacity-45 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <MobileDisclosure title={"Filter schedules (" + filteredSchedules.length + " shown)"}>
      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-700">
            Filter Daily Classroom Schedule
          </h3>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <select
            value={buildingFilter}
            onChange={(e) => setBuildingFilter(e.target.value)}
            aria-label="Filter by building"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Buildings</option>
            {buildings
              .filter((b) => b.kind === 'building')
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {b.mapLabel ?? b.fullName}
                </option>
              ))}
          </select>

          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value)}
            aria-label="Filter by floor"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Floors</option>
            <option value="first-floor">First Floor</option>
            <option value="second-floor">Second Floor</option>
          </select>

          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            aria-label="Filter by classroom"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Classrooms</option>
            {interactiveClassrooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.floor === 'first-floor' ? '1F' : '2F'})
              </option>
            ))}
          </select>

          <select
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            aria-label="Filter by professor"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Professors</option>
            {faculty.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value)}
            aria-label="Filter by block"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Blocks</option>
            {uniqueBlocks.map((blk) => (
              <option key={blk} value={blk}>
                {blk}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | RoomStatus)
            }
            aria-label="Filter by room status"
            className="px-2.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Pending">Pending</option>
            <option value="No active schedule">No active schedule</option>
          </select>
        </div>
      </div>

      </MobileDisclosure>
      {/* Daily Schedule Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Today&apos;s Classroom Schedules ({filteredSchedules.length})
          </span>
          <span className="text-[11px] text-slate-400">
            Asia/Manila
          </span>
        </div>

        {filteredSchedules.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              No scheduled classes match your selected filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Reset all filters
            </button>
          </div>
        ) : (
          <>
          <div className="lg:hidden divide-y divide-slate-100">
            {filteredSchedules.map(({sched, room, prof, evaluated}) => (
              <article key={sched.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <strong>{sched.subjectCode} - {room?.label ?? sched.roomId}</strong>
                  <span>{format24To12(sched.startTime)} - {format24To12(sched.endTime)}</span>
                </div>
                <RoomStatusText status={evaluated.status} overdue={evaluated.isConfirmationOverdue} />
                <details>
                  <summary className="cursor-pointer font-semibold text-blue-700 py-2">View schedule details</summary>
                  <div className="space-y-2 py-2">
                    <p>{sched.subjectTitle} - Block {sched.block}</p>
                    <p>{prof?.name ?? sched.facultyId}</p>
                    <ConfirmationStatusText confirmation={sched.confirmation} />
                    <button type="button" onClick={() => openCsdRoomDirectory(sched.roomId, room?.floor)} className="text-blue-700 font-semibold">View classroom</button>
                  </div>
                </details>
              </article>
            ))}
          </div>
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500">
                  <th className="py-2.5 px-4">Classroom</th>
                  <th className="py-2.5 px-4">Subject</th>
                  <th className="py-2.5 px-4">Block</th>
                  <th className="py-2.5 px-4">Professor</th>
                  <th className="py-2.5 px-4">Start</th>
                  <th className="py-2.5 px-4">End</th>
                  <th className="py-2.5 px-4">Confirmation</th>
                  <th className="py-2.5 px-4">Room Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredSchedules.map(({ sched, room, prof, evaluated }) => {
                  const pres = getPersonPresence(sched.facultyId);
                  const acceptedNotPresent =
                    sched.confirmation === 'accepted' &&
                    pres?.status !== 'Present on Campus';
                  return (
                    <tr
                      key={sched.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            openCsdRoomDirectory(sched.roomId, room?.floor)
                          }
                          className="text-blue-600 hover:underline text-left"
                        >
                          {room?.label ?? sched.roomId}
                        </button>
                        <div className="text-[11px] font-normal text-slate-400">
                          {room?.floorLabel}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {sched.subjectCode}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {sched.subjectTitle}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {sched.block}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">
                          {prof?.name ?? sched.facultyId}
                        </div>
                        {acceptedNotPresent && (
                          <div className="text-[11px] text-orange-700 mt-0.5">
                            Class accepted. Campus presence not yet recorded.
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700 whitespace-nowrap">
                        {format24To12(sched.startTime)}
                      </td>
                      <td className="py-3 px-4 tabular-nums text-slate-700 whitespace-nowrap">
                        {format24To12(sched.endTime)}
                      </td>
                      <td className="py-3 px-4">
                        <ConfirmationStatusText
                          confirmation={sched.confirmation}
                        />
                      </td>
                      <td className="py-3 px-4">
                        <RoomStatusText
                          status={evaluated.status}
                          overdue={evaluated.isConfirmationOverdue}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
};
