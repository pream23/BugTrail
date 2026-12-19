import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  Edit3,
  FolderKanban,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import api, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import ProjectFormModal from '../components/ProjectFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { Avatar } from '../components/Badge';

const ProjectsPage = () => {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const [projRes, usersRes] = await Promise.all([
        api.get('/projects', { params }),
        api.get('/auth/users'),
      ]);
      setProjects(projRes.data.projects || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      toast.error(extractError(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await api.delete(`/projects/${deleteTarget._id}`);
      toast.success(res.data.message);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize products, QA teams, and issue backlogs.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" /> New Project
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or key..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:border-indigo-500 outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={
            isAdmin
              ? 'Create your first project to start reporting and tracking bugs.'
              : 'Ask an Administrator to create a project.'
          }
          action={
            isAdmin && (
              <button
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl"
              >
                <Plus className="w-4 h-4" /> Create Project
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {projects.map((p) => {
            const total = p.stats?.totalBugs || 0;
            const resolved = p.stats?.resolvedBugs || 0;
            const pct = total > 0 ? Math.round((resolved / total) * 100) : 0;

            return (
              <div
                key={p._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-sm transition-all flex flex-col"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/projects/${p._id}`} className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl text-white font-mono text-xs font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: p.color || '#4f46e5' }}
                    >
                      {p.key.slice(0, 4)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-semibold text-slate-900 truncate hover:text-indigo-700">
                        {p.name}
                      </h2>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                          {p.key}
                        </span>
                        {p.status === 'archived' && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-600 rounded">
                            <Archive className="w-2.5 h-2.5" /> Archived
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(p);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                        title="Edit project"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        title="Delete project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-sm text-slate-500 line-clamp-2 flex-1">
                  {p.description || 'No description provided.'}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-50 rounded-lg py-2">
                      <p className="text-base font-bold text-slate-900">{p.stats?.openBugs || 0}</p>
                      <p className="text-[10px] font-medium text-slate-500 uppercase">Open</p>
                    </div>
                    <div className="bg-emerald-50/70 rounded-lg py-2">
                      <p className="text-base font-bold text-emerald-700">{resolved}</p>
                      <p className="text-[10px] font-medium text-emerald-600 uppercase">Resolved</p>
                    </div>
                    <div className="bg-red-50/70 rounded-lg py-2">
                      <p className="text-base font-bold text-red-700">{p.stats?.criticalBugs || 0}</p>
                      <p className="text-[10px] font-medium text-red-600 uppercase">Critical</p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                      <span>Resolution progress</span>
                      <span className="font-semibold text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {(p.members || []).slice(0, 5).map((m) => (
                        <div key={m._id} className="ring-2 ring-white rounded-full">
                          <Avatar user={m} size="xs" />
                        </div>
                      ))}
                      {(p.members || []).length > 5 && (
                        <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">
                          +{p.members.length - 5}
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/projects/${p._id}`}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Open project →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => loadData()}
        project={editing}
        users={users}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title={`Delete ${deleteTarget?.name}?`}
        description={`This will permanently delete project ${deleteTarget?.key} and all ${deleteTarget?.stats?.totalBugs || 0} associated bug(s), comments, and activity logs.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
};

export default ProjectsPage;
