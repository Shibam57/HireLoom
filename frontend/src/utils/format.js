export function formatSalary(range) {
  if (!range || (range.min == null && range.max == null)) return '';
  const currency = /^[A-Z]{3}$/.test(range.currency || '') ? range.currency : 'USD';
  const format = amount => new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  if (range.min != null && range.max != null) return `${format(range.min)} – ${format(range.max)}`;
  return range.min != null ? `${format(range.min)}+` : `Up to ${format(range.max)}`;
}
export function isJobOpen(job, now = Date.now()) {
  return job?.status === 'Active' && (!job.deadline || new Date(job.deadline).getTime() >= now);
}
export function resumeError(file) {
  if (!file) return '';
  if (!/\.(pdf|doc|docx)$/i.test(file.name)) return 'Select a PDF, DOC or DOCX file.';
  if (!file.size || file.size > 5 * 1024 * 1024) return 'Resume must be non-empty and no larger than 5 MB.';
  return '';
}
export function analysisScore(application, field) {
  if (application.analysisStatus === 'pending') return 'Pending';
  if (application.analysisStatus === 'failed') return 'Unavailable';
  return Number.isFinite(application[field]) ? `${application[field]}%` : '—';
}
