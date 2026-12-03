import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  Clock,
  Info,
  MapPin,
  Search,
  Users,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { format24To12 } from '../utils/availability';
import { PresenceStatusText } from './StatusIndicators';

export const ConsultationHoursModule: React.FC = () => {
  const { consultations, faculty, getPersonPresence } = useGabay();
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Derive department categories strictly from existing faculty records
  const departments = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of faculty) {
      map.set(f.department, (map.get(f.department) ?? 0) + 1);
    }
    return Array.from(map.entries()).map(([name, facultyCount]) => ({
      name,
      facultyCount,
      slotCount: consultations.filter((c) => {
        const prof = faculty.find((f) => f.id === c.facultyId);
        return prof?.department === name;
      }).length,
    }));
  }, [faculty, consultations]);

  const departmentFacultyCards = useMemo(() => {
    if (!selectedDepartment) return [];
    const q = searchQuery.trim().toLowerCase();
    return faculty
      .filter((f) => f.department === selectedDepartment)
      .filter((f) => {
        if (!q) return true;
        return (
          f.name.toLowerCase().includes(q) ||
          f.designation.toLowerCase().includes(q)
        );
      })
      .map((prof) => {
        const slots = consultations.filter((c) => c.facultyId === prof.id);
        const presence = getPersonPresence(prof.id);
        return { prof, slots, presence };
      });
  }, [selectedDepartment, faculty, consultations, getPersonPresence, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Distinction Notice */}
      <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex items-start gap-3 text-xs text-blue-900">
        <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">
            Consultation Hours vs. Teaching Schedule & Presence Status (DEMO DATA)
          </p>
          <p className="leading-relaxed">
            Consultation hours show when and where students may approach a faculty member. Teaching schedules are managed separately. A recorded guardhouse event does not establish current location or consultation availability.
          </p>
        </div>
      </div>

      {/* Step 1: Department Categories Page */}
      {!selectedDepartment ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h2 className="text-base font-bold text-slate-900">
              Select a Department Category
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose a sample academic department to view its faculty members and their consultation schedules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <div
                key={dept.name}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-blue-600" />
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Sample Category
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {dept.name}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-slate-600 mt-1.5 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {dept.facultyCount} Faculty{' '}
                        {dept.facultyCount === 1 ? 'Member' : 'Members'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{dept.slotCount} Consultation Slots</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedDepartment(dept.name);
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  View Consultation Hours
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Step 2: Faculty Consultation Cards inside Selected Department */
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedDepartment(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Departments
              </button>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {selectedDepartment}
                </h2>
                <p className="text-xs text-slate-500">
                  Faculty Consultation Schedules (Sample Demo Records)
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search faculty in department..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          </div>

          {departmentFacultyCards.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              No faculty members found in {selectedDepartment}.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {departmentFacultyCards.map(({ prof, slots, presence }) => (
                <div
                  key={prof.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] text-slate-500">
                          {prof.department} · DEMO DATA
                        </span>
                        <h3 className="text-base font-bold text-slate-900 mt-0.5">
                          {prof.name}
                        </h3>
                        <p className="text-xs text-slate-600">{prof.designation}</p>
                      </div>
                      <CalendarClock className="w-5 h-5 text-orange-600 shrink-0" />
                    </div>

                    {slots.length === 0 ? (
                      <p className="text-xs text-slate-500 p-3 rounded-lg bg-slate-50 border border-slate-200">
                        No consultation hours scheduled for this faculty member.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {slots.map((slot) => (
                          <div
                            key={slot.id}
                            className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between font-bold text-slate-900">
                              <span>{slot.day}</span>
                              <span className="tabular-nums inline-flex items-center gap-1 text-blue-700">
                                <Clock className="w-3.5 h-3.5" />
                                {format24To12(slot.startTime)} –{' '}
                                {format24To12(slot.endTime)}
                              </span>
                            </div>
                            <div className="text-slate-700 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                              <span>{slot.location}</span>
                            </div>
                            {slot.notes && (
                              <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200/60">
                                {slot.notes}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Revised Label: Presence Status (without mentioning Guard House) */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Presence Status:
                    </span>
                    <PresenceStatusText
                      status={presence?.status}
                      unrecordedFallback
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
