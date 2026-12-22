import React from 'react';

const ALPHABET = ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];

export const AlphabetDirectory = ({ selected = 'All', onSelect }) => {
  return (
    <div className="relative">
      <div
        role="tablist"
        aria-label="Filter companies alphabetically"
        className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1.5 pb-1 pr-6 sm:pr-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
              onClick={() => onSelect?.(letter)}
              className={`inline-flex items-center justify-center h-9 sm:h-8 rounded-full border text-xs font-semibold transition-colors duration-150 cursor-pointer shrink-0 ${
                isAll ? 'px-4' : 'w-9 sm:w-8 p-0'
              } ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white dark:border-[#5064F5] dark:bg-[#5064F5] dark:text-[#F4F6FC] shadow-sm'
                  : 'border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-600 dark:text-slate-300 hover:border-indigo-400/60 hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-slate-50 dark:from-[#0B1222] to-transparent sm:hidden" />
    </div>
  );
};
