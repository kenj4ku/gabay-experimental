import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  CalendarDays,
  Compass,
  DoorOpen,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Navigation,
  QrCode,
  ShieldCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { AdminModule } from './components/AdminModule';
import { AuthGate } from './components/AuthGate';
import { CampusMapModule } from './components/CampusMapModule';
import { ConsultationHoursModule } from './components/ConsultationHoursModule';
import { DashboardModule } from './components/DashboardModule';
import { DirectoryModule } from './components/DirectoryModule';
import { FacultyDirectoryModule } from './components/FacultyDirectoryModule';
import { FacultyPresenceModule } from './components/FacultyPresenceModule';
import { MyQrProfileModule } from './components/MyQrProfileModule';
import { RoomDirectoryModule } from './components/RoomDirectoryModule';
import { RoomSchedulesModule } from './components/RoomSchedulesModule';
import { WalkingDirectionsModule } from './components/WalkingDirectionsModule';
import { GabayProvider, useGabay } from './context/GabayContext';
import { AppModule } from './types/gabay';

const NAV_ITEMS: Array<{
  id: AppModule;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'campus-map', label: 'Campus Map', icon: MapIcon },
  { id: 'directory', label: 'Building & Facility Directory', icon: Building2 },
  { id: 'room-directory', label: 'Classroom Directory', icon: DoorOpen },
  { id: 'room-schedules', label: 'Room Schedules', icon: CalendarDays },
  { id: 'faculty-directory', label: 'Faculty Directory', icon: Users },
  {
    id: 'consultation-hours',
    label: 'Faculty Consultation Hours',
    icon: CalendarClock,
  },
  { id: 'my-qr-profile', label: 'My Profile & QR Pass', icon: QrCode },
  {
    id: 'guardhouse-scanner',
    label: 'Guardhouse QR Scanner',
    icon: QrCode,
  },
  { id: 'walking-directions', label: 'Walking Directions', icon: Navigation },
  { id: 'admin', label: 'Admin Management', icon: ShieldCheck },
];

