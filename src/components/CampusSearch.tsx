import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Building, BuildingId } from '../types/campus';
import { CAMPUS_BUILDINGS } from '../data/buildings';

interface CampusSearchProps {
  onSelectBuilding: (buildingId: BuildingId) => void;
  placeholder?: string;
  initialQuery?: string;
  label?: string;
  showAllOnEmpty?: boolean;
  autoFocus?: boolean;
}

export const CampusSearch: React.FC<CampusSearchProps> = ({
  onSelectBuilding,
  placeholder = 'Search 16 campus buildings...',
  initialQuery = '',
  label = 'Search campus buildings and facilities',
  showAllOnEmpty = false,
  autoFocus = false,
}) => {
  const inputId = useId();
  const listId = `${inputId}-suggestions`;
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeOption = useRef<HTMLLIElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const suggestions = useMemo<Building[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return showAllOnEmpty ? CAMPUS_BUILDINGS : CAMPUS_BUILDINGS.slice(0, 6);
    return CAMPUS_BUILDINGS.filter((b) => {
      if (b.name.toLowerCase().includes(q)) return true;
      if (b.legendLabel.toLowerCase().includes(q)) return true;
      if (b.category.toLowerCase().includes(q)) return true;
      return b.searchAliases.some((alias) => alias.toLowerCase().includes(q));
    });
  }, [query, showAllOnEmpty]);

  useEffect(() => {
    if (isOpen) activeOption.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  const handleSelect = (building: Building) => {
    setQuery(building.name);
    setIsOpen(false);
    setActiveIndex(0);
    onSelectBuilding(building.id);
  };

  const handleClear = () => {
    setQuery('');
    setActiveIndex(0);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && ['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) {
      e.preventDefault();
      setActiveIndex(e.key === 'ArrowUp' ? Math.max(0, suggestions.length - 1) : 0);
      setIsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (suggestions.length ? (prev + 1) % suggestions.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        suggestions.length ? (prev - 1 + suggestions.length) % suggestions.length : 0,
      );
    } else if (e.key === 'Enter' && suggestions[activeIndex]) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <div className="relative flex items-center">
        <Search
          className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id={inputId}
          autoFocus={autoFocus}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-activedescendant={isOpen && suggestions[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full pl-9 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search query"
            className="absolute right-2 p-1 text-slate-400 hover:text-slate-700 rounded focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <ul
          id={listId}
          aria-label={label}
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto divide-y divide-slate-100"
        >
          {suggestions.length === 0 ? (
            <li role="presentation" className="px-3.5 py-3 text-xs text-slate-500">
              No matching campus building found.
            </li>
          ) : (
            suggestions.map((bldg, index) => {
              const isHighlighted = index === activeIndex;
              return (
                <li
                  key={bldg.id}
                  role="option"
                  aria-selected={isHighlighted}
                  id={`${listId}-${index}`}
                  ref={isHighlighted ? activeOption : undefined}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleSelect(bldg)}
                    className={`cursor-pointer w-full text-left px-3.5 py-2.5 flex items-center gap-3 transition-colors ${
                      isHighlighted ? 'bg-blue-50 text-slate-900' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                      style={{ backgroundColor: bldg.color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium truncate">{bldg.name}</span>
                      <span className="block text-xs text-slate-500 truncate">
                        {bldg.category}
                        {bldg.confirmedFloors ? ` · ${bldg.confirmedFloors} Floors` : ''}
                      </span>
                    </span>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
};
