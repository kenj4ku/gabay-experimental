import React, { useMemo, useState } from 'react';
import {
  Building2,
  DoorOpen,
  Layers,
  MapPin,
  Navigation,
  Search,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';

export const DirectoryModule: React.FC = () => {
  const {
    currentUser,
    canAccessModule,
    buildings,
    rooms,
    openBuildingInMap,
    openCsdRoomDirectory,
    openDirectionsTo,
  } = useGabay();

  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'building' | 'facility'>('all');
  const [floorFilter, setFloorFilter] = useState<'all' | '2' | '1' | '0'>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return buildings.filter((b) => {
      if (kindFilter !== 'all' && b.kind !== kindFilter) return false;
      if (floorFilter !== 'all' && String(b.floors) !== floorFilter) return false;
      if (!q) return true;
      return (
        b.fullName.toLowerCase().includes(q) ||
        (b.mapLabel && b.mapLabel.toLowerCase().includes(q)) ||
        b.category.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
      );
    });
  }, [buildings, kindFilter, floorFilter, query]);

  const csdRoomCount = useMemo(
    () =>
      rooms.filter(
        (r) =>
          r.buildingId === 'computer-studies-department' &&
          r.isClassroom &&
          r.interactive
      ).length,
    [rooms]
  );

  const canViewRooms = canAccessModule('room-directory', currentUser);

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search buildings, facilities, or map labels..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'building', 'facility'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  kindFilter === k
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {k === 'all' ? 'All Entries' : k === 'building' ? 'Buildings' : 'Facilities'}
              </button>
            ))}
          </div>

          <select
            value={floorFilter}
            onChange={(e) => setFloorFilter(e.target.value as 'all' | '2' | '1' | '0')}
            aria-label="Filter by floor count"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Floor Types</option>
            <option value="2">2-Floor Buildings (4)</option>
            <option value="1">1-Floor Buildings</option>
            <option value="0">Open / Outdoor Facilities</option>
          </select>
        </div>
      </div>

      {/* Directory Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">
            No matching campus buildings or facilities found.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setKindFilter('all');
              setFloorFilter('all');
            }}
            className="px-3 py-1.5 text-xs font-medium text-blue-600 hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((entry) => {
            const isBldg = entry.kind === 'building';
            return (
              <div
                key={entry.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-blue-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      {isBldg ? (
                        <Building2 className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-orange-600" />
                      )}
                      {isBldg ? 'Building' : 'Facility'}
                    </span>
                    <div className="flex items-center gap-2 tabular-nums">
                      {entry.mapLabel && <span>{entry.mapLabel}</span>}
                      {entry.floors > 0 && (
                        <>
                          {entry.mapLabel && <span aria-hidden="true">·</span>}
                          <span className="inline-flex items-center gap-1">
                            <Layers className="w-3 h-3" />
                            {entry.floors}F
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {entry.fullName}
                    </h3>
                    <p className="text-xs font-semibold text-orange-700 mt-0.5">
                      {entry.category}
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {entry.description}
                  </p>

                  {entry.hasIndoorFloorPlan ? (
                    <p className="text-xs font-medium text-blue-700">
                      Indoor Floor Plan Available {canViewRooms ? `- ${csdRoomCount} classrooms` : ""}
                    </p>
                  ) : entry.indoorNotice ? (
                    <p className="text-xs text-slate-500 italic">{entry.indoorNotice}</p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openBuildingInMap(entry.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Locate on Map
                  </button>

                  {entry.hasIndoorFloorPlan && canViewRooms && (
                    <button
                      type="button"
                      onClick={() => openCsdRoomDirectory()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 transition-colors whitespace-nowrap"
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      Floor Plan
                    </button>
                  )}

                  {entry.id !== 'sidewalk-shed' &&
                    entry.id !== 'elevated-sidewalk' && (
                      <button
                        type="button"
                        onClick={() => openDirectionsTo(entry.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
                      >
                        <Navigation className="w-3.5 h-3.5 text-orange-600" />
                        Directions
                      </button>
                    )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
