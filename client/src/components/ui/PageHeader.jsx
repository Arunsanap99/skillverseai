import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';

export const PageHeader = ({
  title,
  subtitle,
  description = subtitle,
  breadcrumbs,
  children,
  actions = children,
  className,
}) => {
  return (
    <div className={cn('mb-6 space-y-2', className)}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-app-muted">
          <Link to="/dashboard" className="flex items-center gap-1 hover:text-app-text transition-colors">
            <Home className="w-3.5 h-3.5 text-purple-primary" />
            <span>Home</span>
          </Link>
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <React.Fragment key={crumb.label}>
                <ChevronRight className="w-3 h-3 text-app-muted/60" />
                {crumb.path && !isLast ? (
                  <Link to={crumb.path} className="hover:text-app-text transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={isLast ? 'text-purple-primary font-medium' : ''}>
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pt-1">
        <div className="min-w-0 flex-[1_1_28rem]">
          <h1 className="text-2xl sm:text-[28px] sm:leading-tight font-semibold tracking-tight text-app-text">{title}</h1>
          {description && (
            <p className="text-sm text-app-muted mt-1 max-w-3xl leading-relaxed">{description}</p>
          )}
        </div>
        {actions && <div className="flex max-w-full flex-wrap items-center gap-2 [&>div]:flex-wrap">{actions}</div>}
      </div>
    </div>
  );
};

