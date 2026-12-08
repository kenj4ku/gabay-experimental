import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Footprints,
  Info,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { CAMPUS_MAP_IMAGE, CAMPUS_MAP_SIZE } from '../data/campusData';
import { findShortestWalkingRoute } from '../data/walkingGraph';
import { InteractiveSvgViewport } from './InteractiveSvgViewport';

const EXCLUDED_WALKING_ENTRY_IDS = new Set([
  'sidewalk-shed',
  'elevated-sidewalk',
]);

const WALKING_OPTION_CONFIG: Record<string, { label: string; order: number }> = {
  'administration-building': { label: 'ADMINISTRATION BUILDING', order: 1 },
  'audio-visual-room': { label: 'AUDIO VISUAL ROOM', order: 2 },
  'automotive-building': { label: 'AUTOMOTIVE BUILDING', order: 3 },
  canteen: { label: 'CANTEEN', order: 4 },
  'center-for-student-services': { label: 'CENTER FOR STUDENT SERVICES', order: 5 },
  'computer-studies-department': { label: 'COMPUTER STUDIES DEPARTMENT', order: 6 },
  dormstel: { label: 'DORMITEL', order: 7 },
  'entrepreneurship-bldg': { label: 'ENTREPRENEURSHIP BLDG', order: 8 },
  'entrep-stalls': { label: 'ENTREP STALLS', order: 9 },
  'food-technology-laboratories': { label: 'FOOD TECHNOLOGY LABORATORIES', order: 10 },
  'guard-house': { label: 'GUARD HOUSE', order: 11 },
  gymnasium: { label: 'GYMNASIUM', order: 12 },
  lounge: { label: 'LOUNGE', order: 13 },
  'nursing-department': { label: 'NURSING DEPARTMENT', order: 14 },
  'physical-development-office': { label: 'PHYSICAL DEVELOPMENT MANAGEMENT OFFICE', order: 15 },
  registrar: { label: 'REGISTRAR', order: 16 },
  'research-and-development-office': {
    label: 'RESEARCH AND DEVELOPMENT EXTENSION PRODUCTION OFFICE',
    order: 17,
  },
  'salceda-building': { label: 'SALCEDA BUILDING', order: 18 },
  'technology-bldg': { label: 'TECHNOLOGY BUILDING', order: 19 },
};

function getWalkingOptionLabel(id: string, fallbackFullName: string): string {
  return WALKING_OPTION_CONFIG[id]?.label ?? fallbackFullName;
}

