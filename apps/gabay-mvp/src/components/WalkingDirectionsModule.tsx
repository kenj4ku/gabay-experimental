import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Footprints,
  Info,
  MapPin,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import { useGabay } from '../context/GabayContext';
import { CAMPUS_MAP_IMAGE, CAMPUS_MAP_SIZE } from '../data/campusData';
import { findShortestWalkingRoute } from '../data/walkingGraph';
import { InteractiveSvgViewport } from './InteractiveSvgViewport';

export const WalkingDirectionsModule: React.FC = () => {
  const {
    buildings,
    directionsStartId,
    setDirectionsStartId,
    directionsEndId,
    setDirectionsEndId,
  } = useGabay();

  const [clickTarget, setClickTarget] = useState<'start' | 'end'>('end');
  const [routeCleared, setRouteCleared] = useState(false);

  const startEntry = useMemo(
    () => buildings.find((b) => b.id === directionsStartId) ?? null,
    [buildings, directionsStartId]
  );
  const endEntry = useMemo(
    () => buildings.find((b) => b.id === directionsEndId) ?? null,
    [buildings, directionsEndId]
  );

  const route = useMemo(() => {
    if (routeCleared || !startEntry || !endEntry) return null;
    return findShortestWalkingRoute(startEntry.graphNodeId, endEntry.graphNodeId);
  }, [routeCleared, startEntry, endEntry]);

  const handleSwap = () => {
    setRouteCleared(false);
    const prevStart = directionsStartId;
    setDirectionsStartId(directionsEndId);
    setDirectionsEndId(prevStart);
  };

  const handleClear = () => {
    setRouteCleared(true);
  };

  const handleMapSelect = (entryId: string) => {
    setRouteCleared(false);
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
              Manually choose your starting location (&ldquo;YOU ARE HERE&rdquo;) and destination. Routes follow verified campus roads and paved walkways on the 3D map.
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
              value={directionsStartId}
              onChange={(e) => {
                setRouteCleared(false);
                setDirectionsStartId(e.target.value);
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.fullName} {b.mapLabel ? `(${b.mapLabel})` : ''}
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
              value={directionsEndId}
              onChange={(e) => {
                setRouteCleared(false);
                setDirectionsEndId(e.target.value);
              }}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-600"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.fullName} {b.mapLabel ? `(${b.mapLabel})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex gap-2">
            {routeCleared ? (
              <button
                type="button"
                onClick={() => setRouteCleared(false)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <Navigation className="w-3.5 h-3.5" />
                Show Route
              </button>
            ) : (
              <button
                type="button"
                onClick={handleClear}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Route
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Map + Step-by-Step Instructions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8">
          <InteractiveSvgViewport
            viewBox={`0 0 ${CAMPUS_MAP_SIZE} ${CAMPUS_MAP_SIZE}`}
            toolbarExtra={
              <div className="flex items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                  <Footprints className="w-4 h-4 text-orange-600" />
                  Verified Campus Path Overlay
                </span>
                {route && (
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

            {/* Clickable building footprints */}
            {buildings.map((entry) => {
              const isStart = !routeCleared && entry.id === directionsStartId;
              const isEnd = !routeCleared && entry.id === directionsEndId;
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

            {/* Highlighted Walking Route Line */}
            {route && route.points.length > 1 && (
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
            {route && route.points.length > 0 && (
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
            {route && route.points.length > 0 && (
              <g style={{ pointerEvents: 'none' }}>
                {(() => {
                  const endPt = route.points[route.points.length - 1];
                  const destLabel = endEntry?.mapLabel || 'DESTINATION';
                  const bw = Math.max(76, destLabel.length * 7.2 + 16);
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
                        {destLabel}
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
              {route && !routeCleared ? (
                <div className="flex items-center gap-2 text-xs text-slate-600 mt-1 tabular-nums">
                  <span>~{route.estimatedMeters} meters</span>
                  <span aria-hidden="true">·</span>
                  <span>Est. {route.estimatedMinutes} min walk</span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-1">
                  Select a start and destination to generate campus walking steps.
                </p>
              )}
            </div>

            {route && !routeCleared ? (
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
            ) : (
              <div className="p-6 text-center space-y-2">
                <MapPin className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">
                  Route cleared. Choose a starting point and destination above or click any building on the map.
                </p>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800">Manual Position Selection</p>
              <p className="mt-0.5 leading-relaxed">
                GABAY does not use live GPS tracking. Walking routes are computed exclusively along paved campus roads and walkways verified in the 3D campus map.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
