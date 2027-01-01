const DAY_MS = 86400000;
export const DEFAULT_JOB_MAX_STALE_DAYS = 30;
export const DEFAULT_EXPIRED_DELETE_AFTER_DAYS = 30;

export const getJobMaxStaleDays = () => {
  const n = Number(process.env.JOB_MAX_STALE_DAYS);
  return Number.isFinite(n) && n >= 1 ? n : DEFAULT_JOB_MAX_STALE_DAYS;
};

export const getExpiredDeleteAfterDays = () => {
  const n = Number(process.env.JOB_EXPIRED_DELETE_AFTER_DAYS);
  return Number.isFinite(n) && n >= 1 ? n : DEFAULT_EXPIRED_DELETE_AFTER_DAYS;
};

const parseTimestampMs = (raw) => {
  if (!raw) return null;
  const value = typeof raw === 'string' ? raw.trim() : raw;
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? Date.parse(value + 'T23:59:59.999+05:30') + 1
    : typeof value.toMillis === 'function' ? value.toMillis()
      : typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
};

export function jobExpiryMs(job) {
  const deadline = job?.applicationDeadline || job?.deadline || job?.validThrough;
  if (!deadline) return null;
  // Date-only listings accept applications throughout the last day in India.
  return parseTimestampMs(deadline);
}

export function isJobStale(job, now = Date.now(), maxStaleDays = getJobMaxStaleDays()) {
  const seenMs =
    parseTimestampMs(job?.lastSeenAt) ??
    parseTimestampMs(job?.lastVerifiedAt) ??
    parseTimestampMs(job?.firstSeenAt) ??
    parseTimestampMs(job?.postedAt);
  if (seenMs === null) return false;
  return now - seenMs > maxStaleDays * DAY_MS;
}

export function isHiringExpired(job, now = Date.now()) {
  const end = jobExpiryMs(job);
  return (
    job?.status === 'expired' ||
    job?.status === 'closed' ||
    (end !== null && end <= now) ||
    isJobStale(job, now)
  );
}

/**
 * Jobs are NEVER deleted while active or immediately after expiry.
 * Only jobs already marked expired/closed whose expiry timestamp is at least
 * `retentionDays` (default 30 days) old are eligible for permanent deletion.
 */
export function shouldDeleteExpiredJob(job, now = Date.now(), retentionDays = getExpiredDeleteAfterDays()) {
  if (!job || (job.status !== 'expired' && job.status !== 'closed')) return false;
  const expiredAtMs = parseTimestampMs(job.expiredAt) ?? jobExpiryMs(job);
  if (expiredAtMs === null || expiredAtMs > now) return false;
  return now - expiredAtMs >= retentionDays * DAY_MS;
}
