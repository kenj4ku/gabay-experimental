import React from 'react';
import {
  ArrowLeft,
  Building2,
  Layers,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import type { Building, BuildingId } from '../types/campus';
import { CONFIRMED_TWO_FLOOR_BUILDING_IDS, BUILDING_BY_ID } from '../data/buildings';

interface BuildingInfoPanelProps {
  building: Building | null;
  onViewBuilding: (buildingId: BuildingId) => void;
  onGetDirections: (buildingId: BuildingId) => void;
  onClearSelection: () => void;
  onSelectBuilding: (buildingId: BuildingId) => void;
  onOpenDirectionsMode: () => void;
}

export const BuildingInfoPanel: React.FC<BuildingInfoPanelProps> = ({
  building,
  onViewBuilding,
  onGetDirections,
  onClearSelection,
  onSelectBuilding,
  onOpenDirectionsMode,
}) => {
  if (!building) {
    return (
      <div className="p-5 space-y-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Campus Overview · 16 Mapped Facilities
          </p>
          <h2 className="font-display text-lg font-semibold text-slate-900 mt-1">
            Select a Campus Building
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed mt-2">
            Click any building on the illustrated map or choose from the directory to inspect verified building information, open switchable floor plans, or plan walking directions.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-200 space-y-3">
          <h3 className="text-xs font-semibold text-slate-900">
            Confirmed Two-Floor Buildings
          </h3>
          <p className="text-xs text-slate-500">
            Separate First Floor and Second Floor views are prepared for these 4 buildings:
          </p>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {CONFIRMED_TWO_FLOOR_BUILDING_IDS.map((id) => {
              const b = BUILDING_BY_ID[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectBuilding(id)}
                  className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 bg-white hover:bg-slate-50 transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-xs border border-black/15 shrink-0"
                      style={{ backgroundColor: b.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-slate-800 truncate">
                      {b.name}
                    </span>
                  </span>
                  <span className="text-xs font-mono text-slate-500 shrink-0 tabular-nums">
                    2F
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onOpenDirectionsMode}
            className="w-full px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            Plan Pedestrian Walking Route
          </button>
        </div>
      </div>
    );
  }

  const hasTwoFloors = building.confirmedFloors === 2;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className="w-4 h-4 mt-1 rounded-sm border border-black/20 shrink-0"
              style={{ backgroundColor: building.color }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                {building.category}
                {hasTwoFloors ? ' · 2 Confirmed Floors' : ''}
              </p>
              <h2 className="font-display text-lg font-semibold text-slate-900 mt-0.5 leading-snug">
                {building.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearSelection}
            aria-label="Clear selection and return to campus overview"
            title="Clear selection"
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Actions: View Building & Get Directions */}
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => onViewBuilding(building.id)}
            className="px-3.5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            View Building
          </button>
          <button
            type="button"
            onClick={() => onGetDirections(building.id)}
            className="px-3.5 py-2.5 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5 shrink-0 text-blue-700" aria-hidden="true" />
            Get Directions
          </button>
        </div>
      </div>

      {/* Building Details */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        <section aria-label="Verified building information" className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-900">
            Verified Summary
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            {building.descriptionNote}
          </p>
        </section>

        <section aria-label="Building specifications" className="pt-4 border-t border-slate-200">
          <dl className="divide-y divide-slate-100 text-sm">
            <div className="py-2.5 flex items-baseline justify-between gap-4">
              <dt className="text-xs text-slate-500">Map Legend Key</dt>
              <dd className="text-xs font-medium text-slate-800 text-right">
                {building.legendLabel}
              </dd>
            </div>
            <div className="py-2.5 flex items-baseline justify-between gap-4">
              <dt className="text-xs text-slate-500">Number of Floors</dt>
              <dd className="text-xs font-medium text-slate-900 text-right tabular-nums">
                {hasTwoFloors ? (
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                    2 Floors (First &amp; Second)
                  </span>
                ) : (
                  <span className="text-slate-500">Not yet confirmed</span>
                )}
              </dd>
            </div>
            {building.locationCountOnMap && (
              <div className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-xs text-slate-500">Mapped Locations</dt>
                <dd className="text-xs font-medium text-slate-900 text-right tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    {building.locationCountOnMap} sites on map
                  </span>
                </dd>
              </div>
            )}
          </dl>
        </section>

        <section aria-label="Available building functions" className="pt-4 border-t border-slate-200 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-900">
            Available Functions
          </h3>
          <ul className="space-y-2 text-sm text-slate-700">
            {building.availableFunctions.map((fn) => (
              <li key={fn} className="flex items-start gap-2">
                <span className="text-slate-400 select-none" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs leading-relaxed">{fn}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Bottom Return to Campus View Control */}
      <div className="p-4 border-t border-slate-200 bg-slate-50 shrink-0">
        <button
          type="button"
          onClick={onClearSelection}
          className="w-full px-3.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Clear Selection &amp; Return to Campus View
        </button>
      </div>
    </div>
  );
};
