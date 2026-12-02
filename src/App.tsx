import React, { useMemo, useState } from 'react';
import {
  Building2,
  List,
  Map as MapIcon,
  Navigation,
  X,
} from 'lucide-react';
import type {
  BuildingId,
  FloorLevel,
  StartingLocationId,
  WalkingRoute,
} from './types/campus';
import {
  BUILDING_BY_ID,
  CONFIRMED_TWO_FLOOR_BUILDING_IDS,
} from './data/buildings';
import { findShortestWalkingRoute } from './data/walkingPaths';
import { TopBar, type WorkspaceSection } from './components/TopBar';
import { CampusDirectory } from './components/CampusDirectory';
import { InteractiveCampusMap } from './components/InteractiveCampusMap';
import { BuildingInfoPanel } from './components/BuildingInfoPanel';
import { IndoorFloorPlanView } from './components/IndoorFloorPlanView';
import { DirectionsPanel } from './components/DirectionsPanel';

type ViewMode = 'campus' | 'indoor';
type SidePanelMode = 'info' | 'directions';
type MobileDrawer = 'none' | 'directory' | 'info' | 'directions';

export default function App() {
  const [selectedBuildingId, setSelectedBuildingId] = useState<BuildingId | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('campus');
  const [activeFloor, setActiveFloor] = useState<FloorLevel>(1);
  const [sidePanelMode, setSidePanelMode] = useState<SidePanelMode>('info');
  const [mobileDrawer, setMobileDrawer] = useState<MobileDrawer>('none');

  // Map viewport & overlay state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showPedestrianOverlay, setShowPedestrianOverlay] = useState<boolean>(true);

  // Walking route state (manual starting point, no unapproved GPS tracking)
  const [startLocationId, setStartLocationId] =
    useState<StartingLocationId>('campus-entrance');
  const [destinationId, setDestinationId] = useState<BuildingId | null>(null);

  const activeRoute: WalkingRoute | null = useMemo(() => {
    if (!destinationId) return null;
    return findShortestWalkingRoute(startLocationId, destinationId);
  }, [startLocationId, destinationId]);

  const selectedBuilding = selectedBuildingId
    ? BUILDING_BY_ID[selectedBuildingId]
    : null;

  const activeSection: WorkspaceSection =
    viewMode === 'indoor'
      ? 'floors'
      : sidePanelMode === 'directions'
        ? 'directions'
        : mobileDrawer === 'directory'
          ? 'directory'
          : 'map';

  const handleSelectBuilding = (buildingId: BuildingId) => {
    setSelectedBuildingId(buildingId);
    setSidePanelMode('info');
    if (viewMode === 'indoor') {
      setActiveFloor(1);
    }
    setMobileDrawer('info');
  };

  const handleClearSelection = () => {
    setSelectedBuildingId(null);
    setViewMode('campus');
    if (mobileDrawer === 'info') {
      setMobileDrawer('none');
    }
  };

  const handleViewBuilding = (buildingId: BuildingId) => {
    setSelectedBuildingId(buildingId);
    setActiveFloor(1);
    setViewMode('indoor');
    setMobileDrawer('none');
  };

  const handleGetDirections = (buildingId: BuildingId) => {
    setSelectedBuildingId(buildingId);
    setDestinationId(buildingId);
    setSidePanelMode('directions');
    setViewMode('campus');
    setMobileDrawer('directions');
  };

  const handleClearRoute = () => {
    setDestinationId(null);
  };

  const handleResetCampusView = () => {
    setSelectedBuildingId(null);
    setDestinationId(null);
    setViewMode('campus');
    setSidePanelMode('info');
    setMobileDrawer('none');
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleResetMapZoomPan = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleTopBarSelect = (section: WorkspaceSection) => {
    if (section === 'map') {
      setViewMode('campus');
      setSidePanelMode('info');
      setMobileDrawer('none');
    } else if (section === 'directory') {
      setViewMode('campus');
      setMobileDrawer('directory');
    } else if (section === 'directions') {
      setViewMode('campus');
      setSidePanelMode('directions');
      setMobileDrawer('directions');
    } else if (section === 'floors') {
      const targetId =
        selectedBuildingId &&
        CONFIRMED_TWO_FLOOR_BUILDING_IDS.includes(selectedBuildingId)
          ? selectedBuildingId
          : CONFIRMED_TWO_FLOOR_BUILDING_IDS[0];
      setSelectedBuildingId(targetId);
      setActiveFloor(1);
      setViewMode('indoor');
      setMobileDrawer('none');
    }
  };

  return (
    <div className="h-dvh w-full flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      <TopBar
        activeSection={activeSection}
        onSelectSection={handleTopBarSelect}
        onResetCampusView={handleResetCampusView}
      />

      {/* Main 3-Zone Workspace */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Left Directory Rail (Desktop) */}
        <div className="hidden lg:block w-80 shrink-0 h-full">
          <CampusDirectory
            selectedBuildingId={selectedBuildingId}
            onSelectBuilding={handleSelectBuilding}
            showPedestrianOverlay={showPedestrianOverlay}
            onTogglePedestrianOverlay={() =>
              setShowPedestrianOverlay((prev) => !prev)
            }
          />
        </div>

        {/* Center Interactive Map OR Indoor Floor Plan View */}
        <main className="flex-1 min-w-0 h-full relative">
          {viewMode === 'indoor' && selectedBuilding ? (
            <IndoorFloorPlanView
              building={selectedBuilding}
              activeFloor={activeFloor}
              onSelectFloor={setActiveFloor}
              onReturnToBuildingInfo={() => {
                setViewMode('campus');
                setSidePanelMode('info');
                setMobileDrawer('info');
              }}
              onReturnToCampusMap={() => setViewMode('campus')}
            />
          ) : (
            <InteractiveCampusMap
              selectedBuildingId={selectedBuildingId}
              onSelectBuilding={handleSelectBuilding}
              onClearSelection={handleClearSelection}
              activeRoute={activeRoute}
              onClearRoute={handleClearRoute}
              showPedestrianOverlay={showPedestrianOverlay}
              onTogglePedestrianOverlay={() =>
                setShowPedestrianOverlay((prev) => !prev)
              }
              zoom={zoom}
              pan={pan}
              onZoomChange={setZoom}
              onPanChange={setPan}
              onResetView={handleResetMapZoomPan}
            />
          )}
        </main>

        {/* Right Side Information / Directions Panel (Desktop) */}
        <aside
          aria-label="Building information and walking directions"
          className="hidden lg:flex lg:flex-col w-96 shrink-0 h-full bg-white border-l border-slate-200 overflow-hidden"
        >
          {/* Side Panel Mode Switcher */}
          <div className="px-4 py-3 border-b border-slate-200 shrink-0">
            <div
              role="tablist"
              aria-label="Side panel mode"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sidePanelMode === 'info'}
                onClick={() => setSidePanelMode('info')}
                className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sidePanelMode === 'info'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Building Info
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={sidePanelMode === 'directions'}
                onClick={() => {
                  setSidePanelMode('directions');
                  setViewMode('campus');
                }}
                className={`flex-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  sidePanelMode === 'directions'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Directions
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {sidePanelMode === 'directions' ? (
              <DirectionsPanel
                startLocationId={startLocationId}
                destinationId={destinationId}
                activeRoute={activeRoute}
                onChangeStart={setStartLocationId}
                onChangeDestination={(dest) => {
                  setDestinationId(dest);
                  setViewMode('campus');
                }}
                onClearRoute={handleClearRoute}
                onHighlightBuilding={(id) => setSelectedBuildingId(id)}
              />
            ) : (
              <BuildingInfoPanel
                building={selectedBuilding}
                onViewBuilding={handleViewBuilding}
                onGetDirections={handleGetDirections}
                onClearSelection={handleClearSelection}
                onSelectBuilding={handleSelectBuilding}
                onOpenDirectionsMode={() => {
                  setSidePanelMode('directions');
                  setViewMode('campus');
                }}
              />
            )}
          </div>
        </aside>

        {/* Tablet & Mobile Slide-Over Drawer */}
        {mobileDrawer !== 'none' && (
          <div className="lg:hidden fixed inset-0 z-40 flex flex-col justify-end sm:flex-row sm:justify-end bg-slate-900/35 backdrop-blur-[1px]">
            <div
              className="w-full sm:w-96 max-h-[82dvh] sm:max-h-full sm:h-full bg-white rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-slate-200 shadow-xl flex flex-col overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Campus workspace drawer"
            >
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
                <span className="font-display text-sm font-semibold text-slate-900">
                  {mobileDrawer === 'directory'
                    ? 'Campus Directory'
                    : mobileDrawer === 'directions'
                      ? 'Walking Directions'
                      : 'Building Information'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawer('none')}
                  aria-label="Close panel"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto">
                {mobileDrawer === 'directory' && (
                  <CampusDirectory
                    selectedBuildingId={selectedBuildingId}
                    onSelectBuilding={handleSelectBuilding}
                    showPedestrianOverlay={showPedestrianOverlay}
                    onTogglePedestrianOverlay={() =>
                      setShowPedestrianOverlay((prev) => !prev)
                    }
                  />
                )}
                {mobileDrawer === 'info' && (
                  <BuildingInfoPanel
                    building={selectedBuilding}
                    onViewBuilding={handleViewBuilding}
                    onGetDirections={handleGetDirections}
                    onClearSelection={handleClearSelection}
                    onSelectBuilding={handleSelectBuilding}
                    onOpenDirectionsMode={() => {
                      setViewMode('campus');
                      setMobileDrawer('directions');
                    }}
                  />
                )}
                {mobileDrawer === 'directions' && (
                  <DirectionsPanel
                    startLocationId={startLocationId}
                    destinationId={destinationId}
                    activeRoute={activeRoute}
                    onChangeStart={setStartLocationId}
                    onChangeDestination={(dest) => {
                      setDestinationId(dest);
                      setViewMode('campus');
                    }}
                    onClearRoute={handleClearRoute}
                    onHighlightBuilding={(id) => setSelectedBuildingId(id)}
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tablet & Mobile Bottom Action Bar (<= 15% viewport height) */}
      <nav
        aria-label="Mobile campus controls"
        className="lg:hidden h-13 shrink-0 bg-white border-t border-slate-200 px-2 flex items-center justify-around gap-1"
      >
        <button
          type="button"
          onClick={() => {
            setViewMode('campus');
            setMobileDrawer('none');
          }}
          className={`flex-1 py-1.5 px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            mobileDrawer === 'none' && viewMode === 'campus'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-600'
          }`}
        >
          <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          Map
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawer('directory')}
          className={`flex-1 py-1.5 px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            mobileDrawer === 'directory'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-600'
          }`}
        >
          <List className="w-4 h-4 shrink-0" aria-hidden="true" />
          Directory
        </button>

        <button
          type="button"
          onClick={() => setMobileDrawer('info')}
          className={`flex-1 py-1.5 px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            mobileDrawer === 'info'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-600'
          }`}
        >
          <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          Info
        </button>

        <button
          type="button"
          onClick={() => {
            setViewMode('campus');
            setMobileDrawer('directions');
          }}
          className={`flex-1 py-1.5 px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            mobileDrawer === 'directions'
              ? 'text-blue-700 bg-blue-50'
              : 'text-slate-600'
          }`}
        >
          <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
          Directions
        </button>
      </nav>
    </div>
  );
}
