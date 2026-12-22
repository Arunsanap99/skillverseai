/**
 * SkillVerse AI — Portfolio Analytics Dashboard (Phase 3)
 *
 * Displays real analytics for a published portfolio: total views, unique
 * visitors, project clicks, GitHub clicks, resume downloads, daily series,
 * and recent events. Empty states shown when no data exists.
 */

import React, { useEffect, useState } from 'react';
import { usePortfolioStore } from '../../stores/usePortfolioStore';
import { portfolioApi } from '../../services/portfolioApi';
import { Card } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Eye, AlertCircle, TrendingUp, Users, Download, Link, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../utils/cn';

const formatNumber = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));

const StatCard = ({ title, value, label, icon, trend }) => (
  <Card className="p-4">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{title}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">{value}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
        </div>
        {trend && (
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 tabular-nums">
            {trend}
          </p>
        )}
      </div>
      <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
        {icon}
      </div>
    </div>
  </Card>
);

export const PortfolioAnalytics = ({ portfolioId }) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  const { fetchPublishedPortfolios } = usePortfolioStore();

  const load = async () => {
    if (!portfolioId) return;
    setLoading(true);
    try {
      const [statsRes, eventsRes] = await Promise.all([
        portfolioApi.getAnalyticsStats(portfolioId, { dateFrom, dateTo }),
        portfolioApi.getAnalyticsEvents(portfolioId, { limit: 50 }),
      ]);
      setStats(statsRes?.data || null);
      setEvents(eventsRes?.data?.events || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [portfolioId, dateFrom, dateTo]);

  const dailyLabels = stats?.dailySeries?.slice(-7).map((d) => d.date) || [];
  const dailyViews = stats?.dailySeries?.slice(-7).map((d) => d.views) || [];

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Portfolio Analytics</h2>
          <Button size="sm" onClick={load} disabled={loading}>
            <Clock className="h-3 w-3 mr-1.5" /> Refresh
          </Button>
        </div>
        <EmptyState
          icon={<AlertCircle className="h-6 w-6 text-slate-400" />}
          title="No analytics data yet"
          description="Analytics appear once visitors view your published portfolio. Publish your portfolio and share the link to start tracking."
          actionLabel="Refresh"
          onAction={load}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Portfolio Analytics</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real data from your published portfolio. Bots and repeat visitors are filtered out.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Input
            placeholder="From date"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full sm:w-44 text-xs"
          />
          <Input
            placeholder="To date"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full sm:w-44 text-xs"
          />
          <Button size="sm" onClick={load} disabled={loading}>
            <Clock className="h-3 w-3 mr-1.5" /> Refresh
          </Button>
        </div>
      </div>

      {/* Key metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total views"
          value={formatNumber(stats.totalViews)}
          label="page views"
          icon={<Eye className="h-5 w-5" />}
        />
        <StatCard
          title="Unique visitors"
          value={formatNumber(stats.uniqueVisitors)}
          label="distinct visitors"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          title="Project clicks"
          value={formatNumber(stats.projectClicks)}
          label="projects explored"
          icon={<Link className="h-5 w-5" />}
        />
        <StatCard
          title="Resume downloads"
          value={formatNumber(stats.resumeDownloads)}
          label="CV downloads"
          icon={<Download className="h-5 w-5" />}
        />
      </div>

      {/* Daily series (mini chart as bars) */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Views over time</h3>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">Last 7 days</span>
        </div>
        <div className="flex items-end gap-1 h-24">
          {dailyLabels.map((day, i) => {
            const value = dailyViews[i] || 0;
            const max = Math.max(...dailyViews, 1);
            const height = max === 0 ? 0 : Math.max(4, (value / max) * 100);
            return (
              <div
                key={day}
                className="flex flex-col items-center gap-1"
                title={`${day}: ${value} views`}
              >
                <div
                  className="w-full rounded-t-sm bg-indigo-600"
                  style={{ height: `${height}%` }}
                />
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate w-16">{day.slice(5)}</span>
              </div>
            );
          })}
          {dailyLabels.length === 0 && (
            <div className="flex h-full items-center justify-center">
              <EmptyState
                icon={null}
                title="No views yet"
                description="Share your published portfolio link to start tracking views."
                className="h-24 w-full p-0 border-0 bg-transparent"
              />
            </div>
          )}
        </div>
      </Card>

      {/* Recent events */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Recent activity</h3>
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            {events.length} events
          </span>
        </div>
        {events.length === 0 ? (
          <EmptyState
            icon={<TrendingUp className="h-6 w-6 text-slate-400" />}
            title="No activity yet"
            description="Visitor events will appear here as people interact with your portfolio."
            className="h-48 p-0 border-0 bg-transparent"
          />
        ) : (
          <div className="space-y-2">
            {events.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                    ev.eventType === 'page_view' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' :
                    ev.eventType === 'github_click' ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
                    ev.eventType === 'project_click' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' :
                    'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
                  )}>
                    {ev.eventType.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(ev.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <span className="text-xs text-slate-400 dark:text-slate-500">{ev.path || '-'}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default PortfolioAnalytics;
