import React from 'react';

const ALPHABET = ['All', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), '#'];

export const AlphabetDirectory = ({ selected = 'All', onSelect }) => {
  return (
    <div
      role="tablist"
      aria-label="Filter companies alphabetically"
      className="flex flex-wrap items-center gap-1.5"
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
            className={`inline-flex items-center justify-center h-8 rounded-full border text-xs font-semibold transition-all duration-150 cursor-pointer shrink-0 ${
              isAll ? 'px-4' : 'w-8 p-0'
            } ${
              active
                ? 'border-indigo-600 bg-indigo-600 text-white dark:border-[#5064F5] dark:bg-[#5064F5] dark:text-[#F4F6FC] shadow-[0_2px_10px_rgba(80,100,245,0.4)]'
                : 'border-slate-200 dark:border-[#24324E] bg-white dark:bg-[#11182B] text-slate-600 dark:text-slate-300 hover:border-indigo-400/60 hover:bg-slate-100 dark:hover:bg-[#1A2540] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {letter}
          </button>
        );
      })}
    </div>
  );
};
