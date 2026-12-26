import React, { useEffect, useRef } from 'react';

const ALPHABET = ['All', '#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

export const AlphabetDirectory = ({ selected = 'All', onSelect }) => {
  const scrollerRef = useRef(null);

  useEffect(() => {
    const activeBtn = scrollerRef.current?.querySelector('[aria-selected="true"]');
    activeBtn?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selected]);

  return (
    <div className="relative min-w-0 max-w-full">
      <div
        ref={scrollerRef}
        role="tablist"
        aria-label="Filter companies alphabetically"
        className="flex flex-nowrap overflow-x-auto snap-x snap-proximity overscroll-x-contain scroll-smooth items-center gap-1.5 pb-1 pr-8 sm:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {ALPHABET.map((letter) => {
          const active = selected === letter;
          const isAll = letter === 'All';
          return (
            <button
              key={letter}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onKeyDown={(event) => {
                const buttons = scrollerRef.current.children;
                const index = ALPHABET.indexOf(letter);
                const next = {
                  ArrowRight: (index + 1) % buttons.length,
                  ArrowLeft: (index + buttons.length - 1) % buttons.length,
                  Home: 0,
                  End: buttons.length - 1,
                }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                buttons[next].focus();
                onSelect?.(ALPHABET[next]);
              }}
              onClick={() => onSelect?.(letter)}
              className={`snap-start inline-flex items-center justify-center h-11 min-w-11 lg:h-9 lg:min-w-9 rounded-full border text-xs font-semibold transition-colors duration-150 cursor-pointer shrink-0 ${
                isAll ? 'px-3.5' : 'w-8 p-0'
              } ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                  : 'border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-600 dark:text-slate-300 hover:border-indigo-400/60 hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-app-bg to-transparent sm:hidden" />
    </div>
  );
};