const GabayShell: React.FC = () => {
  const {
    activeModule,
    setActiveModule,
    accessDeniedNotice,
    clearAccessDeniedNotice,
    canAccessModule,
    currentUser,
    logout,
    liveManilaTime,
    manilaTime,
  } = useGabay();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const visibleNavItems = useMemo(() => {
    if (!currentUser) return [];
    return NAV_ITEMS.filter((item) => canAccessModule(item.id, currentUser));
  }, [currentUser, canAccessModule]);

  // Require login screen as the entry point
  if (!currentUser) {
    return <AuthGate />;
  }

  const activeNav =
    visibleNavItems.find((n) => n.id === activeModule) ??
    visibleNavItems[0] ??
    NAV_ITEMS[0];

  const handleSelectModule = (id: AppModule) => {
    setActiveModule(id);
    setMobileNavOpen(false);
  };

  const roleBadgeClass =
    currentUser.role === 'guest'
      ? 'bg-orange-50 text-orange-700 border-orange-200'
      : 'bg-blue-50 text-blue-700 border-blue-200';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        {/* Brand Wordmark */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-lg font-bold tracking-tight text-blue-900 leading-none">
              GABAY
            </div>
            <div className="text-[11px] text-slate-500 truncate mt-1">
              BU Polangui Campus
            </div>
          </div>
        </div>

        {/* Role-Filtered Navigation Links */}
        <nav
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
          aria-label="Primary"
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700 font-bold border border-blue-100'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Authenticated Account & Logout */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/70 space-y-2">
          <div className="p-2.5 rounded-lg border border-slate-200 bg-white flex items-center gap-2.5">
            <UserCircle2 className="w-7 h-7 text-blue-600 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">
                {currentUser.fullName}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`inline-block px-1.5 py-0.5 rounded border text-[10px] font-bold capitalize ${roleBadgeClass}`}
                >
                  {currentUser.role}
                </span>
                {currentUser.role === 'guest' && currentUser.status !== 'active' && (
                  <span className="text-[10px] font-semibold text-orange-700 capitalize">
                    ({currentUser.status})
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <Compass className="w-4 h-4" />
                </div>
                <span className="text-base font-bold text-blue-900">
                  GABAY
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectModule(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium text-left transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-bold'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  logout();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out ({currentUser.role})
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Header Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="font-bold text-blue-900 lg:hidden whitespace-nowrap">
                GABAY
              </span>
              <span className="text-slate-300 lg:hidden" aria-hidden="true">
                /
              </span>
              <span className="font-bold text-slate-900 truncate">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center whitespace-nowrap text-[10px] text-slate-600 sm:text-xs">
            <span>Live Asia/Manila</span>
            <time dateTime={liveManilaTime.dateISO + 'T' + liveManilaTime.timeWithSeconds + '+08:00'} className="tabular-nums font-semibold text-slate-800">
              {liveManilaTime.time12}
            </time>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden sm:inline-block px-2.5 py-1 rounded-md border text-[11px] font-bold capitalize ${roleBadgeClass}`}
            >
              {currentUser.role}
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 text-orange-600" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <p className="px-4 py-2 text-xs bg-amber-50 text-amber-950 border-b border-amber-200">Synthetic prototype ? browser-local roles and session-only simulated faculty evidence. Current physical presence and room occupancy are unknown.</p>
        <p className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-700">
          <strong>{manilaTime.isDemoOverride ? 'Simulated schedule time' : 'Live schedule time'}</strong>
          {manilaTime.isDemoOverride && (
            <> (synthetic date {manilaTime.dateISO}) | {manilaTime.time12} Asia/Manila</>
          )}
          {'. Used for classroom statuses and room-use decisions.'}
        </p>
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-4">
          {accessDeniedNotice && (
            <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-300 text-xs text-orange-950 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0" />
                <span className="font-semibold">{accessDeniedNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearAccessDeniedNotice}
                aria-label="Dismiss alert"
                className="p-1 text-orange-700 hover:text-orange-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeModule === 'dashboard' &&
            canAccessModule('dashboard', currentUser) && <DashboardModule />}
          {activeModule === 'campus-map' &&
            canAccessModule('campus-map', currentUser) && <CampusMapModule />}
          {activeModule === 'directory' &&
            canAccessModule('directory', currentUser) && <DirectoryModule />}
          {activeModule === 'room-directory' &&
            canAccessModule('room-directory', currentUser) && (
              <RoomDirectoryModule />
            )}
          {activeModule === 'room-schedules' &&
            canAccessModule('room-schedules', currentUser) && (
              <RoomSchedulesModule />
            )}
          {activeModule === 'faculty-directory' &&
            canAccessModule('faculty-directory', currentUser) && (
              <FacultyDirectoryModule />
            )}
          {activeModule === 'consultation-hours' &&
            canAccessModule('consultation-hours', currentUser) && (
              <ConsultationHoursModule />
            )}
          {activeModule === 'my-qr-profile' &&
            canAccessModule('my-qr-profile', currentUser) && (
              <MyQrProfileModule />
            )}
          {activeModule === 'guardhouse-scanner' &&
            canAccessModule('guardhouse-scanner', currentUser) && (
              <FacultyPresenceModule />
            )}
          {activeModule === 'walking-directions' &&
            canAccessModule('walking-directions', currentUser) && (
              <WalkingDirectionsModule />
            )}
          {activeModule === 'admin' &&
            canAccessModule('admin', currentUser) && <AdminModule />}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-6 py-3.5 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            GABAY · Campus Navigation, Classroom Availability &amp; Presence System for Bicol University Polangui Campus
          </span>
          <span>
            All profiles, schedules, consultation slots, and presence records shown are academic demonstration data.
          </span>
        </footer>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <GabayProvider>
      <GabayShell />
    </GabayProvider>
  );
}
