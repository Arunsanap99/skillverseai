import React, { useState } from 'react';
import { useClickOutside } from '../../hooks/useClickOutside';
import { cn } from '../../utils/cn';

export const Dropdown = ({
  trigger,
  children,
  align = 'right',
  className,
  width = 'w-56',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useClickOutside(() => setIsOpen(false));

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <div onClick={() => setIsOpen((prev) => !prev)} className="cursor-pointer">
        {trigger}
      </div>

      {isOpen && (
        <div
          className={cn(
            'absolute z-50 mt-2 rounded-xl bg-app-card border border-app-border shadow-xl py-1.5 focus:outline-none animate-in fade-in zoom-in-95 duration-100',
            width,
            align === 'right' ? 'right-0' : 'left-0',
            className
          )}
          onClick={() => setIsOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export const DropdownItem = ({ icon, children, onClick, className, danger = false }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-left transition-colors',
        danger
          ? 'text-rose-500 hover:bg-rose-500/10'
          : 'text-app-text hover:bg-app-hover hover:text-emerald-400',
        className
      )}
    >
      {icon && <span className="flex-shrink-0 text-app-muted">{icon}</span>}
      <span className="truncate">{children}</span>
    </button>
  );
};

export const DropdownDivider = () => (
  <div className="h-px my-1 bg-app-border" />
);

