import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BarChart3, TrendingUp, Clock, Code2, Award } from 'lucide-react';
import { Card } from '../ui/Card';
import { cn } from '../../utils/cn';

const CustomChartTooltip = ({ active, payload, label, mode }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-200/90 dark:border-[#24324E] bg-white/95 dark:bg-[#11182B]/95 backdrop-blur-md p-3 shadow-xl text-xs space-y-1.5 z-50">
        <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC] border-b border-slate-100 dark:border-[#24324E] pb-1">{label}</p>
        {payload.map((entry, index) => (
          <div key={`item-${index}`} className="flex items-center justify-between gap-3 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-slate-500 dark:text-[#B4BFD6]">{entry.name}:</span>
            </div>
            <span className="font-mono font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {entry.value}
              {mode === 'study' ? ' hrs' : mode === 'assessment' ? '%' : ' problems'}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const ActivityAnalyticsChart = ({ data = [] }) => {
  const [chartMode, setChartMode] = useState('all');

  return (
    <Card className="p-4 sm:p-5 rounded-2xl sm:rounded-xl space-y-4 border-slate-200/90 dark:border-[#24324E] bg-white dark:bg-[#11182B] shadow-xs dashboard-card-hover">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-[#24324E]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">Weekly Activity Velocity</h3>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">Study hours and Monaco DSA problem consistency</p>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#151E35] p-1 rounded-xl border border-slate-200/90 dark:border-[#24324E] w-full sm:w-auto overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'Combined', icon: TrendingUp },
            { id: 'study', label: 'Hours', icon: Clock },
            { id: 'coding', label: 'DSA', icon: Code2 },
            { id: 'assessment', label: 'Score %', icon: Award },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = chartMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setChartMode(tab.id)}
                className={cn(
                  'flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0',
                  isActive
                    ? 'bg-indigo-600 text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-[#B4BFD6] hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chart */}
      <div className="w-full h-60 sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'coding' ? (
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" opacity={0.6} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <Tooltip content={<CustomChartTooltip mode="coding" />} />
              <Bar dataKey="dsaProblems" name="DSA Problems" fill="#6366F1" radius={[6, 6, 0, 0]} />
            </BarChart>
          ) : chartMode === 'assessment' ? (
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" opacity={0.6} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <YAxis domain={[60, 100]} tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <Tooltip content={<CustomChartTooltip mode="assessment" />} />
              <Line type="monotone" dataKey="assessmentScore" name="Benchmark %" stroke="#10B981" strokeWidth={2.5} dot={{ r: 3, fill: '#10B981' }} />
            </LineChart>
          ) : chartMode === 'study' ? (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" opacity={0.6} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <Tooltip content={<CustomChartTooltip mode="study" />} />
              <Area type="monotone" dataKey="studyHours" name="Study Hours" stroke="#6366F1" strokeWidth={2} fillOpacity={1} fill="url(#studyGrad)" />
            </AreaChart>
          ) : (
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorStudy" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366F1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="colorDsa" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" opacity={0.6} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} stroke="#334155" />
              <Tooltip content={<CustomChartTooltip mode="all" />} />
              <Area type="monotone" dataKey="studyHours" name="Study Hours" stroke="#6366F1" strokeWidth={2} fillOpacity={1} fill="url(#colorStudy)" />
              <Area type="monotone" dataKey="dsaProblems" name="DSA Solves" stroke="#10B981" strokeWidth={2} fillOpacity={1} fill="url(#colorDsa)" />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>
    </Card>
  );
};

export default ActivityAnalyticsChart;
