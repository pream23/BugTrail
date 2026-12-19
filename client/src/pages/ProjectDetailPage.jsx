import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Plus } from 'lucide-react';
import api, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import BugFormModal from '../components/BugFormModal';
import ProjectFormModal from '../components/ProjectFormModal';
import { Avatar, PriorityBadge, RoleBadge, StatusBadge } from '../components/Badge';
import { timeAgo } from '../utils/format';

const ProjectDetailPage = () => {
  const { id } = useParams();
  const { isAdmin } = useAuth();

  const [project, setProject] = useState(null);
  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, bugsRes, allProjRes, usersRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get('/bugs', { params: { project: id, limit: 50 } }),
        api.get('/projects'),
        api.get('/auth/users'),
      ]);
      setProject(projRes.data.project);
      setBugs(bugsRes.data.bugs || []);
      setProjects(allProjRes.data.projects || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load project.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <Spinner label="Loading project workspace..." />;

  if (error || !project) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p className="text-sm text-red-700 font-medium">{error || 'Project not found.'}</p>
        <Link to="/projects" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
          <ArrowLeft className="w-4 h-4" /> Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="space-y-2">
          <Link to="/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600">
            <ArrowLeft className="w-3.5 h-3.5" /> Projects
          </Link>
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl text-white font-mono text-xs font-bold flex items-center justify-center shrink-0"
              style={{ backgroundColor: project.color || '#4f46e5' }}
            >
              {project.key.slice(0, 4)}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{project.name}</h1>
              <p className="text-sm text-slate-500">{project.description || 'No description provided.'}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              <Edit3 className="w-4 h-4" /> Edit
            </button>
          )}
          {project.status === 'active' && (
            <button
              type="button"
              onClick={() => setBugModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
            >
              <Plus className="w-4 h-4" /> Report Bug
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Bugs', value: project.stats?.totalBugs || 0, color: 'text-slate-900' },
          { label: 'Open Active', value: project.stats?.openBugs || 0, color: 'text-sky-700' },
          { label: 'Resolved / Closed', value: project.stats?.resolvedBugs || 0, color: 'text-emerald-700' },
          { label: 'Critical Open', value: project.stats?.criticalBugs || 0, color: 'text-red-700' },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{item.label}</p>
            <p className={`mt-1 text-2xl font-bold ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bugs list */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Project Bugs ({bugs.length})</h2>
            <Link to={`/bugs?project=${project._id}`} className="text-xs font-semibold text-indigo-600 hover:underline">
              Open in Bugs view →
            </Link>
          </div>
          {bugs.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-12">No bugs reported in this project yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {bugs.map((b) => (
                <Link
                  key={b._id}
                  to={`/bugs/${b._id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-600">{b.bugKey}</span>
                      <span className="text-sm font-medium text-slate-900 truncate">{b.title}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={b.priority} />
                    <StatusBadge status={b.status} />
                    {b.assignee && <Avatar user={b.assignee} size="xs" />}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Members & Activity */}
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Team Members ({project.members?.length || 0})
            </h2>
            <div className="space-y-2.5">
              {(project.members || []).map((m) => (
                <div key={m._id} className="flex items-center gap-2.5">
                  <Avatar user={m} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 truncate">{m.name}</p>
                    <p className="text-xs text-slate-500 truncate">{m.jobTitle || m.email}</p>
                  </div>
                  <RoleBadge role={m.role} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">Recent Activity</h2>
            {(project.recentActivity || []).length === 0 ? (
              <p className="text-xs text-slate-400">No recent activity.</p>
            ) : (
              <div className="space-y-3">
                {project.recentActivity.slice(0, 8).map((a) => (
                  <div key={a._id} className="flex items-start gap-2.5 text-xs">
                    <Avatar user={a.actor} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-slate-700 leading-snug">
                        <span className="font-semibold text-slate-900">{a.actor?.name}</span> {a.summary}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{timeAgo(a.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <BugFormModal
        open={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        onSaved={() => loadData()}
        projects={projects}
        users={users}
        defaultProjectId={project._id}
      />

      <ProjectFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        onSaved={() => loadData()}
        project={project}
        users={users}
      />
    </div>
  );
};

export default ProjectDetailPage;
