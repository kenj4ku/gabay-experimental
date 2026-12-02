import React, { useState } from 'react';
import {
  ArrowUpDown,
  Footprints,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { BuildingId, StartingLocationId, WalkingRoute } from '../types/campus';
import { BUILDING_BY_ID, CAMPUS_BUILDINGS } from '../data/buildings';

interface DirectionsPanelProps {
  startLocationId: StartingLocationId;
  destinationId: BuildingId | null;
  activeRoute: WalkingRoute | null;
  onChangeStart: (startId: StartingLocationId) => void;
  onChangeDestination: (destId: BuildingId | null) => void;
  onClearRoute: () => void;
  onHighlightBuilding: (buildingId: BuildingId) => void;
}

export const DirectionsPanel: React.FC<DirectionsPanelProps> = ({
  startLocationId,
  destinationId,
  activeRoute,
  onChangeStart,
  onChangeDestination,
  onClearRoute,
  onHighlightBuilding,
}) => {
  const [destQuery, setDestQuery] = useState('');
  const [showDestSuggestions, setShowDestSuggestions] = useState(false);

  const filteredDestinations = CAMPUS_BUILDINGS.filter((b) => {
    const q = destQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      b.name.toLowerCase().includes(q) ||
      b.legendLabel.toLowerCase().includes(q) ||
      b.searchAliases.some((a) => a.toLowerCase().includes(q))
    );
  });

  const handleSelectDestination = (id: BuildingId) => {
    setDestQuery('');
    setShowDestSuggestions(false);
    onChangeDestination(id);
    onHighlightBuilding(id);
  };

  const handleSwapLocations = () => {
    if (!destinationId || startLocationId === 'campus-entrance') return;
    const prevStart = startLocationId;
    onChangeStart(destinationId);
    onChangeDestination(prevStart);
  };

  const selectedDestination = destinationId ? BUILDING_BY_ID[destinationId] : null;
  const sameStartAndEnd = destinationId !== null && startLocationId === destinationId;

  return (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Walking Directions
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Routed strictly along verified pedestrian pathways
            </p>
          </div>
          {(destinationId || activeRoute) && (
            <button
              type="button"
              onClick={onClearRoute}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Clear Route
            </button>
          )}
        </div>

        {/* Manual Starting Location Selector */}
        <div className="space-y-1.5">
          <label
            htmlFor="walking-start-select"
            className="block text-xs font-semibold text-slate-700"
          >
            Starting Location (Manual Selection)
          </label>
          <div className="flex items-center gap-2">
            <select
              id="walking-start-select"
              value={startLocationId}
              onChange={(e) => onChangeStart(e.target.value as StartingLocationId)}
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            >
              <option value="campus-entrance">Campus Entrance (South Access Road)</option>
              {CAMPUS_BUILDINGS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            {destinationId && startLocationId !== 'campus-entrance' && (
              <button
                type="button"
                onClick={handleSwapLocations}
                title="Swap starting location and destination"
                aria-label="Swap starting location and destination"
                className="p-2 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors shrink-0"
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Searchable Destination Building */}
        <div className="space-y-1.5 relative">
          <label
            htmlFor="walking-dest-search"
            className="block text-xs font-semibold text-slate-700"
          >
            Destination Building
          </label>

          {selectedDestination ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
                  style={{ backgroundColor: selectedDestination.color }}
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-blue-950 truncate">
                  {selectedDestination.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onChangeDestination(null);
                  setShowDestSuggestions(true);
                }}
                aria-label="Select another destination"
                className="text-xs font-medium text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Change
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="walking-dest-search"
                type="text"
                value={destQuery}
                onChange={(e) => {
                  setDestQuery(e.target.value);
                  setShowDestSuggestions(true);
                }}
                onFocus={() => setShowDestSuggestions(true)}
                onBlur={() => setTimeout(() => setShowDestSuggestions(false), 150)}
                placeholder="Search destination building..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />

              {showDestSuggestions && (
                <ul className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                  {filteredDestinations.length === 0 ? (
                    <li className="px-3 py-2.5 text-xs text-slate-500">
                      No matching destination building.
                    </li>
                  ) : (
                    filteredDestinations.map((b) => (
                      <li key={b.id}>
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleSelectDestination(b.id)}
                          className="w-full text-left px-3 py-2 flex items-center gap-2.5 hover:bg-slate-50 transition-colors"
                        >
                          <span
                            className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
                            style={{ backgroundColor: b.color }}
                            aria-hidden="true"
                          />
                          <span className="text-sm text-slate-800 truncate">{b.name}</span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Route Output */}
      <div className="flex-1 overflow-y-auto p-5">
        {sameStartAndEnd && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
            Starting location and destination are the same building. Choose a different starting point or select another destination.
          </div>
        )}

        {!destinationId && (
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <p className="font-medium text-slate-800">
              How campus walking routes work
            </p>
            <p>
              Select a starting location above and search for any of the 16 campus buildings as your destination. GABAY highlights the route using only verified pedestrian pathways and distinguishes it from ordinary campus roads.
            </p>
            <p className="text-slate-500">
              No shortcuts across lawns or unverified entrances are assumed.
            </p>
          </div>
        )}

        {activeRoute && !sameStartAndEnd && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600 pb-3 border-b border-slate-200">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                <Footprints className="w-4 h-4 text-blue-700" aria-hidden="true" />
                Verified Pedestrian Route
              </span>
              <span className="tabular-nums text-slate-500">
                {activeRoute.steps.length} {activeRoute.steps.length === 1 ? 'segment' : 'segments'}
              </span>
            </div>

            <ol className="space-y-3">
              {activeRoute.steps.map((step, index) => (
                <li key={`${step.edgeId}-${index}`} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-700 flex items-center justify-center shrink-0 tabular-nums">
                    {index + 1}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-semibold text-slate-900">
                      {step.corridorName}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                      {step.instruction}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="pt-4 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
              <MapPin className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
              <span>
                Start marker (A) and destination marker (B) are highlighted on the campus map.
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Route Actions */}
      {destinationId && (
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onChangeDestination(null);
              setShowDestSuggestions(true);
            }}
            className="flex-1 px-3 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            Select Another Destination
          </button>
          <button
            type="button"
            onClick={onClearRoute}
            className="px-3 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-200/70 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            Clear Route
          </button>
        </div>
      )}
    </div>
  );
};
