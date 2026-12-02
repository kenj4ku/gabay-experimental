import React from 'react';

export type WorkspaceSection = 'map' | 'directory' | 'directions' | 'floors';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  onResetCampusView: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  onSelectSection,
  onResetCampusView,
}) => {
  const navItems: Array<{ id: WorkspaceSection; label: string }> = [
    { id: 'map', label: 'Campus Map' },
    { id: 'directory', label: 'Directory' },
    { id: 'directions', label: 'Directions' },
    { id: 'floors', label: 'Floor Plans' },
  ];

  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8">
      {/* Zone 1: Single text element wordmark */}
      <a
        href="#campus-map"
        onClick={(e) => {
          e.preventDefault();
          onSelectSection('map');
        }}
        className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
      >
        GABAY
      </a>

      {/* Zone 2: Concise single-line navigation links */}
      <nav
        aria-label="Campus workspace navigation"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`py-1 transition-colors duration-150 whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                isActive
                  ? 'border-blue-700 text-slate-900 font-semibold'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onResetCampusView}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          Return to Campus View
        </button>
      </div>
    </header>
  );
};
