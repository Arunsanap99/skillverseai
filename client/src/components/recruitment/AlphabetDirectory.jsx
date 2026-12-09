import React from 'react';

const ALPHABET = ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];

export const AlphabetDirectory = ({ selected = 'All', onSelect }) => {
  return (
    <div
      role="tablist"
      aria-label="Filter companies alphabetically"
      className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl border border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B]"
    >
      {ALPHABET.map((letter) => {
        const active = selected === letter;
        return (
          <button
            key={letter}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect?.(letter)}
            className={`min-w-[32px] h-8 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              active
                ? 'bg-indigo-600 text-white dark:bg-[#5064F5] dark:text-[#F4F6FC]'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A2540]'
            }`}
          >
            {letter}
          </button>
        );
      })}
    </div>
  );
};
