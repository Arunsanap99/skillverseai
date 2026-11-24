import React, { useState } from 'react';
import { cn } from '../../utils/cn';

export const Tooltip = ({
  content,
  children,
  position = 'right',
  disabled = false,
}) => {
  const [visible, setVisible] = useState(false);

  if (disabled || !content) return <>{children}</>;

  const positionClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2.5',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2.5',
  };

  return (
    <div
      className="relative flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div
          role="tooltip"
          className={cn(
            'absolute z-50 whitespace-nowrap rounded-md bg-[#0C1017] px-2.5 py-1 text-[11px] font-medium text-white shadow-2xl border border-white/[0.1] pointer-events-none animate-in fade-in zoom-in-95 duration-100',
            positionClasses[position]
          )}
        >
          {content}
        </div>
      )}
    </div>
  );
};

