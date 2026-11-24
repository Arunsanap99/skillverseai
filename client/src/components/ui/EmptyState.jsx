import React from 'react';
import { Button } from './Button';

export const EmptyState = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center rounded-xl border border-dashed border-emerald-500/20 bg-app-card/50">
      <div className="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-400 mb-4 flex items-center justify-center">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-app-text mb-1">{title}</h3>
      <p className="text-sm text-app-muted max-w-sm mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};

