import React, { useState } from 'react';
import {
  Code2,
  BookOpen,
  Award,
  GitBranch,
  History,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';

const categoryIcons = {
  coding: Code2,
  learning: BookOpen,
  assessment: Award,
  project: GitBranch,
};

export const RecentActivityFeed = ({ activities = [] }) => {
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredActivities = activities.filter((act) => {
    if (activeCategory === 'all') return true;
    return act.category === activeCategory;
  });

  return (
    <Card className="p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-app-border">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-app-text">Recent Activity</h3>
            <p className="text-xs text-app-muted">Recent submissions and completions</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1 self-start sm:self-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'coding', label: 'Coding' },
            { id: 'learning', label: 'Lessons' },
            { id: 'assessment', label: 'Tests' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={cn(
                'px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                activeCategory === cat.id
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'text-app-muted hover:text-app-text bg-app-bg'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Activities List */}
      <div className="space-y-2">
        {filteredActivities.length === 0 ? (
          <div className="py-6 text-center text-xs text-app-muted">
            No activities in this category.
          </div>
        ) : (
          filteredActivities.slice(0, 4).map((act) => {
            const Icon = categoryIcons[act.category] || Code2;

            return (
              <div
                key={act.id}
                className="p-3 rounded-xl bg-app-bg/60 border border-app-border flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={cn(
                      'w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0',
                      act.category === 'coding'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : act.category === 'assessment'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-blue-500/10 text-blue-400'
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>

                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-app-text truncate">
                      {act.title}
                    </h4>
                    <span className="text-[10px] text-app-muted font-mono">
                      {act.timestamp}
                    </span>
                  </div>
                </div>

                <Badge variant={act.statusVariant || 'brand'} size="sm" className="flex-shrink-0">
                  {act.status}
                </Badge>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
};
