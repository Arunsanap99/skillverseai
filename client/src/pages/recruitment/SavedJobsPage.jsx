import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { RecruitmentNavTabs } from '../../components/recruitment/RecruitmentNavTabs';
import { JobCard } from '../../components/recruitment/JobCard';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

export default function SavedJobsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    recruitmentService.getSavedJobs().then((list) => {
      setItems(list);
      setLoading(false);
    });
  }, []);

  const handleToggleSave = async (job) => {
    const res = await recruitmentService.toggleSaveJob(job);
    setItems(res.items);
    toast.success(res.saved ? 'Job saved' : 'Removed from saved jobs');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Saved Jobs"
        description="Track bookmarked roles and jump straight to official application pages."
        breadcrumbs={[{ label: 'Recruitment', path: '/app/recruitment' }, { label: 'Saved Jobs' }]}
      />

      <RecruitmentNavTabs />

      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading saved jobs...</Card>
      ) : items.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <Bookmark className="w-9 h-9 text-indigo-500 mx-auto" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F6FC]">No saved jobs yet</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Bookmark any role from Explore Jobs to keep track of it here.
          </p>
          <Link to="/app/recruitment/jobs" className="inline-block pt-1">
            <Button size="sm">Explore Jobs</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map((job) => (
            <JobCard
              key={job.jobId || job.id}
              job={job}
              isSaved
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
