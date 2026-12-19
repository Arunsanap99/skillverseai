import React, { useState } from 'react';
import { Flame } from 'lucide-react';
import { formatLocalDate } from '../../utils/dateUtils';

const levels = [
  'bg-slate-100 dark:bg-[#202c44]',
  'bg-indigo-200 dark:bg-indigo-900',
  'bg-indigo-300 dark:bg-indigo-700',
  'bg-indigo-400 dark:bg-indigo-500',
  'bg-indigo-600 dark:bg-indigo-300',
];
const filters = { total: 'All activity', problems: 'DSA problems', tests: 'Aptitude tests', tasks: 'Tasks' };
const weekdays = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

function describe(day, metric) {
  if (metric !== 'total') {
    const count = day?.[metric] || 0;
    return count + ' ' + (count === 1 ? metric.slice(0, -1) : metric);
  }
  if (!day?.total) return 'No activity';
  return [['problems', 'problem'], ['tests', 'test'], ['tasks', 'task']]
    .filter(([key]) => day[key])
    .map(([key, label]) => `${day[key]} ${label}${day[key] === 1 ? '' : 's'}`).join(' · ');
}

export function ActivityAnalyticsChart({ days, streak, today }) {
  const [metric, setMetric] = useState('total');
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 639px)').matches);

  React.useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const resize = () => setNarrow(query.matches);
    query.addEventListener('change', resize);
    return () => query.removeEventListener('change', resize);
  }, []);

  const weeks = narrow ? 10 : 26;
  const end = new Date(today + 'T12:00:00');
  const length = 7 * (weeks - 1) + (end.getDay() || 7);
  const dates = Array.from({ length }, (_, i) => {
    const date = new Date(end);
    date.setDate(end.getDate() - length + 1 + i);
    return { date, key: formatLocalDate(date) };
  });
  const chosen = selected && selected >= dates[0].key && selected <= today ? selected : today;
  const focus = hovered || chosen;
  const active = dates.filter(({ key }) => days[key]?.[metric]).length;

  function move(event, i) {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = Math.min(length - 1, Math.max(0, i + step));
    setHovered(null);
    setSelected(dates[next].key);
    event.currentTarget.parentElement.children[next].focus();
  }

  return (
    <section aria-label="Practice history" className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Practice activity</h2>
        <select aria-label="Activity type" value={metric} onChange={(e) => setMetric(e.target.value)}
          className="min-h-9 rounded-lg bg-app-input py-1.5 pl-2 pr-1 text-[13px] font-medium">
          {Object.entries(filters).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-app-muted">
        <span>{active ? `${active} active ${active === 1 ? 'day' : 'days'}` : 'No activity'} in the last {weeks} weeks</span>
        {streak > 0 && <span className="inline-flex items-center gap-1 font-medium text-app-text">
          <Flame aria-hidden="true" className="size-4 text-orange-500" /> {streak}-day streak
        </span>}
      </div>

      <div className="mt-5 grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2 text-[11px] text-app-muted sm:grid-cols-[2rem_minmax(0,1fr)] sm:text-xs">
        <div aria-hidden="true" className="grid grid-rows-[repeat(7,1fr)] gap-1 pt-6">
          {weekdays.map((label, i) => <span key={i} className="flex items-center leading-none">{label}</span>)}
        </div>
        <div>
          <div aria-hidden="true" className="grid h-6 gap-1" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0,1fr))` }}>
            {dates.filter((_, i) => i % 7 === 0).map(({ date, key }, i) => (
              <span key={key}>{date.getDate() <= 7 && i < weeks - 1 ? date.toLocaleString(undefined, { month: 'short' }) : ''}</span>
            ))}
          </div>
          <div className="grid grid-flow-col gap-1" role="group" aria-label="Daily activity. Use arrow keys to browse dates."
            style={{ gridTemplateRows: 'repeat(7, 1fr)', gridTemplateColumns: `repeat(${weeks}, minmax(0,1fr))` }}
            onPointerLeave={() => setHovered(null)}>
            {dates.map(({ date, key }, i) => {
              const count = days[key]?.[metric] || 0;
              return (
                <button type="button" data-compact="true" key={key} aria-label={shortDate.format(date) + ', ' + describe(days[key], metric)}
                  tabIndex={chosen === key ? 0 : -1} aria-pressed={chosen === key}
                  onPointerEnter={() => setHovered(key)} onKeyDown={(e) => move(e, i)}
                  onClick={() => { setHovered(null); setSelected(key); }}
                  className={`h-6 sm:h-[22px] rounded-[4px] ${levels[Math.min(count, 4)]} ${
                    key === focus ? 'ring-2 ring-purple-primary ring-offset-1 ring-offset-app-card' : ''
                  }`} />
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-app-muted">
        <p aria-live="polite"><strong className="mr-2 font-medium text-app-text">{focus === today ? 'Today' : shortDate.format(new Date(focus + 'T12:00:00'))}</strong>{describe(days[focus], metric)}</p>
        <div className="flex items-center gap-1.5" aria-label="Each shade represents one more activity, up to four or more">
          0 {levels.map((color) => <span key={color} className={color + ' size-3 rounded-[3px]'} />)} 4+
        </div>
      </div>
    </section>
  );
}
