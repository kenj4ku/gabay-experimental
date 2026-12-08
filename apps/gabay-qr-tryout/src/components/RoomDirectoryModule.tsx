import { RecordedLocation } from './RecordedLocation';
import { MobileDisclosure } from './MobileDisclosure';
import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  Clock,
  DoorOpen,
  Info,
  Layers,
  Search,
  User,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import {
  CSD_FIRST_FLOOR_IMAGE,
  CSD_FIRST_FLOOR_SIZE,
  CSD_SECOND_FLOOR_IMAGE,
  CSD_SECOND_FLOOR_SIZE,
} from '../data/campusData';
import { FloorPlanId, FloorRoomSpace } from '../types/gabay';
import {
  evaluateRoomAvailability,
  getRoomStatusLabel,
  evaluateSingleSchedule,
  format24To12,
} from '../utils/availability';
import { InteractiveSvgViewport } from './InteractiveSvgViewport';
import { ConfirmationStatusText, RoomStatusText } from './StatusIndicators';

const TWO_FLOOR_BUILDING_IDS = [
  'computer-studies-department',
  'administration-building',
  'salceda-building',
  'technology-bldg',
];

export const RoomDirectoryModule: React.FC = () => {
  const {
    roomAvailability, selectedRoomBuildingId: selectedBuildingId, setSelectedRoomBuildingId: setSelectedBuildingId, openBuildingInMap,
    buildings,
    rooms,
    schedules,
    faculty,
    manilaTime,
    selectedCsdFloor,
    setSelectedCsdFloor,
    selectedRoomId,
    setSelectedRoomId,
  } = useGabay();

  const [roomSearch, setRoomSearch] = useState('');
  const [hoveredRoomId, setHoveredRoomId] = useState<string | null>(null);

  const selectedBuilding = useMemo(
    () => buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0],
    [buildings, selectedBuildingId]
  );

  // Exclude offices (ENGINEERING FACULTY, COMPUTER STUDIES FACULTY, DEPT CHAIR OFFICE) from room availability
  const interactiveClassrooms = useMemo(
    () =>
      rooms.filter(
        (r) =>
          r.buildingId === 'computer-studies-department' &&
          r.isClassroom &&
          r.interactive &&
          r.floor === selectedCsdFloor
      ),
    [rooms, selectedCsdFloor]
  );

  const allInteractiveClassrooms = useMemo(
    () => rooms.filter((r) => r.isClassroom && r.interactive),
    [rooms]
  );

  const selectedRoom: FloorRoomSpace | null = useMemo(() => {
    const found = rooms.find((r) => r.id === selectedRoomId);
    if (found && found.isClassroom && found.interactive) return found;
    return interactiveClassrooms[0] ?? null;
  }, [rooms, selectedRoomId, interactiveClassrooms]);

  const selectedRoomSummary = useMemo(() => {
    if (!selectedRoom) return null;
    return roomAvailability[selectedRoom.id];
  }, [selectedRoom, roomAvailability]);

  const filteredDirectoryRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return allInteractiveClassrooms.filter((r) => {
      if (!q) return true;
      return (
        r.label.toLowerCase().includes(q) ||
        r.floorLabel.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q))
      );
    });
  }, [allInteractiveClassrooms, roomSearch]);

  const getFacultyName = (facultyId: string) =>
    faculty.find((f) => f.id === facultyId)?.name ?? 'Assigned Faculty';

  const activeFloorImage =
    selectedCsdFloor === 'second-floor'
      ? CSD_SECOND_FLOOR_IMAGE
      : CSD_FIRST_FLOOR_IMAGE;

  const activeFloorSize =
    selectedCsdFloor === 'second-floor'
      ? CSD_SECOND_FLOOR_SIZE
      : CSD_FIRST_FLOOR_SIZE;

  const floorViewBox = `0 0 ${activeFloorSize.width} ${activeFloorSize.height}`;

  const handleFloorSwitch = (floor: FloorPlanId) => {
    setSelectedCsdFloor(floor);
    const firstOnFloor = rooms.find(
      (r) =>
        r.buildingId === 'computer-studies-department' &&
        r.floor === floor &&
        r.isClassroom &&
        r.interactive
    );
    if (firstOnFloor) {
      setSelectedRoomId(firstOnFloor.id);
    }
  };

  return (
    <div className="space-y-5"><button type="button" onClick={() => openBuildingInMap(selectedBuildingId)} className="min-h-11 px-3 py-2 border border-blue-200 rounded-lg text-sm font-semibold text-blue-900">Back to campus map</button>
      {/* Building Switcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Classroom Directory & Availability
          </h2>
          <p className="text-xs text-slate-500">
            Select a classroom on the floor plan to view its status and schedules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg">
          {TWO_FLOOR_BUILDING_IDS.map((bId) => {
            const b = buildings.find((item) => item.id === bId);
            if (!b) return null;
            const active = selectedBuildingId === bId;
            return (
              <button
                key={bId}
                type="button"
                onClick={() => setSelectedBuildingId(bId)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {b.mapLabel ?? b.fullName}
              </button>
            );
          })}
        </div>
      </div>

      {selectedBuildingId !== 'computer-studies-department' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{selectedBuilding?.floors} Floors</span>
                <span aria-hidden="true">·</span>
                <span>{selectedBuilding?.category}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                {selectedBuilding?.fullName}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {selectedBuilding?.description}
              </p>
              <div className="mt-3 p-3.5 rounded-lg bg-orange-50 border border-orange-200 text-xs font-medium text-orange-900 flex items-center gap-2">
                <Info className="w-4 h-4 text-orange-600 shrink-0" />
                <span>Indoor room directory is not yet available for this building.</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-8 space-y-3">
            {/* Floor Switcher */}
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5 mr-1">
                  <Layers className="w-4 h-4 text-blue-600" />
                  Floor Level:
                </span>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleFloorSwitch('first-floor')}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                      selectedCsdFloor === 'first-floor'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    FIRST FLOOR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFloorSwitch('second-floor')}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                      selectedCsdFloor === 'second-floor'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    SECOND FLOOR
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-blue-600/35 border border-blue-700" />
                  Scheduled
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-orange-500/30 border border-orange-700" />
                  Response / release pending
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-slate-400/20 border border-slate-500" />
                  No active schedule
                </span>
              </div>
            </div>

            <InteractiveSvgViewport
              viewBox={floorViewBox}
              fitLabel="Fit floor plan"
              resetKey={selectedCsdFloor}

              toolbarExtra={
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <DoorOpen className="w-4 h-4 text-blue-600" />
                  <span className="font-semibold">
                    Computer Studies Department (CSD) —{' '}
                    {selectedCsdFloor === 'first-floor' ? 'FIRST FLOOR' : 'SECOND FLOOR'}
                  </span>
                </div>
              }
            >
              <image
                href={activeFloorImage}
                x={0}
                y={0}
                width={activeFloorSize.width}
                height={activeFloorSize.height}
                pointerEvents="none"
              />

              {/* ONLY clickable labeled classrooms */}
              {interactiveClassrooms.map((room) => {
                const av = roomAvailability[room.id];
                const isSelected = room.id === selectedRoom?.id;
                const isHovered = room.id === hoveredRoomId;

                let fill = 'rgba(100, 116, 139, 0.14)';
                let stroke = '#64748b';
                if (av.status === 'Scheduled') {
                  fill = isHovered
                      ? 'rgba(37, 99, 235, 0.30)'
                      : 'rgba(37, 99, 235, 0.20)';
                  stroke = '#1d4ed8';
                } else if ((av.status === 'Pending' || av.status === 'Release pending')) {
                  fill = isHovered
                      ? 'rgba(234, 88, 12, 0.28)'
                      : 'rgba(234, 88, 12, 0.18)';
                  stroke = '#c2410c';
                } else {
                  fill = isHovered
                      ? 'rgba(37, 99, 235, 0.14)'
                      : 'rgba(148, 163, 184, 0.08)';
                  stroke = isSelected ? '#0f172a' : isHovered ? '#1d4ed8' : 'transparent';
                }

                return (
                  <g
                    key={room.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedRoomId(room.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedRoomId(room.id);
                      }
                    }}
                    onMouseEnter={() => setHoveredRoomId(room.id)}
                    onMouseLeave={() => setHoveredRoomId(null)}
                    className="cursor-pointer focus:outline-none"
                    pointerEvents="all"
                    role="button"
                    aria-pressed={isSelected}
                    tabIndex={0}
                    aria-label={`${room.label} (${room.floorLabel}) - ${getRoomStatusLabel(av.status, av.isConfirmationOverdue)}`}
                  >
                    <title>
                      {room.label} ({room.floorLabel}) · Status: {getRoomStatusLabel(av.status, av.isConfirmationOverdue)}
                    </title>
                    <rect
                      x={room.rect.x}
                      y={room.rect.y}
                      width={room.rect.width}
                      height={room.rect.height}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSelected ? 4.5 : isHovered ? 3 : 1.5}
                      pointerEvents="all"
                    />
                    {isSelected && <g pointerEvents="none" aria-hidden="true" data-room-selection={room.id}>
                      <rect x={room.rect.x} y={room.rect.y} width={room.rect.width} height={room.rect.height} fill="none" stroke="#ffffff" strokeWidth={7} vectorEffect="non-scaling-stroke" />
                      <rect x={room.rect.x} y={room.rect.y} width={room.rect.width} height={room.rect.height} fill="none" stroke="#0f172a" strokeWidth={3} vectorEffect="non-scaling-stroke" />
                      <rect x={room.rect.x + 3} y={room.rect.y + 3} width={62} height={20} rx={3} fill="#0f172a" />
                      <text x={room.rect.x + 8} y={room.rect.y + 17} fill="#ffffff" fontSize={12} fontWeight="bold">Selected</text>
                    </g>}
                    {(av.status === 'Scheduled' || (av.status === 'Pending' || av.status === 'Release pending')) && (
                      <circle
                        cx={room.rect.x + room.rect.width - 11}
                        cy={room.rect.y + 11}
                        r={5}
                        fill={av.status === 'Scheduled' ? '#2563eb' : '#ea580c'}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        pointerEvents="none"
                      />
                    )}
                  </g>
                );
              })}
            </InteractiveSvgViewport>