export const WalkingDirectionsModule: React.FC = () => {
  const {
    buildings,
    directionsStartId,
    setDirectionsStartId,
    directionsEndId,
    setDirectionsEndId,
    directionsActive,
    setDirectionsActive,
  } = useGabay();

  const [clickTarget, setClickTarget] = useState<'start' | 'end'>('end');

  const selectableLocations = useMemo(
    () =>
      buildings
        .filter((b) => !EXCLUDED_WALKING_ENTRY_IDS.has(b.id))
        .sort((a, b) => {
          const oa = WALKING_OPTION_CONFIG[a.id]?.order;
          const ob = WALKING_OPTION_CONFIG[b.id]?.order;
          if (oa !== undefined && ob !== undefined) return oa - ob;
          if (oa !== undefined) return -1;
          if (ob !== undefined) return 1;
          return getWalkingOptionLabel(a.id, a.fullName).localeCompare(
            getWalkingOptionLabel(b.id, b.fullName)
          );
        }),
    [buildings]
  );

  const effectiveStartId = EXCLUDED_WALKING_ENTRY_IDS.has(directionsStartId)
    ? selectableLocations[0]?.id ?? ''
    : directionsStartId;

  const effectiveEndId = EXCLUDED_WALKING_ENTRY_IDS.has(directionsEndId)
    ? selectableLocations[1]?.id ?? selectableLocations[0]?.id ?? ''
    : directionsEndId;

  const startEntry = useMemo(
    () => selectableLocations.find((b) => b.id === effectiveStartId) ?? null,
    [selectableLocations, effectiveStartId]
  );
  const endEntry = useMemo(
    () => selectableLocations.find((b) => b.id === effectiveEndId) ?? null,
    [selectableLocations, effectiveEndId]
  );

  const route = useMemo(() => {
    if (!directionsActive || !startEntry || !endEntry) return null;
    const startNodes =
      startEntry.graphNodeIds && startEntry.graphNodeIds.length > 0
        ? startEntry.graphNodeIds
        : startEntry.graphNodeId
          ? [startEntry.graphNodeId]
          : [];
    const endNodes =
      endEntry.graphNodeIds && endEntry.graphNodeIds.length > 0
        ? endEntry.graphNodeIds
        : endEntry.graphNodeId
          ? [endEntry.graphNodeId]
          : [];
    return findShortestWalkingRoute(startNodes, endNodes);
  }, [directionsActive, startEntry, endEntry]);

  const isUnavailable = directionsActive && !route;

  const handleStartNavigation = () => {
    setDirectionsActive(true);
  };

  const handleEndNavigation = () => {
    setDirectionsActive(false);
  };

  const handleSwap = () => {
    setDirectionsStartId(effectiveEndId);
    setDirectionsEndId(effectiveStartId);
  };

  const handleMapSelect = (entryId: string) => {
    if (clickTarget === 'start') {
      setDirectionsStartId(entryId);
    } else {
      setDirectionsEndId(entryId);
    }
  };

  const polylinePoints = useMemo(() => {
    if (!route) return '';
    return route.points.map((p) => `${p.x},${p.y}`).join(' ');
  }, [route]);

  return (
    <div className="space-y-4">
      {/* Route Planner Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Campus Walking Directions
            </h2>
            <p className="text-xs text-slate-500">
              Select your starting point (&ldquo;YOU ARE HERE&rdquo;) and destination, then start navigation to display the shortest route along mapped pedestrian paths. Distances and walking times are estimates.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setClickTarget('start')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                clickTarget === 'start'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Map Click Sets Start
            </button>
            <button
              type="button"
              onClick={() => setClickTarget('end')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                clickTarget === 'end'
                  ? 'bg-white text-orange-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Map Click Sets Destination
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-blue-700 mb-1">
              Starting Point (YOU ARE HERE)
            </label>
            <select
              value={effectiveStartId}
              onChange={(e) => setDirectionsStartId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            >
              {selectableLocations.map((b) => (
                <option key={b.id} value={b.id}>
                  {getWalkingOptionLabel(b.id, b.fullName)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap start and destination"
              className="inline-flex items-center justify-center w-10 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-orange-700 mb-1">
              Destination
            </label>
            <select
              value={effectiveEndId}
              onChange={(e) => setDirectionsEndId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
            >
              {selectableLocations.map((b) => (
                <option key={b.id} value={b.id}>
                  {getWalkingOptionLabel(b.id, b.fullName)}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            {!directionsActive ? (
              <button
                type="button"
                onClick={handleStartNavigation}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5" />
                Start Navigation
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndNavigation}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                End Navigation
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Map + Step-by-Step Instructions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8">
          <InteractiveSvgViewport resetKey={`${effectiveStartId}:${effectiveEndId}:${directionsActive}`}
            viewBox={`0 0 ${CAMPUS_MAP_SIZE} ${CAMPUS_MAP_SIZE}`}
            toolbarExtra={
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <Footprints className="w-4 h-4 text-orange-600" />
                  {directionsActive
                    ? route
                      ? 'Active Walking Navigation'
                      : 'Directions Unavailable'
                    : 'Bicol University Polangui Campus Map'}
                </span>
                {directionsActive && route && (
                  <span className="tabular-nums text-slate-500">
                    · ~{route.estimatedMeters} m ({route.estimatedMinutes} min walk)
                  </span>
                )}
              </div>
            }
          >
            <image
              href={CAMPUS_MAP_IMAGE}
              x={0}
              y={0}
              width={CAMPUS_MAP_SIZE}
              height={CAMPUS_MAP_SIZE}
            />

            {/* Clickable location footprints (visually invisible unless navigation is active with a valid route) */}
            {selectableLocations.map((entry) => {
              const showHighlights = directionsActive && Boolean(route);
              const isStart = showHighlights && entry.id === effectiveStartId;
              const isEnd = showHighlights && entry.id === effectiveEndId;
              const fill = isStart
                ? 'rgba(37, 99, 235, 0.35)'
                : isEnd
                  ? 'rgba(234, 88, 12, 0.35)'
                  : 'rgba(255, 255, 255, 0.01)';
              const stroke = isStart
                ? '#1d4ed8'
                : isEnd
                  ? '#c2410c'
                  : 'transparent';

              return (
                <g
                  key={entry.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMapSelect(entry.id);
                  }}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${clickTarget === 'start' ? 'starting point' : 'destination'}: ${entry.fullName}`}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault(); handleMapSelect(entry.id);
                    }
                  }}
                >
                  <title>{entry.fullName}</title>
                  {entry.shapes.map((shape, idx) =>
                    shape.type === 'rect' ? (
                      <rect
                        key={idx}
                        x={shape.x}
                        y={shape.y}
                        width={shape.width}
                        height={shape.height}
                        rx={4}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isStart || isEnd ? 4 : 0}
                      />
                    ) : (
                      <polygon
                        key={idx}
                        points={shape.points}
                        fill={fill}
                        stroke={stroke}
                        strokeWidth={isStart || isEnd ? 4 : 0}
                        strokeLinejoin="round"
                      />
                    )
                  )}
                </g>
              );
            })}

            {/* Route Overlay — rendered ONLY while navigation is active and a mapped route exists */}
            {directionsActive && route && route.points.length > 1 && (
              <g style={{ pointerEvents: 'none' }}>
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth={11}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={polylinePoints}
                  fill="none"
                  stroke="#ea580c"
                  strokeWidth={6}
                  strokeDasharray="12 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Start Marker ("YOU ARE HERE") */}
            {directionsActive && route && route.points.length > 0 && (
              <g style={{ pointerEvents: 'none' }}>
                <circle
                  cx={route.points[0].x}
                  cy={route.points[0].y}
                  r={12}
                  fill="#2563eb"
                  stroke="#ffffff"
                  strokeWidth={3.5}
                />
                <rect
                  x={route.points[0].x - 54}
                  y={route.points[0].y - 38}
                  width={108}
                  height={22}
                  rx={6}
                  fill="#1d4ed8"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                <text
                  x={route.points[0].x}
                  y={route.points[0].y - 23}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="Arial, Helvetica, sans-serif"
                >
                  YOU ARE HERE
                </text>
              </g>
            )}

            {/* Destination Marker */}
            {directionsActive && route && route.points.length > 0 && (
              <g style={{ pointerEvents: 'none' }}>
                {(() => {
                  const endPt = route.points[route.points.length - 1];
                  const destLabel = endEntry?.mapLabel || endEntry?.fullName || 'DESTINATION';
                  const shortLabel =
                    destLabel.length > 18 ? `${destLabel.slice(0, 16)}...` : destLabel;
                  const bw = Math.max(76, shortLabel.length * 7.2 + 16);
                  return (
                    <>
                      <circle
                        cx={endPt.x}
                        cy={endPt.y}
                        r={12}
                        fill="#ea580c"
                        stroke="#ffffff"
                        strokeWidth={3.5}
                      />
                      <rect
                        x={endPt.x - bw / 2}
                        y={endPt.y + 16}
                        width={bw}
                        height={22}
                        rx={6}
                        fill="#c2410c"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                      />
                      <text
                        x={endPt.x}
                        y={endPt.y + 31}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="Arial, Helvetica, sans-serif"
                      >
                        {shortLabel}
                      </text>
                    </>
                  );
                })()}
              </g>
            )}
          </InteractiveSvgViewport>
        </div>

        {/* Step-by-step Directions Panel */}
        <div className="xl:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70">
              <h3 className="text-sm font-bold text-slate-900">
                Step-by-Step Walking Guide
              </h3>
              {directionsActive && route ? (
                <div className="flex items-center gap-2 text-xs text-slate-600 mt-1 tabular-nums">
                  <span>Est. {route.estimatedMeters} meters</span>
                  <span aria-hidden="true">·</span>
                  <span>Est. {route.estimatedMinutes} min walk</span>
                </div>
              ) : isUnavailable ? (
                <p className="text-xs text-orange-700 font-medium mt-1">
                  Walking directions are unavailable for the selected start or destination.
                </p>
              ) : (
                <p className="text-xs text-slate-500 mt-1">
                  Click &ldquo;Start Navigation&rdquo; to display the walking route on the campus map.
                </p>
              )}
            </div>

            {directionsActive && route ? (
              <ol className="divide-y divide-slate-100">
                {route.steps.map((step, i) => {
                  const isFirst = i === 0;
                  const isLast = i === route.steps.length - 1;
                  return (
                    <li key={i} className="px-5 py-3 flex items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold shrink-0 tabular-nums ${
                          isFirst
                            ? 'bg-blue-600 text-white'
                            : isLast
                              ? 'bg-orange-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isFirst ? 'S' : isLast ? 'D' : i}
                      </span>
                      <span className="text-xs text-slate-700 leading-relaxed">{step}</span>
                    </li>
                  );
                })}
              </ol>
            ) : isUnavailable ? (
              <div className="p-6 text-center space-y-2.5">
                <AlertCircle className="w-7 h-7 text-orange-600 mx-auto" />
                <p className="text-xs font-bold text-slate-900">
                  Directions Currently Unavailable
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  The mapped campus walking route guide does not establish a connected pedestrian path or access point for{' '}
                  {startEntry && (!startEntry.graphNodeIds || startEntry.graphNodeIds.length === 0)
                    ? startEntry.fullName
                    : endEntry?.fullName ?? 'this location'}
                  . Please choose another mapped starting point or destination.
                </p>
              </div>
            ) : (
              <div className="p-6 text-center space-y-2.5">
                <MapPin className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  No route is currently displayed. Select your starting point and destination above, then press{' '}
                  <strong className="text-slate-800">Start Navigation</strong>.
                </p>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">Mapped Pedestrian Paths</p>
              <p className="mt-0.5 leading-relaxed">
                Routes use mapped pedestrian paths and building entrances. Distances and walking times are estimates, not field-validated measurements. Multi-entrance buildings automatically use the entrance yielding the shortest valid path, and routes clear automatically when navigation ends.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
