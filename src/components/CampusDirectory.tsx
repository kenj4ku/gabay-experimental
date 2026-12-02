import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Layers } from 'lucide-react';
import type { BuildingId } from '../types/campus';
import { CAMPUS_BUILDINGS } from '../data/buildings';
import { CampusSearch } from './CampusSearch';

interface CampusDirectoryProps {
  selectedBuildingId: BuildingId | null;
  onSelectBuilding: (buildingId: BuildingId) => void;
  showPedestrianOverlay: boolean;
  onTogglePedestrianOverlay: () => void;
}

export const CampusDirectory: React.FC<CampusDirectoryProps> = ({
  selectedBuildingId,
  onSelectBuilding,
  showPedestrianOverlay,
  onTogglePedestrianOverlay,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'two-floor'>('all');
  const [legendExpanded, setLegendExpanded] = useState(true);

  const visibleBuildings =
    filterMode === 'two-floor'
      ? CAMPUS_BUILDINGS.filter((b) => b.confirmedFloors === 2)
      : CAMPUS_BUILDINGS;

  return (
    <aside
      aria-label="Campus Building Directory and Map Legend"
      className="flex flex-col h-full bg-white border-r border-slate-200 overflow-hidden"
    >
      {/* Search + Directory Filter */}
      <div className="p-4 border-b border-slate-200 space-y-3 shrink-0">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Campus Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            16 identified buildings · 4 two-floor schematics
          </p>
        </div>

        <CampusSearch onSelectBuilding={onSelectBuilding} />

        <div
          role="group"
          aria-label="Filter buildings"
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Buildings (16)
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('two-floor')}
            className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'two-floor'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2-Floor Plans (4)
          </button>
        </div>
      </div>

      {/* Scrollable Building List + Collapsible Map Legend */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
        <div role="list" aria-label="Campus buildings">
          {visibleBuildings.map((bldg) => {
            const isSelected = selectedBuildingId === bldg.id;
            return (
              <div key={bldg.id} role="listitem">
                <button
                  type="button"
                  onClick={() => onSelectBuilding(bldg.id)}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors duration-150 border-b border-slate-100 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-600 ${
                    isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 mt-0.5 rounded-sm shrink-0 border ${
                      isSelected ? 'border-slate-900 ring-2 ring-blue-600/30' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: bldg.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm leading-snug truncate ${
                          isSelected ? 'font-semibold text-blue-950' : 'font-medium text-slate-800'
                        }`}
                      >
                        {bldg.name}
                      </span>
                      {bldg.confirmedFloors === 2 && (
                        <span
                          title="Two-floor schematic available"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 shrink-0 tabular-nums"
                        >
                          <Layers className="w-3 h-3" aria-hidden="true" />
                          2F
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {bldg.category}
                    </p>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {/* Map Legend Section */}
        <section aria-label="Map Legend" className="p-4 bg-slate-50/70">
          <button
            type="button"
            onClick={() => setLegendExpanded((prev) => !prev)}
            className="w-full flex items-center justify-between text-left py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
          >
            <span>Map Legend &amp; Surface Key</span>
            {legendExpanded ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {legendExpanded && (
            <div className="mt-3 space-y-2.5 text-xs text-slate-700">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-4 h-3 rounded-xs border border-black/15 shrink-0"
                  style={{ backgroundColor: '#2E892C' }}
                />
                <span>Grass &amp; Campus Grounds</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span
                  className="w-4 h-3 rounded-xs border border-black/15 shrink-0"
                  style={{ backgroundColor: '#CFCBC7' }}
                />
                <span>Campus Road Network</span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                <div className="flex items-center gap-2.5">
                  <span className="w-4 h-0.5 border-t-2 border-dashed border-sky-600 shrink-0" />
                  <span>Illustrative Pedestrian Pathways</span>
                </div>
                <button
                  type="button"
                  onClick={onTogglePedestrianOverlay}
                  className="text-[11px] font-medium text-blue-700 hover:text-blue-900 underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  {showPedestrianOverlay ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-4 h-3 rounded-xs bg-white border border-slate-300 shrink-0" />
                <span className="text-slate-500">Unlabeled Structure (Reference Map)</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                Building colors in the directory above match the authoritative campus legend. Select any item to highlight it on the map.
              </p>
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
