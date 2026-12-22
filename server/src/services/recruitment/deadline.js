export function jobExpiryMs(job) {
  const deadline = job.applicationDeadline || job.deadline || job.validThrough;
  if (!deadline) return null;
  // Date-only listings accept applications throughout the last day in India.
  const value = typeof deadline === 'string' ? deadline.trim() : deadline;
  const ms = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? Date.parse(value + 'T23:59:59.999+05:30') + 1
    : typeof value.toMillis === 'function' ? value.toMillis()
      : typeof value === 'number' ? value : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export function isHiringExpired(job, now = Date.now()) {
  const end = jobExpiryMs(job);
  return job.status === 'expired' || job.status === 'closed' || (end !== null && end <= now);
}
