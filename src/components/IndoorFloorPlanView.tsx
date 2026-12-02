import React, { useId, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Layers,
  Map as MapIcon,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { Building, BuildingId, FloorLevel, RoomRegionSlot } from '../types/campus';
import { FLOOR_PLANS } from '../data/floorPlans';
import { findRoomForRegion } from '../data/rooms';

interface IndoorFloorPlanViewProps {
  building: Building;
  activeFloor: FloorLevel;
  onSelectFloor: (floor: FloorLevel) => void;
  onReturnToBuildingInfo: () => void;
  onReturnToCampusMap: () => void;
  onSwitchBuilding?: (buildingId: BuildingId) => void;
}

export const IndoorFloorPlanView: React.FC<IndoorFloorPlanViewProps> = ({
  building,
  activeFloor,
  onSelectFloor,
  onReturnToBuildingInfo,
  onReturnToCampusMap,
}) => {
  const roomDetailsId = useId();
  const floorPlan = FLOOR_PLANS[building.id];
  const [selectedRoomSlotId, setSelectedRoomSlotId] = useState<string | null>(null);

  const currentFloorData = floorPlan ? floorPlan.floors[activeFloor] : null;
  const selectedSlot: RoomRegionSlot | null =
    currentFloorData?.roomSlots.find((s) => s.id === selectedRoomSlotId) ?? null;
  const selectedRoom = selectedSlot ? findRoomForRegion(selectedSlot) : undefined;

  const handleFloorChange = (nextFloor: FloorLevel) => {
    setSelectedRoomSlotId(null);
    onSelectFloor(nextFloor);
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-50 overflow-hidden">
      {/* Indoor View Header */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onReturnToBuildingInfo}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Return to Building Info
          </button>

          <div className="min-w-0 flex items-center gap-2.5">
            <span
              className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
              style={{ backgroundColor: building.color }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="font-display text-sm lg:text-base font-semibold text-slate-900 truncate">
                {building.name}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {floorPlan
                  ? `Indoor Floor Navigation · ${currentFloorData?.label} Selected`
                  : 'Building Interior View'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {floorPlan && (
            <div
              role="group"
              aria-label="Select building floor"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {([1, 2] as FloorLevel[]).map((lvl) => {
                const active = activeFloor === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleFloorChange(lvl)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl === 1 ? 'First Floor' : 'Second Floor'}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onReturnToCampusMap}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Campus Map
          </button>
        </div>
      </div>

      {/* Main Floor Plan Area */}
      {!floorPlan || !currentFloorData ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="w-4 h-4 rounded-sm border border-black/15 shrink-0"
                style={{ backgroundColor: building.color }}
              />
              <h3 className="font-display text-base font-semibold text-slate-900">
                {building.name}
              </h3>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Floor count and interior floor plan layouts have not yet been confirmed for this building. Verified room regions will appear here once official floor plan data is provided.
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onReturnToBuildingInfo}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Return to Building Information
              </button>
              <button
                type="button"
                onClick={onReturnToCampusMap}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Return to Campus Map
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Interactive SVG Floor Plan Canvas */}
          <div className="flex-1 min-h-0 flex flex-col p-4 lg:p-6 overflow-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Layers className="w-4 h-4 text-blue-700" aria-hidden="true" />
                <span className="font-semibold text-slate-900">
                  {currentFloorData.label}
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  ·
                </span>
                <span>
                  {currentFloorData.roomSlots.length} clickable room region slots prepared
                </span>
              </div>
              <span className="text-xs text-slate-500">
                Select any room region to inspect future integration slot
              </span>
            </div>

            <div className="flex-1 min-h-[280px] bg-white border border-slate-200 rounded-xl p-4 lg:p-8 flex items-center justify-center">
              <svg
                viewBox={floorPlan.viewBox}
                className="w-full h-full max-w-[520px] max-h-[420px]"
                role="group"
                aria-label={`${building.name} ${currentFloorData.label} structural floor plan`}
              >
                {/* Building Outer Structural Envelope */}
                <path
                  d={floorPlan.footprintOutlinePath}
                  fill="#F8FAFC"
                  stroke="#334155"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />

                {/* Courtyard (if building has inner open courtyard) */}
                {floorPlan.courtyardPath && (
                  <g>
                    <path
                      d={floorPlan.courtyardPath}
                      fill="#ECFDF5"
                      stroke="#94A3B8"
                      strokeWidth="1.2"
                      strokeDasharray="4 3"
                    />
                    <text
                      x="220"
                      y="258"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#475569"
                      fontFamily="DM Sans, sans-serif"
                    >
                      Open Courtyard
                    </text>
                  </g>
                )}

                {/* Independent Clickable Room Region Slots */}
                {currentFloorData.roomSlots.map((slot) => {
                  const isSlotSelected = selectedRoomSlotId === slot.id;
                  const room = findRoomForRegion(slot);
                  return (
                    <g
                      key={slot.id}
                      role="button"
                      tabIndex={0}
                      aria-label={room
                        ? `${slot.slotCode}, ${room.metadata.displayName}, synthetic demonstration`
                        : `${slot.slotCode}, awaiting verified room assignment`}
                      aria-controls={roomDetailsId}
                      aria-pressed={isSlotSelected}
                      onClick={() => setSelectedRoomSlotId(slot.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedRoomSlotId(slot.id);
                        }
                      }}
                      className="cursor-pointer group"
                    >
                      <path
                        d={slot.svgPath}
                        fill={isSlotSelected ? '#DBEAFE' : '#FFFFFF'}
                        stroke={isSlotSelected ? '#1D4ED8' : '#94A3B8'}
                        strokeWidth={isSlotSelected ? 2.5 : 1.3}
                        strokeDasharray={isSlotSelected ? undefined : '5 3'}
                        className="transition-colors duration-150 hover:fill-blue-50 group-focus-visible:[stroke:#1d4ed8] group-focus-visible:[stroke-width:3] group-focus-visible:[stroke-dasharray:none]"
                      />
                      <text
                        x={slot.labelPoint.x}
                        y={slot.labelPoint.y - 6}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="11"
                        fontWeight="600"
                        fill={isSlotSelected ? '#1E3A8A' : '#334155'}
                        fontFamily="Plus Jakarta Sans, sans-serif"
                        className="pointer-events-none"
                      >
                        {slot.slotCode}
                      </text>
                      <text
                        x={slot.labelPoint.x}
                        y={slot.labelPoint.y + 10}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="9"
                        fill="#64748B"
                        fontFamily="DM Sans, sans-serif"
                        className="pointer-events-none"
                      >
                        {room ? 'Demo room' : 'Room Data Pending'}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <p className="text-xs text-slate-500 mt-3">
              {currentFloorData.circulationNote}
            </p>
          </div>

          {/* Room Region Readiness & Integration Architecture Inspector */}
          <div id={roomDetailsId} className="max-h-[45dvh] lg:max-h-none lg:w-80 shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 p-5 overflow-y-auto space-y-5">
            {selectedRoom && selectedSlot ? (
              <article className="space-y-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {selectedRoom.metadata.displayName}
                </h3>
                <p className="text-xs text-slate-600">
                  This room uses synthetic data. Its schematic placement is illustrative and awaits
                  campus verification.
                </p>
                <dl className="space-y-2 text-xs text-slate-700">
                  <div><dt className="font-semibold">Room ID</dt><dd>{selectedRoom.id}</dd></div>
                  <div><dt className="font-semibold">Building</dt><dd>{building.name}</dd></div>
                  <div><dt className="font-semibold">Floor</dt><dd>{currentFloorData.label}</dd></div>
                  <div>
                    <dt className="font-semibold">Schematic region</dt>
                    <dd>{selectedSlot.slotCode} ({selectedSlot.id})</dd>
                  </div>
                  <div><dt className="font-semibold">Verification</dt><dd>Synthetic demonstration</dd></div>
                  <div><dt className="font-semibold">Schedule</dt><dd>Not configured</dd></div>
                  <div><dt className="font-semibold">Availability</dt><dd>Unknown</dd></div>
                </dl>
              </article>
            ) : selectedSlot ? (
              <div className="space-y-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {building.name} · {currentFloorData.label}
                  </p>
                  <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                    {selectedSlot.slotCode}
                  </h3>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Independent clickable room region prepared for verified room assignments. Actual room labels and interior partition lines will be loaded once confirmed.
                </p>

                <div className="pt-3 border-t border-slate-200 space-y-3 text-xs">
                  <div className="flex items-start gap-2.5 text-slate-700">
                    <CalendarClock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-slate-800">Room Schedule &amp; Availability</p>
                      <p className="text-slate-500 mt-0.5">
                        Awaiting verified room schedule records.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 text-slate-700">
                    <Users className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-slate-800">Faculty Teaching &amp; Verified Location</p>
                      <p className="text-slate-500 mt-0.5">
                        Scheduled teaching assignments and verified live presence will be tracked separately.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Floor Plan Framework
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Switch between <strong>First Floor</strong> and <strong>Second Floor</strong> above without leaving {building.name}. Click any outlined room region to inspect its prepared slot.
                </p>
                <div className="pt-3 border-t border-slate-200 space-y-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Room assignments are pending campus verification. Demonstration rooms are labeled as synthetic.
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Architecture ready for room schedules, faculty directory lookup, and perimeter-only guardhouse QR entry/exit status.
                  </p>
                </div>
              </div>
            )}
            {selectedSlot && (
              <button
                  type="button"
                  onClick={() => setSelectedRoomSlotId(null)}
                  className="w-full px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Clear Region Selection
                </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