<a href="#selected-room-details" className="lg:hidden inline-flex items-center min-h-11 text-sm font-semibold text-blue-700">View selected room details</a>

          </div>

          {/* Room Information Panel (Displays ONLY Current + Next or Next + Following) */}
          <div tabIndex={-1} id="selected-room-details" className="xl:col-span-4 xl:row-span-2 space-y-4 scroll-mt-24">
            {!selectedRoom || !selectedRoomSummary ? (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-2">
                <DoorOpen className="w-8 h-8 text-blue-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">
                  Select a Classroom
                </h3>
                <p className="text-xs text-slate-500">
                  Click any labeled classroom on the CSD floor plan to inspect its availability and relevant schedule.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-medium text-slate-500">
                      Selected room · COMPUTER STUDIES DEPARTMENT · {selectedRoom.floorLabel}
                    </span>

                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold text-slate-900">
                      {selectedRoom.label}
                    </h3>
                    <RoomStatusText
                      status={selectedRoomSummary.status}
                      overdue={selectedRoomSummary.isConfirmationOverdue}
                    />
                  </div>
                  {(selectedRoom.id === 'csd-2f-cl3-north' ||
                    selectedRoom.id === 'csd-2f-cl3-center') && (
                    <p className="text-[11px] text-orange-700 font-semibold mt-1">
                      Internal ID: {selectedRoom.id} (
                      {selectedRoom.id === 'csd-2f-cl3-north'
                        ? 'North Wing'
                        : 'Central Wing'}
                      )
                    </p>
                  )}
                  <p className="text-xs text-slate-600 mt-1.5">
                    {selectedRoom.description}
                    {selectedRoom.capacity ? ` · Capacity: ${selectedRoom.capacity} seats` : ''}
                  </p>
                </div>

                <div className="p-5 space-y-4">
                  <RecordedLocation roomId={selectedRoom.id} />
                  {/* Status Reason */}
                  <div
                    className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                      selectedRoomSummary.status === 'Scheduled'
                        ? 'bg-blue-50 border-blue-200 text-blue-900'
                        : (selectedRoomSummary.status === 'Pending' || selectedRoomSummary.status === 'Release pending')
                          ? 'bg-orange-50 border-orange-200 text-orange-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {selectedRoomSummary.isConfirmationOverdue ? (
                      <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold">{selectedRoomSummary.statusReason}</p>
                      <p className="text-[11px] opacity-80 mt-0.5">
                        Schedule information only. Physical occupancy is unconfirmed. Selected time (Asia/Manila: {manilaTime.time12}).
                      </p>
                    </div>
                  </div>

                  {/* Two-Slot Schedule Display (Current + Next OR Next + Following) */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-blue-600" />
                        Relevant Classroom Schedule
                      </h4>
                      <span className="text-[11px] text-slate-400">
                        Max 2 entries
                      </span>
                    </div>

                    {selectedRoomSummary.twoSlotDisplay.mode === 'empty' ? (
                      <div className="p-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-xs text-slate-600 text-center">
                        No upcoming classes scheduled for this room today.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {[
                          selectedRoomSummary.twoSlotDisplay.primarySlot,
                          selectedRoomSummary.twoSlotDisplay.secondarySlot,
                        ]
                          .filter(Boolean)
                          .map((slot) => {
                            if (!slot) return null;
                            const sched = slot.schedule;
                            const ev = evaluateSingleSchedule(
                              sched,
                              manilaTime.minutesFromMidnight
                            );
                            const isCurrent = slot.label === 'Current Schedule';

                            return (
                              <div
                                key={sched.id}
                                className={`p-3.5 rounded-lg border space-y-2 ${
                                  isCurrent
                                    ? 'border-blue-300 bg-blue-50/40'
                                    : 'border-slate-200 bg-white'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`text-[11px] font-bold uppercase tracking-wide ${
                                      isCurrent ? 'text-blue-700' : 'text-orange-700'
                                    }`}
                                  >
                                    {slot.label}
                                  </span>
                                  <ConfirmationStatusText
                                    confirmation={sched.confirmation}
                                  />
                                </div>

                                <div>
                                  <div className="text-sm font-bold text-slate-900">
                                    {sched.subjectCode} — {sched.subjectTitle}
                                  </div>
                                  <div className="text-xs text-slate-600 mt-1 space-y-1">
                                    <div className="flex items-center gap-1.5">
                                      <User className="w-3.5 h-3.5 text-slate-400" />
                                      <span>
                                        {getFacultyName(sched.facultyId)} · Block{' '}
                                        <strong>{sched.block}</strong>
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <DoorOpen className="w-3.5 h-3.5 text-slate-400" />
                                      <span>Room {selectedRoom.label}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 tabular-nums">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      <span>
                                        {format24To12(sched.startTime)} –{' '}
                                        {format24To12(sched.endTime)}
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-xs">
                                  <span className="text-slate-500">Slot Status:</span>
                                  <RoomStatusText
                                    status={ev.status}
                                    overdue={ev.isConfirmationOverdue}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="xl:col-span-8 xl:col-start-1">            <div className="bg-white border border-slate-200 rounded-xl p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-slate-800">
                  Classrooms on{' '}
                  {selectedCsdFloor === 'first-floor' ? 'First Floor' : 'Second Floor'}
                </span>
                <span className="text-[11px] text-slate-500">
                  Faculty/Chair offices, CR, Lobby, Balcony & corridors are non-interactive
                </span>
              </div>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                {interactiveClassrooms.map((room) => {
                  const av = roomAvailability[room.id];
                  const active = room.id === selectedRoom?.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      aria-pressed={room.id === selectedRoom?.id}
                      onClick={() => setSelectedRoomId(room.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-white text-slate-900 border-slate-900 ring-2 ring-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {room.label}
                      {active && <span className="block text-[10px] font-bold">Selected</span>}
                      {room.id === 'csd-2f-cl3-north'
                        ? ' (North)'
                        : room.id === 'csd-2f-cl3-center'
                          ? ' (Central)'
                          : ''}
                      <span
                        className={`ml-1.5 text-[10px] ${
                          av.status === 'Scheduled'
                              ? 'text-blue-700'
                              : (av.status === 'Pending' || av.status === 'Release pending')
                                ? 'text-orange-700'
                                : 'text-slate-500'
                        }`}
                      >
                        · {getRoomStatusLabel(av.status, av.isConfirmationOverdue)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedBuildingId === 'computer-studies-department' && <MobileDisclosure title="Browse all classrooms">
      {/* Searchable Classroom Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              CSD Classrooms ({filteredDirectoryRooms.length})
            </h3>
            <p className="text-xs text-slate-500">
              Schedule-based classroom status in Asia/Manila time ({manilaTime.time12}). Offices excluded.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              placeholder="Filter classrooms (e.g. ECB 11, CL 3)..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
        </div>

        <div className="lg:hidden divide-y divide-slate-100">
          {filteredDirectoryRooms.map(room => {
            const availability = roomAvailability[room.id];
            const next = availability.twoSlotDisplay.primarySlot;
            return (
              <article key={room.id} className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <strong>{room.label}</strong><span>{room.floorLabel}</span>
                </div>
                <RoomStatusText status={availability.status} overdue={availability.isConfirmationOverdue} />
                {next && <p>{next.label} - {next.schedule.subjectCode} - {format24To12(next.schedule.startTime)}</p>}
                <button type="button" className="block text-blue-700 font-semibold" onClick={() => {
                  setSelectedBuildingId('computer-studies-department');
                  setSelectedCsdFloor(room.floor);
                  setSelectedRoomId(room.id);
                  requestAnimationFrame(() => document.getElementById('selected-room-details')?.focus());
                }}>View room details</button>
              </article>
            );
          })}
        </div>
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500">
                <th className="py-2.5 px-4">Classroom</th>
                <th className="py-2.5 px-4">Floor</th>
                <th className="py-2.5 px-4">Current Status</th>
                <th className="py-2.5 px-4">Current or Next Schedule</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredDirectoryRooms.map((room) => {
                const av = roomAvailability[room.id];
                const relevant =
                  av.twoSlotDisplay.primarySlot?.schedule ?? null;
                return (
                  <tr key={room.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {room.label}
                      {(room.id === 'csd-2f-cl3-north' ||
                        room.id === 'csd-2f-cl3-center') && (
                        <span className="ml-1.5 text-[11px] font-normal text-slate-500">
                          ({room.id === 'csd-2f-cl3-north' ? 'North Wing' : 'Central Wing'})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">{room.floorLabel}</td>
                    <td className="py-2.5 px-4">
                      <RoomStatusText
                        status={av.status}
                        overdue={av.isConfirmationOverdue}
                      />
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {relevant ? (
                        <span>
                          <strong className="text-slate-800">{relevant.subjectCode}</strong> ·{' '}
                          {relevant.block} ({format24To12(relevant.startTime)})
                        </span>
                      ) : (
                        <span className="text-slate-400">
                          No upcoming classes scheduled for this room today.
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBuildingId('computer-studies-department');
                          setSelectedCsdFloor(room.floor);
                          setSelectedRoomId(room.id);
                          requestAnimationFrame(() => document.getElementById('selected-room-details')?.focus());
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                      >
                        Inspect on Plan
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      </MobileDisclosure>}
    </div>
  );
};
