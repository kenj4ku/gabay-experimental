import React, { useEffect, useMemo, useRef, useState } from 'react';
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
const desktopLayout = '(min-width: 64rem)';

type MobileDrawer = 'none' | 'directory' | 'info' | 'directions';

export default function App() {
  const [selectedBuildingId, setSelectedBuildingId] = useState<BuildingId | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('campus');
  const [activeFloor, setActiveFloor] = useState<FloorLevel>(1);
  const [sidePanelMode, setSidePanelMode] = useState<SidePanelMode>('info');
  const [mobileDrawer, setMobileDrawer] = useState<MobileDrawer>('none');

  const drawerRef = useRef<HTMLDialogElement>(null);
  const directoryRef = useRef<HTMLDivElement>(null);
  const mapViewRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    const desktop = window.matchMedia(desktopLayout);

    const syncDrawer = () => {
      if (mobileDrawer !== 'none' && !desktop.matches) {
        if (!drawer.open) drawer.showModal();
        if (!drawer.contains(document.activeElement) || document.activeElement === drawer) {
          drawer.querySelector('button')?.focus();
        }
      } else if (drawer.open) {
        drawer.close();
      }
    };
    syncDrawer();
    desktop.addEventListener('change', syncDrawer);
    return () => desktop.removeEventListener('change', syncDrawer);
  }, [mobileDrawer]);

  const openDrawer = (drawer: Exclude<MobileDrawer, 'none'>) => {
    if (!window.matchMedia(desktopLayout).matches) setMobileDrawer(drawer);
  };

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
    if (buildingId !== destinationId) setDestinationId(null);
    setSelectedBuildingId(buildingId);
    setSidePanelMode('info');
    if (viewMode === 'indoor') {
      setActiveFloor(1);
    }
    openDrawer('info');
  };

  const handleClearSelection = () => {
    setDestinationId(null);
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

  const handleChangeDestination = (buildingId: BuildingId | null) => {
    setDestinationId(buildingId);
    setSelectedBuildingId(buildingId);
    setViewMode('campus');
  };

  const handleGetDirections = (buildingId: BuildingId) => {
    handleChangeDestination(buildingId);
    setSidePanelMode('directions');
    openDrawer('directions');
  };

  const handleClearRoute = () => handleChangeDestination(null);

  const handleResetCampusView = () => {
    setSelectedBuildingId(null);
    setDestinationId(null);
    setStartLocationId('campus-entrance');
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
      setSidePanelMode('info');
      directoryRef.current?.querySelector('input')?.focus();
      openDrawer('directory');
    } else if (section === 'directions') {
      setViewMode('campus');
      setSidePanelMode('directions');
      openDrawer('directions');
    } else if (section === 'floors') {
      const targetId =
        selectedBuildingId &&
        CONFIRMED_TWO_FLOOR_BUILDING_IDS.includes(selectedBuildingId)
          ? selectedBuildingId
          : CONFIRMED_TWO_FLOOR_BUILDING_IDS[0];
      if (targetId !== destinationId) setDestinationId(null);
      handleViewBuilding(targetId);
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
        <div ref={directoryRef} className="hidden lg:block w-80 shrink-0 h-full">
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
        <main ref={mapViewRef} tabIndex={-1} className="flex-1 min-w-0 h-full relative">
          {viewMode === 'indoor' && selectedBuilding ? (
            <IndoorFloorPlanView
              key={selectedBuilding.id}
              building={selectedBuilding}
              activeFloor={activeFloor}
              onSelectFloor={setActiveFloor}
              onReturnToBuildingInfo={() => {
                setViewMode('campus');
                setSidePanelMode('info');
                openDrawer('info');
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
              role="group"
              aria-label="Side panel mode"
              className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              <button
                type="button"
                aria-pressed={sidePanelMode === 'info'}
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
                aria-pressed={sidePanelMode === 'directions'}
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
                onChangeDestination={handleChangeDestination}
                onClearRoute={handleClearRoute}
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
        <dialog
          ref={drawerRef}
          className="fixed inset-auto bottom-0 right-0 m-0 w-full max-w-none sm:w-96 max-h-[82dvh] sm:max-h-full sm:h-full bg-white rounded-t-2xl sm:rounded-none border-t sm:border-t-0 sm:border-l border-slate-200 shadow-xl open:flex flex-col overflow-hidden overscroll-contain backdrop:bg-slate-900/35 backdrop:overflow-hidden backdrop:overscroll-contain"
          aria-labelledby="mobile-drawer-title"
          onClose={(event) => {
            if (event.currentTarget.open) return;
            setMobileDrawer('none');
            if (document.activeElement === document.body) mapViewRef.current?.focus();
          }}
        >
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
            <h2 id="mobile-drawer-title" className="font-display text-sm font-semibold text-slate-900">
              {mobileDrawer === 'directory'
                ? 'Campus Directory'
                : mobileDrawer === 'directions'
                  ? 'Walking Directions'
                  : 'Building Information'}
            </h2>
            <button
              type="button"
              onClick={() => setMobileDrawer('none')}
              aria-label="Close panel"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-2 focus-visible:outline-blue-700"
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
                  setSidePanelMode('directions');
                  openDrawer('directions');
                }}
              />
            )}
            {mobileDrawer === 'directions' && (
              <DirectionsPanel
                startLocationId={startLocationId}
                destinationId={destinationId}
                activeRoute={activeRoute}
                onChangeStart={setStartLocationId}
                onChangeDestination={handleChangeDestination}
                onClearRoute={handleClearRoute}
              />
            )}
          </div>
        </dialog>
      </div>

      {/* Tablet & Mobile Bottom Action Bar (<= 15% viewport height) */}
      <nav
        aria-label="Mobile campus controls"
        className="lg:hidden h-13 shrink-0 bg-white border-t border-slate-200 px-2 flex items-center justify-around gap-1"
      >
        <button
          type="button"
          onClick={() => {
            handleTopBarSelect('map');
          }}
          className={`flex-1 py-1.5 px-1 sm:px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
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
          onClick={() => openDrawer('directory')}
          className={`flex-1 py-1.5 px-1 sm:px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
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
          onClick={() => openDrawer('info')}
          className={`flex-1 py-1.5 px-1 sm:px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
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
            handleTopBarSelect('directions');
          }}
          className={`flex-1 py-1.5 px-1 sm:px-2 rounded-md inline-flex items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap ${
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
