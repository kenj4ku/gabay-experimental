import { RecordedLocation } from './RecordedLocation';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  BookOpen,
  CalendarClock,
  Clock,
  Mail,
  MapPin,
  Search,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { format24To12, timeToMinutes } from '../utils/availability';
import { ConfirmationStatusText, PresenceStatusText } from './StatusIndicators';

export const FacultyDirectoryModule: React.FC = () => {
  const {
    faculty,
    schedules,
    consultations,
    rooms,
    getPersonPresence,
    openCsdRoomDirectory,
  } = useGabay();

  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobile(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const [expandedFacultyId, setExpandedFacultyId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>(
    faculty[0]?.id ?? 'fac-juan'
  );

  const departments = useMemo(
    () => Array.from(new Set(faculty.map((f) => f.department))).sort(),
    [faculty]
  );

  const filteredFaculty = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return faculty.filter((f) => {
      if (departmentFilter !== 'all' && f.department !== departmentFilter)
        return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.department.toLowerCase().includes(q) ||
        f.designation.toLowerCase().includes(q) ||
        f.employeeCode.toLowerCase().includes(q)
      );
    });
  }, [faculty, departmentFilter, searchQuery]);

  const selectedFaculty = useMemo(
    () =>
      filteredFaculty.find((f) => f.id === selectedFacultyId) ??
      filteredFaculty[0] ??
      null,
    [faculty, filteredFaculty, selectedFacultyId]
  );

  const getRoom = (roomId: string) => rooms.find((r) => r.id === roomId);


  const renderProfile = (member: (typeof faculty)[number] | null) => {
    const selectedFaculty = member;
    const selectedSchedules = schedules.filter(s => s.facultyId === member?.id).sort((a,b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    const selectedConsultations = consultations.filter(c => c.facultyId === member?.id);
    const selectedPresence = member ? getPersonPresence(member.id) : undefined;
    return <>{selectedFaculty ? (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="hidden lg:flex w-14 h-14 rounded-full bg-blue-600 text-white items-center justify-center font-bold text-lg shrink-0">
                    {selectedFaculty.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span>{selectedFaculty.employeeCode}</span>
                      <span aria-hidden="true">·</span>

                    </div>
                    <h2 className="hidden lg:block text-lg font-bold text-slate-900">
                      {selectedFaculty.name}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {selectedFaculty.designation} ·{' '}
                      {selectedFaculty.department}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <Mail className="w-3.5 h-3.5" />
                      <span>{selectedFaculty.email}</span>
                    </div>
                  </div>
                </div>

                <div className="sm:text-right space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Presence Status
                  </div>
                  <PresenceStatusText
                    status={selectedPresence?.status}
                    unrecordedFallback
                  />
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {selectedPresence?.entryTime
                      ? `Entry: ${format24To12(selectedPresence.entryTime)}`
                      : 'Not yet recorded today'}
                    {selectedPresence?.exitTime &&
                      ` · Exit: ${format24To12(selectedPresence.exitTime)}`}
                  </div>
                </div>
              </div>

              <div className="p-5 space-y-6">
                <RecordedLocation personId={selectedFaculty.id} />
                {/* Teaching Schedule */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-blue-600" />
                      Teaching Schedule & Classroom Assignments
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      Daily schedule
                    </span>
                  </div>

                  {selectedSchedules.length === 0 ? (
                    <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 border border-slate-200">
                      No teaching classes scheduled today.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {selectedSchedules.map((sched) => {
                        const r = getRoom(sched.roomId);
                        return (
                          <div
                            key={sched.id}
                            className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-slate-900">
                                {sched.subjectCode} — {sched.subjectTitle}
                              </div>
                              <div className="text-slate-600 mt-0.5 flex flex-wrap items-center gap-2">
                                <span>
                                  Block <strong>{sched.block}</strong>
                                </span>
                                <span aria-hidden="true">·</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openCsdRoomDirectory(sched.roomId, r?.floor)
                                  }
                                  className="text-blue-600 font-semibold hover:underline"
                                >
                                  {r?.label ?? sched.roomId} ({r?.floorLabel})
                                </button>
                              </div>
                            </div>

                            <div className="sm:text-right space-y-1 shrink-0">
                              <div className="tabular-nums text-slate-700 font-semibold">
                                {format24To12(sched.startTime)} –{' '}
                                {format24To12(sched.endTime)}
                              </div>
                              <div>
                                <ConfirmationStatusText
                                  confirmation={sched.confirmation}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Separate Consultation Hours */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-orange-600" />
                    Consultation Hours (Separate from Teaching Schedule)
                  </h3>

                  {selectedConsultations.length === 0 ? (
                    <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 border border-slate-200">
                      No consultation slots registered yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedConsultations.map((slot) => (
                        <div
                          key={slot.id}
                          className="p-3.5 rounded-lg border border-orange-200 bg-orange-50/40 space-y-1 text-xs"
                        >
                          <div className="font-bold text-slate-900 flex items-center justify-between">
                            <span>{slot.day}</span>
                            <span className="tabular-nums inline-flex items-center gap-1 text-blue-700">
                              <Clock className="w-3 h-3" />
                              {format24To12(slot.startTime)} –{' '}
                              {format24To12(slot.endTime)}
                            </span>
                          </div>
                          <div className="text-slate-700 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                            <span>{slot.location}</span>
                          </div>
                          {slot.notes && (
                            <p className="text-[11px] text-slate-500 pt-0.5">
                              {slot.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}</>;
  };

  return (
    <div className="space-y-4">
      {/* Search & Department Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search faculty" placeholder="Search faculty"
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          aria-label="Filter by department"
          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
        >
          <option value="all">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      {/* Split Layout: Faculty List + Profile Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-5 space-y-2.5">
          {filteredFaculty.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              No faculty members match your search.
            </div>
          ) : (
            filteredFaculty.map((member) => {
              const pres = getPersonPresence(member.id);
              const classCount = schedules.filter(
                (s) => s.facultyId === member.id
              ).length;
              const isSelected = selectedFaculty?.id === member.id;

              return (
                <div key={member.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  aria-expanded={isMobile ? expandedFacultyId === member.id : undefined}
                  aria-pressed={isMobile ? undefined : selectedFaculty?.id === member.id}
                  aria-controls={isMobile ? `faculty-details-${member.id}` : "faculty-desktop-details"}
                  type="button"
                  onClick={event => {
                    const trigger = event.currentTarget;
                    const top = trigger.getBoundingClientRect().top;
                    setSelectedFacultyId(member.id);
                    setExpandedFacultyId(id => id === member.id ? null : member.id);
                    if (isMobile) {
                      requestAnimationFrame(() => window.scrollBy(0, trigger.getBoundingClientRect().top - top));
                    }
                  }}
                  className={`faculty-card-trigger w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-blue-50/60 border-blue-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-full border flex items-center justify-center font-bold text-sm shrink-0 ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}
                  >
                    {member.initials}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {member.name}
                      </h3>
                      <span className="hidden lg:inline text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {member.employeeCode}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate">
                      <span className="hidden lg:inline">{member.designation} - </span>{member.department}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <PresenceStatusText
                        status={pres?.status}
                        unrecordedFallback
                      />
                      <span className="hidden lg:inline text-[11px] text-slate-500 tabular-nums">
                        {classCount} scheduled{' '}
                        {classCount === 1 ? 'class' : 'classes'}
                      </span>
                    </div>
                    <span className="lg:hidden block text-[11px] font-semibold text-blue-700">{expandedFacultyId === member.id ? "Hide details" : "View schedule & details"}</span>
                  </div>
                  <ChevronDown aria-hidden="true" className={`lg:hidden w-4 h-4 shrink-0 transition-transform ${expandedFacultyId === member.id ? "rotate-180" : ""}`} />
                </button>
                <div id={`faculty-details-${member.id}`} className="lg:hidden" hidden={expandedFacultyId !== member.id}>
                  {expandedFacultyId === member.id && renderProfile(member)}
                </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Faculty Detailed Profile */}
        <div id="faculty-desktop-details" className="hidden lg:block lg:col-span-7">
          {renderProfile(selectedFaculty)}
        </div>
      </div>
    </div>
  );
};
