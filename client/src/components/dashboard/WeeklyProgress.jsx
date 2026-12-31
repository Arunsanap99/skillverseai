import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, ChevronRight, History, X } from 'lucide-react';
import { formatLocalDate } from '../../utils/dateUtils';
import { ActivityAnalyticsChart } from './ActivityAnalyticsChart';

export function WeeklyProgress({ stats, today, partial, onRetry, children }) {
  const end = new Date(today + 'T12:00:00');
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(end);
    date.setDate(date.getDate() - (end.getDay() + 6) % 7 + i);
    const key = formatLocalDate(date);
    return { date, key, count: stats.days[key]?.total || 0 };
  });
  const activeDays = week.filter((d) => d.count).length;

  return (
    <section className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <h2 className="text-lg font-semibold tracking-tight">Your progress</h2>
        <Dialog.Root>
          <Dialog.Trigger className="flex min-h-9 items-center gap-1.5 rounded-lg px-1 text-[13px] font-medium text-purple-primary hover:bg-app-hover">
            <History className="size-4" /> History <ChevronRight className="size-3.5" />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[1100] bg-slate-950/50 backdrop-blur-sm" />
            <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[1101] m-auto h-fit max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-3xl overflow-auto rounded-2xl bg-app-card p-4 text-app-text shadow-xl sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-app-border pb-3">
                <Dialog.Title className="font-semibold text-app-text">Activity history</Dialog.Title>
                <Dialog.Close aria-label="Close history" className="grid size-9 place-items-center rounded-lg hover:bg-app-hover"><X className="size-5" /></Dialog.Close>
              </div>
              <ActivityAnalyticsChart days={stats.days} today={today} streak={stats.streak} />
              {partial && <p className="mt-3 text-sm text-app-muted">Some practice records are unavailable.</p>}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-app-muted lg:mt-[clamp(4px,3svh-14px,16px)]">
        {activeDays ? `${activeDays} of 7 days active` : 'No activity this week'}
        {partial && ' · Limited data'}
        {partial && <button className="ml-2 font-medium text-purple-primary hover:underline" onClick={onRetry}>Retry</button>}
      </p>
      <ol className="my-4 grid grid-cols-7 gap-1 lg:my-[clamp(9px,4svh-15px,20px)]">
        {week.map(({ key, date, count }) => (
          <li key={key} aria-current={key === today ? 'date' : undefined} className="flex flex-col items-center gap-2">
            <span className={key === today ? 'text-xs font-semibold text-purple-primary' : 'text-xs text-app-muted'}>
              {date.toLocaleDateString(undefined, { weekday: 'short' })}
            </span>
            <span title={`${date.toLocaleDateString()} · ${count} activities`} className={`grid size-7 place-items-center rounded-[10px] text-[13px] font-medium tabular-nums min-[400px]:size-9 lg:max-xl:size-8 transition-all ${
              count ? 'bg-primary text-white shadow-[0_4px_14px_-4px_rgba(116,139,255,0.6)]' : key === today ? 'bg-app-hover text-purple-primary ring-1 ring-inset ring-purple-secondary shadow-[0_0_16px_-4px_rgba(116,139,255,0.45)]' : 'bg-app-input text-app-muted'
            }`}>
              {count ? <><Check className="size-4" /><span className="sr-only">{date.getDate()}, {count} activities</span></> : date.getDate()}
            </span>
          </li>
        ))}
      </ol>
      <div className="border-t border-app-border">{children}</div>
    </section>
  );
}
