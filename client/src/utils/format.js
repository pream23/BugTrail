export const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'in_review', label: 'In Review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
  { value: 'reopened', label: 'Reopened' },
];

export const PRIORITY_OPTIONS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const SEVERITY_OPTIONS = [
  { value: 'blocker', label: 'Blocker' },
  { value: 'critical', label: 'Critical' },
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
];

export const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'tester', label: 'Tester' },
  { value: 'developer', label: 'Developer' },
];

export const STATUS_STYLES = {
  open: { label: 'Open', bg: 'bg-sky-50', text: 'text-sky-700', ring: 'ring-sky-200', dot: 'bg-sky-500', hex: '#0284c7' },
  in_progress: { label: 'In Progress', bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-200', dot: 'bg-amber-500', hex: '#d97706' },
  in_review: { label: 'In Review', bg: 'bg-violet-50', text: 'text-violet-700', ring: 'ring-violet-200', dot: 'bg-violet-500', hex: '#7c3aed' },
  resolved: { label: 'Resolved', bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', dot: 'bg-emerald-500', hex: '#059669' },
  closed: { label: 'Closed', bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200', dot: 'bg-slate-400', hex: '#64748b' },
  reopened: { label: 'Reopened', bg: 'bg-rose-50', text: 'text-rose-700', ring: 'ring-rose-200', dot: 'bg-rose-500', hex: '#e11d48' },
};

export const PRIORITY_STYLES = {
  critical: { label: 'Critical', bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-200', hex: '#dc2626' },
  high: { label: 'High', bg: 'bg-orange-50', text: 'text-orange-700', ring: 'ring-orange-200', hex: '#ea580c' },
  medium: { label: 'Medium', bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-200', hex: '#d97706' },
  low: { label: 'Low', bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200', hex: '#64748b' },
};

export const SEVERITY_STYLES = {
  blocker: { label: 'Blocker', bg: 'bg-rose-100', text: 'text-rose-800', ring: 'ring-rose-200' },
  critical: { label: 'Critical', bg: 'bg-red-50', text: 'text-red-700', ring: 'ring-red-200' },
  major: { label: 'Major', bg: 'bg-amber-50', text: 'text-amber-700', ring: 'ring-amber-200' },
  minor: { label: 'Minor', bg: 'bg-slate-100', text: 'text-slate-600', ring: 'ring-slate-200' },
};

export const ROLE_STYLES = {
  admin: { label: 'Admin', bg: 'bg-indigo-50', text: 'text-indigo-700', ring: 'ring-indigo-200' },
  tester: { label: 'Tester', bg: 'bg-cyan-50', text: 'text-cyan-700', ring: 'ring-cyan-200' },
  developer: { label: 'Developer', bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200' },
};

export const PROJECT_COLORS = [
  '#4f46e5',
  '#0891b2',
  '#059669',
  '#7c3aed',
  '#ea580c',
  '#db2777',
  '#2563eb',
  '#475569',
];

export const getInitials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || '?';

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(dateStr);
};

export const isOverdue = (bug) => {
  if (!bug?.dueDate) return false;
  if (['resolved', 'closed'].includes(bug.status)) return false;
  return new Date(bug.dueDate).getTime() < Date.now();
};
