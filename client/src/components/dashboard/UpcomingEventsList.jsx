import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Building2,
  Award,
  Video,
  Check,
  Bell,
  ArrowRight,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';

const eventTypeIcons = {
  interview: Video,
  drive: Building2,
  assessment: Award,
};

export const UpcomingEventsList = ({ events = [], onToggleReminder }) => {
  const navigate = useNavigate();

  return (
    <Card className="p-5 space-y-3.5 border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs dashboard-card-hover">
      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-[#24324E]">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Calendar className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Placement Calendar</h3>
        </div>

        <button
          type="button"
          onClick={() => navigate('/app/placement/dashboard')}
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
        >
          <span>All Drives</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-2.5">
        {events.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 dark:text-[#77869D]">
            No upcoming events scheduled.
          </div>
        ) : (
          events.slice(0, 4).map((ev) => {
            const Icon = eventTypeIcons[ev.type] || Calendar;
            const isReminded = !!ev.reminded;

            return (
              <div
                key={ev.id}
                className="p-3 rounded-xl bg-slate-50/80 dark:bg-[#151E35] border border-slate-200/90 dark:border-[#24324E] hover:border-slate-300 dark:hover:border-slate-600 hover:-translate-y-[2px] hover:shadow-xs transition-all duration-200 ease-out space-y-2 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-[#11182B] border border-slate-200/90 dark:border-[#24324E] text-indigo-500 dark:text-indigo-400 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate leading-snug">
                        {ev.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-[#B4BFD6] truncate">
                        {ev.company || 'Placement Cell'}
                      </p>
                    </div>
                  </div>

                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[#64748B] dark:text-[#A8B5CA] border border-slate-200/90 dark:border-[#24324E] shrink-0">
                    {ev.date}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-[#24324E]/80 text-[11px]">
                  <span className="flex items-center gap-1 text-slate-500 dark:text-[#B4BFD6]">
                    <Clock className="w-3 h-3 text-slate-400 dark:text-[#77869D]" />
                    {ev.time || '10:00 AM IST'}
                  </span>

                  <button
                    type="button"
                    onClick={() => onToggleReminder && onToggleReminder(ev.id)}
                    className={cn(
                      'flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md transition-colors cursor-pointer',
                      isReminded
                        ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                        : 'text-slate-500 dark:text-[#B4BFD6] hover:text-slate-800 dark:hover:text-slate-200'
                    )}
                  >
                    {isReminded ? (
                      <>
                        <Check className="w-3 h-3" />
                        <span>Reminded</span>
                      </>
                    ) : (
                      <>
                        <Bell className="w-3 h-3" />
                        <span>Remind Me</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
};

export default UpcomingEventsList;
