import React, { useMemo, useRef, useState } from 'react';
import {
  Compass,
  Footprints,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { BuildingId, WalkingRoute } from '../types/campus';
import { BUILDING_BY_ID } from '../data/buildings';
import {
  BUILDING_GEOMETRY_LIST,
  CAMPUS_BASE_GEOMETRY,
} from '../data/mapGeometry';
import {
  LOCATION_ACCESS_NODE,
  PEDESTRIAN_EDGES,
  PEDESTRIAN_NODES,
} from '../data/walkingPaths';

interface InteractiveCampusMapProps {
  selectedBuildingId: BuildingId | null;
  onSelectBuilding: (buildingId: BuildingId) => void;
  onClearSelection: () => void;
  activeRoute: WalkingRoute | null;
  onClearRoute: () => void;
  showPedestrianOverlay: boolean;
  onTogglePedestrianOverlay: () => void;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (nextZoom: number) => void;
  onPanChange: (nextPan: { x: number; y: number }) => void;
  onResetView: () => void;
}

const NODE_BY_ID = Object.fromEntries(PEDESTRIAN_NODES.map((n) => [n.id, n]));

export const InteractiveCampusMap: React.FC<InteractiveCampusMapProps> = ({
  selectedBuildingId,
  onSelectBuilding,
  onClearSelection,
  activeRoute,
  onClearRoute,
  showPedestrianOverlay,
  onTogglePedestrianOverlay,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onResetView,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredBuildingId, setHoveredBuildingId] = useState<BuildingId | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    moved: false,
  });

  const routePathD = useMemo(() => {
    if (!activeRoute || activeRoute.coordinates.length < 2) return '';
    return activeRoute.coordinates
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
      .join(' ');
  }, [activeRoute]);

  const startCoord = useMemo(() => {
    if (!activeRoute) return null;
    const nodeId = LOCATION_ACCESS_NODE[activeRoute.fromId];
    return NODE_BY_ID[nodeId] ?? activeRoute.coordinates[0] ?? null;
  }, [activeRoute]);

  const endCoord = useMemo(() => {
    if (!activeRoute) return null;
    const nodeId = LOCATION_ACCESS_NODE[activeRoute.toId];
    return (
      NODE_BY_ID[nodeId] ??
      activeRoute.coordinates[activeRoute.coordinates.length - 1] ??
      null
    );
  }, [activeRoute]);

  const hoveredBuilding = hoveredBuildingId ? BUILDING_BY_ID[hoveredBuildingId] : null;
  const selectedBuilding = selectedBuildingId ? BUILDING_BY_ID[selectedBuildingId] : null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) > 5) {
      drag.moved = true;
      setIsDragging(true);
      try {
        containerRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }
    if (drag.moved) {
      onPanChange({
        x: drag.originPanX + dx,
        y: drag.originPanY + dy,
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    drag.active = false;
    setIsDragging(false);
    if (drag.moved) {
      try {
        containerRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.16 : -0.16;
    const next = Math.min(3, Math.max(0.7, Number((zoom + delta).toFixed(2))));
    onZoomChange(next);
  };

  const handleBuildingClick = (buildingId: BuildingId) => {
    if (dragStateRef.current.moved) return;
    onSelectBuilding(buildingId);
  };

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="relative w-full h-full bg-[#DCF4FC] overflow-hidden select-none">
      {/* Subtle architectural map grid background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(15, 23, 42, 0.08) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Active Route Top Status Strip */}
      {activeRoute && (
        <div className="absolute top-3 left-3 right-16 z-20 max-w-xl bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3.5 py-2.5 shadow-sm flex flex-wrap items-center gap-2 break-words">
          <div className="flex items-center gap-2 min-w-0">
            <Footprints className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
            <div className="text-xs leading-snug min-w-0">
              <span className="font-semibold text-slate-900">
                {activeRoute.fromId === 'campus-entrance'
                  ? 'Campus Entrance'
                  : BUILDING_BY_ID[activeRoute.fromId].name}
              </span>
              <span className="mx-1.5 text-slate-400" aria-hidden="true">
                →
              </span>
              <span className="font-semibold text-blue-800">
                {BUILDING_BY_ID[activeRoute.toId].name}
              </span>
              <span className="text-slate-500 ml-2 whitespace-nowrap">
                · {activeRoute.steps.length} corridor{' '}
                {activeRoute.steps.length === 1 ? 'segment' : 'segments'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearRoute}
            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Clear Route
          </button>
        </div>
      )}

      {/* Selected Building Quick Floating Indicator (when no route banner overlaps) */}
      {!activeRoute && selectedBuilding && (
        <div className="absolute top-3 left-3 z-20 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3.5 py-2 shadow-sm flex items-center gap-2.5 max-w-[calc(100%-5rem)]">
          <span
            className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
            style={{ backgroundColor: selectedBuilding.color }}
            aria-hidden="true"
          />
          <span className="text-xs font-semibold text-slate-900 truncate">
            {selectedBuilding.name}
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Clear building selection"
            className="ml-1 p-1 text-slate-400 hover:text-slate-700 rounded transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top-Right Map Controls (Zoom In, Zoom Out, Reset View, Pedestrian Overlay Toggle) */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-2">
        <div
          role="group"
          aria-label="Map zoom controls"
          className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg shadow-sm flex flex-col overflow-hidden"
        >
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(3, Number((zoom + 0.25).toFixed(2))))}
            aria-label="Zoom in"
            title="Zoom in"
            className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors border-b border-slate-200 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
          >
            <Plus className="w-4 h-4" />
          </button>
          <div className="py-1 text-center text-[10px] font-mono font-medium text-slate-500 bg-slate-50 border-b border-slate-200 tabular-nums">
            {zoomPercent}%
          </div>
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.7, Number((zoom - 0.25).toFixed(2))))}
            aria-label="Zoom out"
            title="Zoom out"
            className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors border-b border-slate-200 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onResetView}
            aria-label="Reset zoom and center map"
            title="Reset campus map view"
            className="w-10 h-10 flex items-center justify-center text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={onTogglePedestrianOverlay}
          aria-pressed={showPedestrianOverlay}
          title="Toggle illustrative pedestrian pathway overlay"
          className={`w-10 h-10 rounded-lg border shadow-sm flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
            showPedestrianOverlay
              ? 'bg-blue-700 border-blue-800 text-white'
              : 'bg-white/95 border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Footprints className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom-Left Orientation & Quick Clear Controls */}
      <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2">
        <div className="bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-sm flex items-center gap-1.5 text-xs text-slate-600">
          <Compass className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span className="font-medium">N ↑</span>
        </div>

        {(selectedBuildingId || activeRoute || zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
          <button
            type="button"
            onClick={onResetView}
            className="bg-white/95 backdrop-blur-sm border border-slate-200 hover:bg-slate-100 rounded-lg px-3 py-1.5 shadow-sm inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            Reset View
          </button>
        )}
      </div>

      {/* Hover Tooltip */}
      {hoveredBuilding && !isDragging && (
        <div className="hidden md:flex absolute bottom-3 right-3 z-20 pointer-events-none bg-slate-900/95 text-white rounded-lg px-3 py-2 shadow-md items-center gap-2.5 max-w-xs">
          <span
            className="w-3 h-3 rounded-xs shrink-0 border border-white/25"
            style={{ backgroundColor: hoveredBuilding.color }}
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">{hoveredBuilding.name}</p>
            <p className="text-[11px] text-slate-300 truncate">
              {hoveredBuilding.category}
              {hoveredBuilding.confirmedFloors ? ` · ${hoveredBuilding.confirmedFloors} Floors` : ''}
            </p>
          </div>
        </div>
      )}

      {/* Pan & Zoom Interactive SVG Canvas */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`w-full h-full flex items-center justify-center touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="w-full h-full flex items-center justify-center p-4 lg:p-6"
        >
          <svg
            viewBox={`0 0 ${CAMPUS_BASE_GEOMETRY.viewBox.width} ${CAMPUS_BASE_GEOMETRY.viewBox.height}`}
            className="w-full h-full max-w-[540px] max-h-full drop-shadow-sm"
            role="group"
            aria-label="GABAY Illustrated Campus Map showing 16 buildings, road network, and pedestrian pathways"
          >
            <defs>
              <filter id="selected-building-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.35" />
              </filter>
            </defs>

            {/* Layer 1: Campus Roads Base (ordinary campus road network) */}
            <g aria-label="Campus road network">
              {CAMPUS_BASE_GEOMETRY.roadPolygons.map((d, i) => (
                <path
                  key={`road-${i}`}
                  d={d}
                  fill="#C8C4C0"
                  stroke="#B3AEA9"
                  strokeWidth="0.75"
                />
              ))}
            </g>

            {/* Layer 2: Campus Grass Grounds */}
            <g aria-label="Campus grass areas">
              {CAMPUS_BASE_GEOMETRY.grassZones.map((d, i) => (
                <path key={`grass-${i}`} d={d} fill="#2E892C" />
              ))}
            </g>

            {/* Layer 3: Unlabeled Reference Structures (kept neutral and non-clickable) */}
            <g aria-label="Unlabeled reference structure">
              {CAMPUS_BASE_GEOMETRY.unlabeledStructures.map((item) => (
                <path
                  key={item.id}
                  d={item.path}
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth="0.8"
                >
                  <title>{item.note}</title>
                </path>
              ))}
            </g>

            {/* Layer 4: illustrative pedestrian pathway Overlay (distinct from roads) */}
            {showPedestrianOverlay && (
              <g aria-label="illustrative pedestrian pathways" className="pointer-events-none">
                {PEDESTRIAN_EDGES.map((edge) => {
                  const fromNode = NODE_BY_ID[edge.from];
                  const toNode = NODE_BY_ID[edge.to];
                  if (!fromNode || !toNode) return null;
                  return (
                    <line
                      key={edge.id}
                      x1={fromNode.x}
                      y1={fromNode.y}
                      x2={toNode.x}
                      y2={toNode.y}
                      stroke="#0369A1"
                      strokeWidth="1.8"
                      strokeDasharray="4 3"
                      strokeLinecap="round"
                      opacity={activeRoute ? 0.35 : 0.78}
                    />
                  );
                })}
                {PEDESTRIAN_NODES.map((node) => (
                  <circle
                    key={node.id}
                    cx={node.x}
                    cy={node.y}
                    r={node.isEntranceNode ? 3 : 1.7}
                    fill="#0369A1"
                    opacity={activeRoute ? 0.3 : 0.75}
                  />
                ))}
              </g>
            )}

            {/* Layer 5: 16 Interactive Building Regions */}
            <g aria-label="Campus buildings">
              {BUILDING_GEOMETRY_LIST.map((geom) => {
                const bldg = BUILDING_BY_ID[geom.buildingId];
                const isSelected = selectedBuildingId === geom.buildingId;
                const isHovered = hoveredBuildingId === geom.buildingId;
                const isRouteDestination = activeRoute?.toId === geom.buildingId;
                const isRouteOrigin = activeRoute?.fromId === geom.buildingId;
                const dimOthers =
                  (selectedBuildingId !== null && !isSelected) ||
                  (activeRoute !== null && !isRouteDestination && !isRouteOrigin);

                return (
                  <g
                    key={geom.buildingId}
                    role="button"
                    tabIndex={0}
                    aria-label={`${bldg.name}, ${bldg.category}${
                      bldg.confirmedFloors ? `, ${bldg.confirmedFloors} floors` : ''
                    }`}
                    aria-pressed={isSelected}
                    onClick={() => handleBuildingClick(geom.buildingId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectBuilding(geom.buildingId);
                      }
                    }}
                    onMouseEnter={() => setHoveredBuildingId(geom.buildingId)}
                    onMouseLeave={() => setHoveredBuildingId(null)}
                    className="cursor-pointer group"
                    filter={isSelected || isRouteDestination ? 'url(#selected-building-glow)' : undefined}
                    opacity={dimOthers && !isHovered ? 0.72 : 1}
                    style={{ transition: 'opacity 150ms ease' }}
                  >
                    {/* Selection outer halo */}
                    {(isSelected || isRouteDestination) &&
                      geom.paths.map((d, idx) => (
                        <path
                          key={`halo-${idx}`}
                          d={d}
                          fill="none"
                          stroke="#0F172A"
                          strokeWidth="4.5"
                          strokeLinejoin="round"
                          fillRule="evenodd"
                        />
                      ))}

                    {/* Building fill polygon(s) */}
                    {geom.paths.map((d, idx) => (
                      <path
                        key={`shape-${idx}`}
                        className="group-focus-visible:[stroke:#0f172a] group-focus-visible:[stroke-width:3]"
                        d={d}
                        fill={bldg.color}
                        fillRule="evenodd"
                        stroke={
                          isSelected || isRouteDestination
                            ? '#FFFFFF'
                            : isHovered
                              ? '#0F172A'
                              : 'rgba(15, 23, 42, 0.25)'
                        }
                        strokeWidth={isSelected || isRouteDestination ? 1.8 : isHovered ? 1.4 : 0.7}
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Subtle Salceda horizontal breezeway detail matching reference map */}
                    {geom.buildingId === 'salceda-building' && (
                      <g className="pointer-events-none" opacity="0.65">
                        <line x1="248" y1="360" x2="276" y2="361" stroke="#C8C4C0" strokeWidth="2.5" />
                        <line x1="304" y1="362" x2="331" y2="363" stroke="#C8C4C0" strokeWidth="2.5" />
                      </g>
                    )}

                    {/* Short building code label for clear cartographic legibility */}
                    <text
                      x={geom.labelPoint.x}
                      y={geom.labelPoint.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={geom.buildingId === 'lounge' || geom.buildingId === 'center-for-student-services' ? '5.5' : '7'}
                      fontWeight="700"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      fill={
                        geom.buildingId === 'rdepo' ||
                        geom.buildingId === 'nursing-department' ||
                        geom.buildingId === 'canteen'
                          ? '#FFFFFF'
                          : '#0F172A'
                      }
                      className="pointer-events-none"
                      opacity={isSelected || isHovered || zoom >= 1.25 ? 0.95 : 0.78}
                    >
                      {geom.shortCode}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Layer 6: Southern Campus Entrance Indicator */}
            <g className="pointer-events-none">
              <circle
                cx={CAMPUS_BASE_GEOMETRY.entrancePoint.x}
                cy={CAMPUS_BASE_GEOMETRY.entrancePoint.y}
                r="4"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="1.5"
              />
              <text
                x={CAMPUS_BASE_GEOMETRY.entrancePoint.x}
                y={CAMPUS_BASE_GEOMETRY.entrancePoint.y + 13}
                textAnchor="middle"
                fontSize="7"
                fontWeight="600"
                fill="#334155"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                SOUTH ENTRY
              </text>
            </g>

            {/* Layer 7: Highlighted Walking Route Overlay */}
            {activeRoute && routePathD && (
              <g aria-label="Highlighted walking route" className="pointer-events-none">
                {/* High-contrast dark casing so route separates sharply from gray roads */}
                <path
                  d={routePathD}
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Vivid blue inner route body */}
                <path
                  d={routePathD}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Animated directional white dashes */}
                <path
                  d={routePathD}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.8"
                  strokeDasharray="6 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="walking-route-dash"
                />

                {/* Dotted connector from destination access node to destination building center */}
                {endCoord && (
                  <line
                    x1={endCoord.x}
                    y1={endCoord.y}
                    x2={
                      BUILDING_GEOMETRY_LIST.find((g) => g.buildingId === activeRoute.toId)
                        ?.labelPoint.x ?? endCoord.x
                    }
                    y2={
                      BUILDING_GEOMETRY_LIST.find((g) => g.buildingId === activeRoute.toId)
                        ?.labelPoint.y ?? endCoord.y
                    }
                    stroke="#0F172A"
                    strokeWidth="1.5"
                    strokeDasharray="2.5 2.5"
                  />
                )}

                {/* Start Marker (A) */}
                {startCoord && (
                  <g transform={`translate(${startCoord.x}, ${startCoord.y})`}>
                    <circle r="8.5" fill="#059669" stroke="#FFFFFF" strokeWidth="2" />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#FFFFFF"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      A
                    </text>
                  </g>
                )}

                {/* Destination Marker (B) */}
                {endCoord && (
                  <g transform={`translate(${endCoord.x}, ${endCoord.y})`}>
                    <circle r="9.5" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2" />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="9"
                      fontWeight="700"
                      fill="#FFFFFF"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      B
                    </text>
                  </g>
                )}
              </g>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
