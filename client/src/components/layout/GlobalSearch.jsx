import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../config/navigation';
import { useClickOutside } from '../../hooks/useClickOutside';
import { cn } from '../../utils/cn';

export const GlobalSearch = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const searchContainerRef = useClickOutside(() => setIsOpen(false));

  const allItems = NAVIGATION_GROUPS.flatMap((g) =>
    g.items.map((i) => ({ ...i, groupTitle: g.title }))
  );

  // Normal search: only filter when query has text
  const trimmedQuery = query.trim().toLowerCase();
  const filteredItems = trimmedQuery
    ? allItems.filter(
        (item) =>
          item.name.toLowerCase().includes(trimmedQuery) ||
          item.groupTitle.toLowerCase().includes(trimmedQuery) ||
          item.description?.toLowerCase().includes(trimmedQuery)
      )
    : [];

  // Global Ctrl + K / Cmd + K to focus search
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        if (query.trim()) setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [query]);

  // Handle keyboard navigation within results
  const handleKeyDown = (e) => {
    if (!isOpen || filteredItems.length === 0) {
      if (e.key === 'Enter' && trimmedQuery && filteredItems.length > 0) {
        handleSelect(filteredItems[0].path);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex].path);
      }
    }
  };

  // Scroll active item into view
  useEffect(() => {
    if (!resultsRef.current) return;
    const activeEl = resultsRef.current.children[selectedIndex];
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const handleSelect = (path) => {
    setIsOpen(false);
    setQuery('');
    navigate(path);
  };

  return (
    <div ref={searchContainerRef} className="relative w-full max-w-[280px] sm:max-w-xs md:max-w-sm">
      {/* Standard Normal Search Input */}
      <div className="relative flex items-center">
        <Search className="absolute left-3 w-4 h-4 text-app-muted pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            if (trimmedQuery) setIsOpen(true);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setIsOpen(val.trim().length > 0);
            setSelectedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search modules, jobs, tools..."
          className="w-full bg-app-input border border-app-border rounded-lg pl-9 pr-12 py-1.5 text-xs text-app-text placeholder-app-muted/60 transition-colors focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />

        {/* Clear or Ctrl+K shortcut */}
        <div className="absolute right-2.5 flex items-center gap-1">
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setIsOpen(false);
                inputRef.current?.focus();
              }}
              className="p-0.5 rounded text-app-muted hover:text-app-text transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded bg-app-card px-1.5 py-0.5 text-[9px] font-semibold text-app-muted/60 border border-app-border pointer-events-none">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {/* Normal Search Suggestions Dropdown (Only appears when user types query) */}
      {isOpen && trimmedQuery && (
        <div className="absolute left-0 top-full mt-1.5 w-full min-w-[300px] sm:min-w-[360px] max-w-md rounded-xl bg-app-card border border-app-border shadow-xl overflow-hidden z-50">
          <div
            ref={resultsRef}
            className="max-h-64 overflow-y-auto p-1.5 space-y-0.5 divide-y divide-app-border/40"
          >
            {filteredItems.length === 0 ? (
              <div className="py-5 text-center text-xs text-app-muted">
                No matching results for &quot;{query}&quot;
              </div>
            ) : (
              filteredItems.map((item, index) => {
                const Icon = item.icon;
                const isSelected = index === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(index)}
                    onClick={() => handleSelect(item.path)}
                    className={cn(
                      'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer pt-1.5',
                      isSelected
                        ? 'bg-emerald-500/15 text-app-text'
                        : 'hover:bg-app-hover text-app-text'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={cn(
                          'w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0',
                          isSelected
                            ? 'bg-emerald-500 text-white'
                            : 'bg-emerald-500/10 text-emerald-400'
                        )}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold truncate">
                            {item.name}
                          </span>
                          <span className="text-[9px] text-app-muted uppercase tracking-wider">
                            · {item.groupTitle}
                          </span>
                        </div>
                        <span className="text-[10px] text-app-muted truncate">
                          {item.description}
                        </span>
                      </div>
                    </div>

                    <ArrowRight
                      className={cn(
                        'w-3.5 h-3.5 flex-shrink-0 transition-transform',
                        isSelected ? 'text-emerald-400 translate-x-0.5' : 'text-app-muted/40'
                      )}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
