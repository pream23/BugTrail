import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  Bug,
  CheckCircle2,
  Clock,
  FolderKanban,
  Plus,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import Spinner from '../components/Spinner';
import BugFormModal from '../components/BugFormModal';
import { Avatar, PriorityBadge, StatusBadge } from '../components/Badge';
import { PRIORITY_STYLES, STATUS_STYLES, timeAgo } from '../utils/format';

const DashboardPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [bugModalOpen, setBugModalOpen] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [statsRes, projRes, usersRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/projects'),
        api.get('/auth/users'),
      ]);
      setStats(statsRes.data.stats);
      setProjects(projRes.data.projects || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <Spinner label="Loading live dashboard statistics..." />;

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
        <p className="text-sm font-medium text-red-800">{error}</p>
        <button
          onClick={() => loadData()}
          className="mt-3 px-4 py-2 text-sm font-medium bg-white border border-red-300 text-red-700 rounded-lg hover:bg-red-100"
        >
          Retry
        </button>
      </div>
    );
  }

  const s = stats?.summary || {};
  const statusData = (stats?.byStatus || [])
    .filter((d) => d.count > 0)
    .map((d) => ({
      name: STATUS_STYLES[d.status]?.label || d.status,
      value: d.count,
      color: STATUS_STYLES[d.status]?.hex || '#64748b',
    }));

  const priorityData = (stats?.byPriority || []).map((d) => ({
    name: PRIORITY_STYLES[d.priority]?.label || d.priority,
    count: d.count,
    fill: PRIORITY_STYLES[d.priority]?.hex || '#64748b',
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            QA Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Welcome back, {user?.name}. Live metrics aggregated directly from MongoDB.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              if (projects.filter((p) => p.status !== 'archived').length === 0) {
                toast.info('Create an active project first before reporting a bug.');
                navigate('/projects');
                return;
              }
              setBugModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            Report Bug
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Bugs"
          value={s.totalBugs ?? 0}
          subtitle={`${s.openBugs ?? 0} open / reopened • ${s.inProgressBugs ?? 0} active`}
          icon={Bug}
          tone="indigo"
          onClick={() => navigate('/bugs')}
        />
        <StatCard
          title="Critical Open"
          value={s.criticalOpenBugs ?? 0}
          subtitle={`${s.overdueBugs ?? 0} overdue active bugs`}
          icon={AlertOctagon}
          tone="red"
          onClick={() => navigate('/bugs?priority=critical')}
        />
        <StatCard
          title="Resolution Rate"
          value={`${s.resolutionRate ?? 0}%`}
          subtitle={`${s.resolvedBugs ?? 0} resolved or closed`}
          icon={CheckCircle2}
          tone="emerald"
          onClick={() => navigate('/bugs?status=resolved,closed')}
        />
        <StatCard
          title="Active Projects"
          value={s.activeProjects ?? 0}
          subtitle={`${s.totalProjects ?? 0} total • ${s.myAssignedBugs ?? 0} assigned to you`}
          icon={FolderKanban}
          tone="sky"
          onClick={() => navigate('/projects')}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 14-Day Trend */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Bug Activity (Last 14 Days)</h2>
              <p className="text-xs text-slate-500">Newly reported vs. resolved defects</p>
            </div>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats?.trend || []} margin={{ top: 5, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="reported" name="Reported" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Donut */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Bugs by Status</h2>
            <p className="text-xs text-slate-500">Current workflow distribution</p>
          </div>
          {statusData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-400 py-12">
              No bugs recorded yet
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Priority Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Bugs by Priority</h2>
            <p className="text-xs text-slate-500">Triage urgency breakdown</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityData} margin={{ top: 5, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Bar dataKey="count" name="Bugs" radius={[8, 8, 0, 0]} maxBarSize={56}>
                  {priorityData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Project Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Project Health</h2>
              <p className="text-xs text-slate-500">Open vs. resolved bugs per project</p>
            </div>
            <Link to="/projects" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {(stats?.byProject || []).length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No project data yet. Create a project and report bugs to see metrics.
            </div>
          ) : (
            <div className="space-y-3.5">
              {stats.byProject.map((p) => {
                const pct = p.total > 0 ? Math.round((p.resolved / p.total) * 100) : 0;
                return (
                  <Link
                    key={p.projectId}
                    to={`/projects/${p.projectId}`}
                    className="block p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-slate-50/70 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.color || '#4f46e5' }}
                        />
                        <span className="text-xs font-mono font-semibold text-slate-500">{p.key}</span>
                        <span className="text-sm font-medium text-slate-900 truncate">{p.name}</span>
                      </div>
                      <span className="text-xs text-slate-500 whitespace-nowrap">
                        {p.open} open • {p.resolved} done
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Urgent Bugs, Developer Workload, Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* High/Critical Open Bugs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Priority Queue</h2>
            <Link to="/bugs?priority=critical,high" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              See all
            </Link>
          </div>
          {(stats?.urgentBugs || []).length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No high or critical open bugs.</p>
          ) : (
            <div className="space-y-3">
              {stats.urgentBugs.map((bug) => (
                <Link
                  key={bug._id}
                  to={`/bugs/${bug._id}`}
                  className="block p-3 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-slate-50 transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-mono font-semibold text-indigo-600">{bug.bugKey}</span>
                    <PriorityBadge priority={bug.priority} />
                  </div>
                  <p className="text-sm font-medium text-slate-900 line-clamp-2">{bug.title}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <StatusBadge status={bug.status} />
                    {bug.assignee ? (
                      <Avatar user={bug.assignee} size="xs" />
                    ) : (
                      <span className="text-[11px] text-slate-400">Unassigned</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Team Workload */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Assignee Workload</h2>
            <Link to="/team" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
              Team
            </Link>
          </div>
          {(stats?.developerWorkload || []).length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No bugs assigned yet.</p>
          ) : (
            <div className="space-y-3.5">
              {stats.developerWorkload.map((dev) => {
                const maxTotal = Math.max(...stats.developerWorkload.map((d) => d.total), 1);
                const activePct = (dev.active / maxTotal) * 100;
                const resolvedPct = (dev.resolved / maxTotal) * 100;
                return (
                  <div key={dev.userId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Avatar user={dev} size="xs" />
                        <span className="text-sm font-medium text-slate-800 truncate">{dev.name}</span>
                      </div>
                      <span className="text-xs text-slate-500 whitespace-nowrap">
                        {dev.active} active / {dev.total}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden flex">
                      <div className="h-full bg-indigo-500" style={{ width: `${activePct}%` }} />
                      <div className="h-full bg-emerald-400" style={{ width: `${resolvedPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          {(stats?.recentActivity || []).length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Activity history will appear here.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto scrollbar-thin pr-1">
              {stats.recentActivity.map((act) => (
                <div key={act._id} className="flex items-start gap-2.5 text-xs">
                  <Avatar user={act.actor} size="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-700 leading-snug">
                      <span className="font-semibold text-slate-900">{act.actor?.name || 'User'}</span>{' '}
                      {act.summary}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{timeAgo(act.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <BugFormModal
        open={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        onSaved={() => loadData(true)}
        projects={projects}
        users={users}
      />
    </div>
  );
};

export default DashboardPage;
