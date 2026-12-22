import { useEffect, useMemo, useState } from 'react';

export function useActiveJobs(jobs) {
  const [now, setNow] = useState(Date.now);
  const active = useMemo(() => jobs.filter(job =>
    job.status !== 'expired' && job.status !== 'closed' &&
    (job.expiresAtMs == null || job.expiresAtMs > now)
  ), [jobs, now]);
  const next = active.reduce((end, job) => Math.min(end, job.expiresAtMs ?? Infinity), Infinity);
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const refresh = () => setNow(Date.now());
    const timer = setTimeout(refresh, Math.min(2147483647, Math.max(0, next - Date.now())));
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [next, now]);
  return active;
}
