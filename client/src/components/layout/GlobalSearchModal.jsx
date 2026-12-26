import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, CornerDownLeft } from 'lucide-react';
import { NAVIGATION_GROUPS } from '../../config/navigation';

export const GlobalSearchModal = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  const allItems = NAVIGATION_GROUPS.flatMap((g) =>
    g.items.map((i) => ({ ...i, groupTitle: g.title }))
  );

  const trimmedQuery = query.trim().toLowerCase();
  const filteredItems = trimmedQuery
    ? allItems.filter(
        (item) =>
          item.name.toLowerCase().includes(trimmedQuery) ||
          item.groupTitle.toLowerCase().includes(trimmedQuery) ||
          item.description?.toLowerCase().includes(trimmedQuery)
      )
    : allItems.slice(0, 8); // show quick actions when query is empty

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Handle keyboard shortcuts inside modal
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < filteredItems.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredItems.length - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        navigate(filteredItems[selectedIndex].path);
        onClose();
      }
    }
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global search command palette"
      className="fixed inset-0 z-[1150] flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4 bg-slate-950/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[calc(100dvh-6rem)] overflow-y-auto bg-white dark:bg-[#161E32] border border-[#DCE3EE] dark:border-[#303C50] rounded-2xl shadow-2xl transition-colors"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 border-b border-[#DCE3EE] dark:border-[#303C50] bg-[#F8FAFC]/80 dark:bg-[#101628]/70">
          <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#5064F5] dark:text-[#7B8CFF] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search pages and tools"
            placeholder="Search SkillVerse"
            className="flex-1 min-w-0 bg-transparent text-sm text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#8B98B0] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg text-[#64748B] dark:text-[#8B98B0] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] hover:bg-[#EEF2F7] dark:hover:bg-[#1B2436] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex items-center justify-center min-h-[28px] text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-[#1B2436] text-[#64748B] dark:text-[#A8B5CA] border border-[#DCE3EE] dark:border-[#303C50] hover:border-[#5064F5]/40 transition-colors shrink-0"
          >
            ESC
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] sm:max-h-[380px] overflow-y-auto p-2 sm:p-2.5 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="py-10 sm:py-12 px-4 text-center text-xs text-[#64748B] dark:text-[#8B98B0]">
              No matching modules found for &quot;{query}&quot;.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const Icon = item.icon || ArrowRight;
              const isSelected = selectedIndex === idx;

              return (
                <div
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 sm:p-3 rounded-xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-[#5064F5]/10 dark:bg-[#5064F5]/16 text-[#0F172A] dark:text-[#F8FAFC] border-[#5064F5]/40 shadow-xs'
                      : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F8FAFC] dark:hover:bg-[#1B2436] border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#5064F5] text-white shadow-xs'
                          : 'bg-[#F8FAFC] dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                          {item.name}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-md font-medium bg-[#F8FAFC] dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[#64748B] dark:text-[#A8B5CA] truncate max-w-[170px]">
                          {item.groupTitle}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {isSelected && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-[#5064F5] dark:text-[#7B8CFF] font-mono shrink-0 px-1.5 py-0.5 rounded-md bg-[#5064F5]/10 dark:bg-[#5064F5]/20">
                      Jump <CornerDownLeft className="w-3 h-3" />
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-3.5 sm:px-4 py-2 bg-[#F8FAFC] dark:bg-[#101628] border-t border-[#DCE3EE] dark:border-[#303C50] flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#8B98B0] font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span>Navigate</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[10px] text-[#334155] dark:text-[#CBD5E1]">
              ↑ ↓
            </kbd>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span>Select</span>
            <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-[#1B2436] border border-[#DCE3EE] dark:border-[#303C50] text-[10px] text-[#334155] dark:text-[#CBD5E1]">
              ↵ Enter
            </kbd>
          </span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};

export default GlobalSearchModal;

