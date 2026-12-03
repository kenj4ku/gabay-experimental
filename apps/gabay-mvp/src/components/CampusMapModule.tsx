import React, { useMemo, useState } from 'react';
import {
  Building2,
  Compass,
  DoorOpen,
  Info,
  Layers,
  MapPin,
  Navigation,
  QrCode,
  Search,
  Tag,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { CAMPUS_MAP_IMAGE, CAMPUS_MAP_SIZE } from '../data/campusData';
import { CampusBuildingOrFacility } from '../types/gabay';
import { evaluateRoomAvailability } from '../utils/availability';
import { InteractiveSvgViewport } from './InteractiveSvgViewport';
import { RoomStatusText } from './StatusIndicators';

export const CampusMapModule: React.FC = () => {
  const {
    currentUser,
    canAccessModule,
    buildings,
    rooms,
    schedules,
    manilaTime,
    selectedMapEntryId,
    setSelectedMapEntryId,
    openCsdRoomDirectory,
    openDirectionsTo,
    setActiveModule,
  } = useGabay();

  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'building' | 'facility'>('all');
  const [showLabels, setShowLabels] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const selectedEntry: CampusBuildingOrFacility | null = useMemo(
    () => buildings.find((b) => b.id === selectedMapEntryId) ?? null,
    [buildings, selectedMapEntryId]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buildings.filter((b) => {
      if (kindFilter !== 'all' && b.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        b.fullName.toLowerCase().includes(q) ||
        (b.mapLabel && b.mapLabel.toLowerCase().includes(q)) ||
        b.category.toLowerCase().includes(q)
      );
    });
  }, [buildings, kindFilter, searchQuery]);

  // Compute live CSD classroom stats when CSD is selected (classrooms only)
  const csdRoomStats = useMemo(() => {
    const interactiveCsdClassrooms = rooms.filter(
      (r) =>
        r.buildingId === 'computer-studies-department' &&
        r.isClassroom &&
        r.interactive
    );
    let occupied = 0;
    let pending = 0;
    let unoccupied = 0;
    const sampleSummaries = interactiveCsdClassrooms.slice(0, 6).map((room) => {
      const av = evaluateRoomAvailability(
        room.id,
        schedules,
        manilaTime
      );
      return { room, av };
    });

    for (const room of interactiveCsdClassrooms) {
      const av = evaluateRoomAvailability(
        room.id,
        schedules,
        manilaTime
      );
      if (av.status === 'Scheduled') occupied++;
      else if (av.status === 'Tentative') pending++;
      else if (av.status === 'No class scheduled') unoccupied++;
    }

    return {
      total: interactiveCsdClassrooms.length,
      occupied,
      pending,
      unoccupied,
      sampleSummaries,
    };
  }, [rooms, schedules, manilaTime.minutesFromMidnight, manilaTime.dateISO]);

  const hoveredEntry = useMemo(
    () => buildings.find((b) => b.id === hoveredId) ?? null,
    [buildings, hoveredId]
  );

  const canOpenIndoorRooms = canAccessModule('room-directory', currentUser);
  const isAdmin = currentUser?.role === 'admin';

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campus buildings or facilities..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['all', 'building', 'facility'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  kindFilter === k
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {k === 'all' ? 'All (21)' : k === 'building' ? 'Buildings' : 'Facilities'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'bg-blue-50 border-blue-200 text-blue-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            {showLabels ? 'Map Labels On' : 'Map Labels Off'}
          </button>
        </div>
      </div>

      {/* Main Split: 3D Map Viewport + Distinct Building/Facility Side Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 space-y-3">
          <InteractiveSvgViewport
            viewBox={`0 0 ${CAMPUS_MAP_SIZE} ${CAMPUS_MAP_SIZE}`}
            toolbarExtra={
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <Compass className="w-4 h-4 text-blue-600" />
                  Bicol University Polangui Campus (3D Map)
                </span>
                {hoveredEntry && (
                  <span className="hidden sm:inline text-slate-500">
                    · Hovering: <strong className="text-slate-800">{hoveredEntry.fullName}</strong>
                  </span>
                )}
              </div>
            }
          >
            {/* Exact Original 3D Campus Map Asset */}
            <image
              href={CAMPUS_MAP_IMAGE}
              x={0}
              y={0}
              width={CAMPUS_MAP_SIZE}
              height={CAMPUS_MAP_SIZE}
            />

            {/* Interactive SVG Building & Facility Overlays */}
            {[...buildings]
              .sort((a, b) =>
                a.id === 'elevated-sidewalk' ? -1 : b.id === 'elevated-sidewalk' ? 1 : 0
              )
              .map((entry) => {
                const isSelected = entry.id === selectedMapEntryId;
                const isHovered = entry.id === hoveredId;
                const matchesFilter = filteredEntries.some((f) => f.id === entry.id);

                const isBuilding = entry.kind === 'building';
                const fillColor = isSelected
                  ? isBuilding
                    ? 'rgba(37, 99, 235, 0.36)'
                    : 'rgba(234, 88, 12, 0.34)'
                  : isHovered
                    ? isBuilding
                      ? 'rgba(37, 99, 235, 0.22)'
                      : 'rgba(234, 88, 12, 0.22)'
                    : matchesFilter && searchQuery.trim()
                      ? 'rgba(234, 88, 12, 0.18)'
                      : 'rgba(255, 255, 255, 0.01)';

                const strokeColor = isSelected
                  ? isBuilding
                    ? '#1d4ed8'
                    : '#c2410c'
                  : isHovered
                    ? isBuilding
                      ? '#3b82f6'
                      : '#ea580c'
                    : matchesFilter && searchQuery.trim()
                      ? '#ea580c'
                      : 'transparent';

                const strokeWidth = isSelected ? 4 : isHovered ? 3 : 2;

                return (
                  <g
                    key={entry.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedMapEntryId(entry.id);
                    }}
                    onMouseEnter={() => setHoveredId(entry.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedMapEntryId(entry.id); } }}
                    aria-label={entry.fullName}
                  >
                    <title>
                      {entry.fullName}
                      {entry.mapLabel ? ` (${entry.mapLabel})` : ''}
                    </title>
                    {entry.shapes.map((shape, idx) =>
                      shape.type === 'rect' ? (
                        <rect
                          key={idx}
                          x={shape.x}
                          y={shape.y}
                          width={shape.width}
                          height={shape.height}
                          rx={4}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                        />
                      ) : (
                        <polygon
                          key={idx}
                          points={shape.points}
                          fill={fillColor}
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeLinejoin="round"
                        />
                      )
                    )}
                  </g>
                );
              })}

            {/* Readable Compact Map Labels */}
            {showLabels &&
              filteredEntries
                .filter((e) => e.id !== 'elevated-sidewalk')
                .map((entry) => {
                  const labelText =
                    entry.mapLabel ??
                    (entry.id === 'research-and-development-office'
                      ? 'R&D EXT'
                      : entry.id === 'physical-development-office'
                        ? 'PDMO'
                        : entry.id === 'automotive-building'
                          ? 'AUTOMOTIVE'
                          : entry.id === 'entrepreneurship-bldg'
                            ? 'ENTREP BLDG'
                            : entry.id === 'sidewalk-shed'
                              ? 'SHED'
                              : entry.id === 'guard-house'
                                ? 'GUARD HOUSE'
                                : entry.id === 'entrep-stalls'
                                  ? 'STALLS'
                                  : entry.fullName);

                  const isSelected = entry.id === selectedMapEntryId;
                  const boxWidth = Math.max(48, labelText.length * 7.2 + 16);

                  return (
                    <g
                      key={`lbl-${entry.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMapEntryId(entry.id);
                      }}
                      className="cursor-pointer"
                    >
                      <title>{entry.fullName}</title>
                      <rect
                        x={entry.labelAnchor.x - boxWidth / 2}
                        y={entry.labelAnchor.y - 11}
                        width={boxWidth}
                        height={22}
                        rx={5}
                        fill={
                          isSelected
                            ? entry.kind === 'building'
                              ? '#1d4ed8'
                              : '#c2410c'
                            : 'rgba(15, 23, 42, 0.85)'
                        }
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth={1.2}
                      />
                      <text
                        x={entry.labelAnchor.x}
                        y={entry.labelAnchor.y + 3.5}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="Arial, Helvetica, sans-serif"
                        style={{ pointerEvents: 'none' }}
                      >
                        {labelText}
                      </text>
                    </g>
                  );
                })}
          </InteractiveSvgViewport>

          {/* Quick-Select Strip when Searching */}
          {searchQuery.trim() && (
            <div className="bg-white border border-slate-200 rounded-xl p-3">
              <p className="text-xs font-medium text-slate-500 mb-2">
                Matching Campus Locations ({filteredEntries.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {filteredEntries.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedMapEntryId(item.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      selectedMapEntryId === item.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.fullName}
                    {item.mapLabel ? ` (${item.mapLabel})` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Separate Side Panels for Buildings vs Facilities */}
        <div className="xl:col-span-4 space-y-4">
          {!selectedEntry ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-2">
              <MapPin className="w-8 h-8 text-blue-600 mx-auto" />
              <h3 className="text-base font-semibold text-slate-900">
                Select a Building or Facility
              </h3>
              <p className="text-sm text-slate-500">
                Click any building or facility on the 3D campus map to view its details, indoor classroom availability, or walking directions.
              </p>
            </div>
          ) : selectedEntry.kind === 'building' ? (
            /* BUILDING INFORMATION SIDE PANEL */
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-blue-50/60">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 mb-1">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Campus Building</span>
                  {selectedEntry.mapLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{selectedEntry.mapLabel}</span>
                    </>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-snug">
                  {selectedEntry.fullName}
                </h2>
                <p className="text-xs text-slate-600 mt-1">{selectedEntry.category}</p>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-sm text-slate-700 leading-relaxed">
                  {selectedEntry.description}
                </p>

                <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">Available Floors</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5 tabular-nums">
                      <Layers className="w-4 h-4 text-blue-600" />
                      {selectedEntry.floors === 2
                        ? '2 Floors (1F & 2F)'
                        : '1 Floor (Ground)'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Indoor Directory</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center gap-1.5">
                      <DoorOpen className="w-4 h-4 text-orange-600" />
                      {selectedEntry.hasIndoorFloorPlan ? 'Available (CSD)' : 'Not Yet Mapped'}
                    </div>
                  </div>
                </div>

                {selectedEntry.hasIndoorFloorPlan && canOpenIndoorRooms ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        CSD Classroom Availability
                      </span>
                      <span className="tabular-nums text-slate-500">
                        {csdRoomStats.total} classrooms
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200">
                        <div className="text-base font-bold text-blue-700 tabular-nums">
                          {csdRoomStats.occupied}
                        </div>
                        <div className="text-[11px] font-medium text-blue-700">Scheduled</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-orange-50 border border-orange-200">
                        <div className="text-base font-bold text-orange-700 tabular-nums">
                          {csdRoomStats.pending}
                        </div>
                        <div className="text-[11px] font-medium text-orange-700">Tentative</div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="text-base font-bold text-slate-700 tabular-nums">
                          {csdRoomStats.unoccupied}
                        </div>
                        <div className="text-[11px] font-medium text-slate-600">No class scheduled</div>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                      {csdRoomStats.sampleSummaries.map(({ room, av }) => (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => openCsdRoomDirectory(room.id, room.floor)}
                          className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 transition-colors"
                        >
                          <div>
                            <span className="text-xs font-semibold text-slate-900">
                              {room.label}
                            </span>
                            <span className="text-[11px] text-slate-500 ml-2">
                              {room.floorLabel}
                            </span>
                          </div>
                          <RoomStatusText
                            status={av.status}
                            overdue={av.isConfirmationOverdue}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : selectedEntry.hasIndoorFloorPlan ? (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <p>
                      The Computer Studies Department houses 2 floors of classrooms and offices. Building overview and walking navigation are active for guest visitors.
                    </p>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-slate-900">
                        {selectedEntry.indoorNotice ||
                          'Indoor room directory is not yet available for this building.'}
                      </p>
                      {selectedEntry.floors === 2 && (
                        <p className="text-slate-500 mt-1">
                          This building has two floors. Only the Computer Studies Department (CSD) includes an interactive indoor floor plan.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {selectedEntry.hasIndoorFloorPlan && canOpenIndoorRooms && (
                    <button
                      type="button"
                      onClick={() => openCsdRoomDirectory()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
                    >
                      <DoorOpen className="w-4 h-4" />
                      Open Classroom Directory
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openDirectionsTo(selectedEntry.id)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    <Navigation className="w-4 h-4 text-orange-600" />
                    Get Walking Directions
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* FACILITY INFORMATION SIDE PANEL (Orange & White Accent) */
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 bg-orange-50/70">
                <div className="flex items-center gap-2 text-xs font-semibold text-orange-700 mb-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Campus Facility</span>
                  {selectedEntry.mapLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{selectedEntry.mapLabel}</span>
                    </>
                  )}
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-snug">
                  {selectedEntry.fullName}
                </h2>
                <p className="text-xs text-slate-600 mt-1">{selectedEntry.category}</p>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    Facility Purpose &amp; Overview
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {selectedEntry.description}
                  </p>
                </div>

                {selectedEntry.operatingInfo && (
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-700 mb-0.5">
                      Operational Information
                    </div>
                    <p className="text-xs text-slate-600">{selectedEntry.operatingInfo}</p>
                  </div>
                )}

                {selectedEntry.id === 'guard-house' && isAdmin && (
                  <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                      <QrCode className="w-4 h-4 text-blue-600" />
                      Guardhouse QR Checkpoint
                    </div>
                    <p className="text-xs text-blue-800">
                      Authorized administrators and guardhouse personnel can launch the QR scanner console to validate Faculty and Approved Guest passes.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveModule('guardhouse-scanner')}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Open Guardhouse QR Scanner
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => openDirectionsTo(selectedEntry.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4" />
                  Get Walking Directions to Facility
                </button>
              </div>
            </div>
          )}

          {/* Compact Campus Directory Quick-List */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold text-slate-700">
                All Mapped Locations ({filteredEntries.length})
              </h3>
              <span className="text-[11px] text-slate-400">Click to focus</span>
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 pr-1">
              {filteredEntries.map((entry) => {
                const active = entry.id === selectedMapEntryId;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelectedMapEntryId(entry.id)}
                    className={`w-full flex items-center justify-between py-2 px-2 rounded-md text-left text-xs transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-800 font-semibold'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate pr-2">{entry.fullName}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {entry.kind === 'building' ? 'Building' : 'Facility'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
