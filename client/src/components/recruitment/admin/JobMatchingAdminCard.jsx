import React, { useEffect, useState } from 'react';
import { Sparkles, RefreshCw, Power } from 'lucide-react';
import { Card } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { jobMatchingApi } from '../../../services/jobMatchingService';
import { toast } from 'sonner';

export const JobMatchingAdminCard = ({ refreshTick = 0 }) => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const res = await jobMatchingApi.getAdminAnalytics();
      setAnalytics(res);
    } catch {
      // Admin analytics only available to authorized admins
    }
  };

  useEffect(() => {
    load();
  }, [refreshTick]);

  if (!analytics) return null;

  const handleToggle = async () => {
    setLoading(true);
    try {
      const enabled = analytics.engineStatus !== 'operational';
      await jobMatchingApi.updateAdminConfig({ enabled });
      toast.success(`Job Matching Engine ${enabled ? 'enabled' : 'paused'}`);
      await load();
    } catch {
      toast.error('Failed to update matching engine config');
    } finally {
      setLoading(false);
    }
  };

  const handleReprocess = async () => {
    setLoading(true);
    try {
      const res = await jobMatchingApi.reprocessJobs();
      toast.success(`Reprocessed ${res?.reprocessedCount || 0} active jobs`);
      await load();
    } catch {
      toast.error('Failed to reprocess jobs');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-5 mt-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F4F6FC]">
              AI Job Matching Engine Management
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#B4BFD6]">
              Status: <strong className="capitalize">{analytics.engineStatus}</strong> · Version{' '}
              {analytics.config?.algorithmVersion || 'hybrid-v1.0'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleToggle} disabled={loading} className="h-8 gap-1.5 text-xs">
            <Power className="w-3.5 h-3.5" />
            <span>{analytics.engineStatus === 'operational' ? 'Pause Engine' : 'Enable Engine'}</span>
          </Button>
          <Button size="sm" onClick={handleReprocess} disabled={loading} className="h-8 gap-1.5 text-xs">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Reprocess Jobs</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Candidate Profiles', val: analytics.totalCandidateProfiles },
          { label: 'Analyzed Jobs', val: analytics.totalAnalyzedJobs },
          { label: 'Active Jobs Indexed', val: analytics.activeAnalyzedJobs },
          { label: 'Tracked Applications', val: analytics.totalTrackedApplications },
        ].map((st) => (
          <div key={st.label} className="p-3 rounded-xl border border-slate-200 dark:border-[#24324E] bg-slate-50/70 dark:bg-[#151E35]">
            <span className="text-[11px] text-slate-500 dark:text-[#B4BFD6]">{st.label}</span>
            <p className="text-lg font-bold font-mono text-slate-900 dark:text-[#F4F6FC]">{st.val}</p>
          </div>
        ))}
      </div>

      {analytics.topRequestedSkills?.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-[#B4BFD6] mr-1">Top Requested Skills:</span>
          {analytics.topRequestedSkills.map((s) => (
            <span
              key={s.skill}
              className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-500/10 text-indigo-600 dark:text-[#8DA2FF] border border-indigo-500/20"
            >
              {s.skill} ({s.count})
            </span>
          ))}
        </div>
      )}
    </Card>
  );
};
