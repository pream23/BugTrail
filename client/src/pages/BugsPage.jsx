import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bug,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Kanban,
  List,
  MessageSquare,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import api, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import BugFormModal from '../components/BugFormModal';
import { Avatar, PriorityBadge, SeverityBadge, StatusBadge } from '../components/Badge';
import {
  PRIORITY_OPTIONS,
  SEVERITY_OPTIONS,
  STATUS_OPTIONS,
  STATUS_STYLES,
  formatDate,
  isOverdue,
} from '../utils/format';

const BugsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [bugs, setBugs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1, limit: 15 });
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // table | board
  const [bugModalOpen, setBugModalOpen] = useState(false);

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    project: searchParams.get('project') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    severity: searchParams.get('severity') || '',
    assignee: searchParams.get('assignee') || '',
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: searchParams.get('sortOrder') || 'desc',
    page: Number(searchParams.get('page')) || 1,
  });

  // Sync URL query params if user searched from top bar
  useEffect(() => {
    const q = searchParams.get('search') || '';
    const p = searchParams.get('priority') || '';
    const st = searchParams.get('status') || '';
    if (q !== filters.search) {
      setSearchInput(q);
      setFilters((prev) => ({ ...prev, search: q, page: 1 }));
    } else if (p !== filters.priority && searchParams.has('priority')) {
      setFilters((prev) => ({ ...prev, priority: p, page: 1 }));
    } else if (st !== filters.status && searchParams.has('status')) {
      setFilters((prev) => ({ ...prev, status: st, page: 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Load reference data once
  useEffect(() => {
    Promise.all([api.get('/projects'), api.get('/auth/users')])
      .then(([projRes, usersRes]) => {
        setProjects(projRes.data.projects || []);
        setUsers(usersRes.data.users || []);
      })
      .catch(() => {});
  }, []);

  const loadBugs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: viewMode === 'board' ? 1 : filters.page,
        limit: viewMode === 'board' ? 100 : 15,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };
      if (filters.search) params.search = filters.search;
      if (filters.project) params.project = filters.project;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.severity) params.severity = filters.severity;
      if (filters.assignee) params.assignee = filters.assignee;

      const res = await api.get('/bugs', { params });
      setBugs(res.data.bugs || []);
      setPagination(res.data.pagination || { total: 0, page: 1, totalPages: 1, limit: 15 });
    } catch (err) {
      toast.error(extractError(err, 'Failed to load bugs.'));
    } finally {
      setLoading(false);
    }
  }, [filters, viewMode, toast]);

  useEffect(() => {
    loadBugs();
  }, [loadBugs]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: key === 'page' ? value : 1 }));
  };

  const applySearch = (e) => {
    e.preventDefault();
    const val = searchInput.trim();
    updateFilter('search', val);
    const next = new URLSearchParams(searchParams);
    if (val) next.set('search', val);
    else next.delete('search');
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      project: '',
      status: '',
      priority: '',
      severity: '',
      assignee: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
    });
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.project || filters.status || filters.priority || filters.severity || filters.assignee
  );

  const quickStatusChange = async (bugId, nextStatus) => {
    try {
      const res = await api.patch(`/bugs/${bugId}/status`, { status: nextStatus });
      setBugs((prev) => prev.map((b) => (b._id === bugId ? { ...b, ...res.data.bug } : b)));
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const quickAssign = async (bugId, assigneeId) => {
    try {
      const res = await api.patch(`/bugs/${bugId}/assign`, { assignee: assigneeId || null });
      setBugs((prev) => prev.map((b) => (b._id === bugId ? { ...b, ...res.data.bug } : b)));
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const selectCls =
    'px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bugs</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {pagination.total} total issue{pagination.total === 1 ? '' : 's'} matching current filters
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="inline-flex bg-slate-200/70 p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${
                viewMode === 'board' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Board
            </button>
          </div>
          <button
            type="button"
            onClick={() => setBugModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Report Bug
          </button>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <form onSubmit={applySearch} className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search key, title, description, label, or environment..."
              className="w-full pl-9 pr-20 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800"
            >
              Search
            </button>
          </form>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':');
                setFilters((p) => ({ ...p, sortBy, sortOrder, page: 1 }));
              }}
              className={selectCls}
            >
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="updatedAt:desc">Recently updated</option>
              <option value="dueDate:asc">Due date soonest</option>
              <option value="title:asc">Title (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select value={filters.project} onChange={(e) => updateFilter('project', e.target.value)} className={selectCls}>
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>{p.key} — {p.name}</option>
            ))}
          </select>

          <select value={filters.status} onChange={(e) => updateFilter('status', e.target.value)} className={selectCls}>
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <select value={filters.priority} onChange={(e) => updateFilter('priority', e.target.value)} className={selectCls}>
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <select value={filters.severity} onChange={(e) => updateFilter('severity', e.target.value)} className={selectCls}>
            <option value="">All Severities</option>
            {SEVERITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          <select value={filters.assignee} onChange={(e) => updateFilter('assignee', e.target.value)} className={selectCls}>
            <option value="">Any Assignee</option>
            <option value="me">Assigned to me</option>
            <option value="unassigned">Unassigned</option>
            {users.map((u) => (
              <option key={u._id} value={u._id}>{u.name}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <Spinner label="Fetching bugs from database..." />
      ) : bugs.length === 0 ? (
        <EmptyState
          icon={Bug}
          title={hasActiveFilters ? 'No bugs match your filters' : 'No bugs reported yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting or clearing your search and filter criteria.'
              : 'Report your first bug to kick off QA triage and tracking.'
          }
          action={
            hasActiveFilters ? (
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
              >
                Clear Filters
              </button>
            ) : (
              <button
                onClick={() => setBugModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
              >
                <Plus className="w-4 h-4" /> Report Bug
              </button>
            )
          }
        />
      ) : viewMode === 'table' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-3 whitespace-nowrap">Key</th>
                  <th className="py-3 px-3 min-w-[200px]">Title & Project</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 whitespace-nowrap">Priority</th>
                  <th className="py-3 px-3 whitespace-nowrap">Severity</th>
                  <th className="py-3 px-3 whitespace-nowrap">Assignee</th>
                  <th className="py-3 px-3 whitespace-nowrap">Due</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {bugs.map((bug) => {
                  const overdue = isOverdue(bug);
                  const canQuickAssign =
                    user?.role === 'admin' ||
                    user?.role === 'tester' ||
                    (!bug.assignee && user?.role === 'developer');
                  return (
                    <tr key={bug._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <Link
                          to={`/bugs/${bug._id}`}
                          className="font-mono text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          {bug.bugKey}
                        </Link>
                      </td>
                      <td className="py-3 px-3 align-top">
                        <Link
                          to={`/bugs/${bug._id}`}
                          className="font-medium text-slate-900 hover:text-indigo-700 line-clamp-1"
                        >
                          {bug.title}
                        </Link>
                        <div className="mt-1 flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: bug.project?.color || '#4f46e5' }}
                            />
                            {bug.project?.name}
                          </span>
                          {(bug.labels || []).slice(0, 3).map((l) => (
                            <span
                              key={l}
                              className="px-1.5 py-0.5 text-[10px] font-medium bg-slate-100 text-slate-600 rounded"
                            >
                              {l}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <select
                          value={bug.status}
                          onChange={(e) => quickStatusChange(bug._id, e.target.value)}
                          className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-2 py-1 focus:border-indigo-400 outline-none cursor-pointer whitespace-nowrap"
                          aria-label={`Change status for ${bug.bugKey}`}
                        >
                          {STATUS_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <PriorityBadge priority={bug.priority} />
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <SeverityBadge severity={bug.severity} />
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        {canQuickAssign ? (
                          <div className="flex items-center gap-1.5">
                            {bug.assignee && <Avatar user={bug.assignee} size="xs" />}
                            <select
                              value={bug.assignee?._id || ''}
                              onChange={(e) => quickAssign(bug._id, e.target.value)}
                              className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 focus:border-indigo-400 outline-none max-w-[125px]"
                              aria-label={`Assign ${bug.bugKey}`}
                            >
                              <option value="">Unassigned</option>
                              {users
                                .filter((u) =>
                                  user?.role === 'developer'
                                    ? u._id === user._id
                                    : u.isActive !== false
                                )
                                .map((u) => (
                                  <option key={u._id} value={u._id}>{u.name}</option>
                                ))}
                            </select>
                          </div>
                        ) : bug.assignee ? (
                          <div className="flex items-center gap-2">
                            <Avatar user={bug.assignee} size="xs" />
                            <span className="text-xs text-slate-700 truncate">{bug.assignee.name}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs ${
                            overdue ? 'text-red-600 font-semibold' : 'text-slate-500'
                          }`}
                        >
                          {bug.dueDate && <Calendar className="w-3 h-3" />}
                          {formatDate(bug.dueDate)}
                        </span>
                      </td>
                      <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                        <Link
                          to={`/bugs/${bug._id}`}
                          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          {bug.commentCount || 0}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
              <p className="text-xs text-slate-500">
                Page <span className="font-semibold text-slate-700">{pagination.page}</span> of{' '}
                <span className="font-semibold text-slate-700">{pagination.totalPages}</span> ({pagination.total} bugs)
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => updateFilter('page', pagination.page - 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => updateFilter('page', pagination.page + 1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Kanban Board View */
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
          {STATUS_OPTIONS.map((col) => {
            const colBugs = bugs.filter((b) => b.status === col.value);
            const st = STATUS_STYLES[col.value];
            return (
              <div
                key={col.value}
                className="w-72 shrink-0 bg-slate-100/80 border border-slate-200 rounded-2xl p-3 flex flex-col max-h-[72vh]"
              >
                <div className="flex items-center justify-between px-1 pb-2.5 mb-2 border-b border-slate-200/80">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                      {col.label}
                    </h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                    {colBugs.length}
                  </span>
                </div>

                <div className="space-y-2.5 overflow-y-auto scrollbar-thin pr-0.5 flex-1">
                  {colBugs.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No bugs</p>
                  ) : (
                    colBugs.map((bug) => (
                      <Link
                        key={bug._id}
                        to={`/bugs/${bug._id}`}
                        className="block bg-white rounded-xl border border-slate-200 p-3 shadow-xs hover:border-indigo-300 hover:shadow-sm transition-all"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-[11px] font-semibold text-indigo-600">
                            {bug.bugKey}
                          </span>
                          <PriorityBadge priority={bug.priority} />
                        </div>
                        <p className="text-sm font-medium text-slate-900 line-clamp-2 leading-snug">
                          {bug.title}
                        </p>
                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                          <span className="truncate max-w-[130px]">{bug.project?.name}</span>
                          <div className="flex items-center gap-2">
                            {bug.commentCount > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <MessageSquare className="w-3 h-3" /> {bug.commentCount}
                              </span>
                            )}
                            {bug.assignee ? <Avatar user={bug.assignee} size="xs" /> : <span className="text-slate-300">—</span>}
                          </div>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <BugFormModal
        open={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        onSaved={() => loadBugs()}
        projects={projects}
        users={users}
        defaultProjectId={filters.project}
      />
    </div>
  );
};

export default BugsPage;
