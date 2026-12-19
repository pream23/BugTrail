import React from 'react';
import {
  STATUS_STYLES,
  PRIORITY_STYLES,
  SEVERITY_STYLES,
  ROLE_STYLES,
  getInitials,
} from '../utils/format';

export const StatusBadge = ({ status, showDot = true }) => {
  const s = STATUS_STYLES[status] || STATUS_STYLES.open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${s.bg} ${s.text} ${s.ring}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />}
      {s.label}
    </span>
  );
};

export const PriorityBadge = ({ priority }) => {
  const p = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset whitespace-nowrap ${p.bg} ${p.text} ${p.ring}`}
    >
      {p.label}
    </span>
  );
};

export const SeverityBadge = ({ severity }) => {
  const s = SEVERITY_STYLES[severity] || SEVERITY_STYLES.major;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${s.bg} ${s.text} ${s.ring}`}
    >
      {s.label}
    </span>
  );
};

export const RoleBadge = ({ role }) => {
  const r = ROLE_STYLES[role] || ROLE_STYLES.tester;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap ${r.bg} ${r.text} ${r.ring}`}
    >
      {r.label}
    </span>
  );
};

export const Avatar = ({ user, size = 'sm' }) => {
  const dims =
    size === 'xs'
      ? 'w-6 h-6 text-[10px]'
      : size === 'lg'
      ? 'w-10 h-10 text-sm'
      : 'w-7 h-7 text-xs';

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0 select-none ${dims}`}
      style={{ backgroundColor: user?.avatarColor || '#4f46e5' }}
      title={user?.name || 'User'}
    >
      {getInitials(user?.name)}
    </span>
  );
};
