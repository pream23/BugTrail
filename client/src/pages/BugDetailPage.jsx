import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  History,
  Loader2,
  MessageSquare,
  Monitor,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import api, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import BugFormModal from '../components/BugFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  Avatar,
  PriorityBadge,
  RoleBadge,
  SeverityBadge,
  StatusBadge,
} from '../components/Badge';
import {
  STATUS_OPTIONS,
  formatDate,
  formatDateTime,
  isOverdue,
  timeAgo,
} from '../utils/format';

const BugDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isTester } = useAuth();
  const toast = useToast();

  const [bug, setBug] = useState(null);
  const [comments, setComments] = useState([]);
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentBody, setCommentBody] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState('comments'); // comments | activity

  const loadBug = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bugRes, projRes, usersRes] = await Promise.all([
        api.get(`/bugs/${id}`),
        api.get('/projects'),
        api.get('/auth/users'),
      ]);
      setBug(bugRes.data.bug);
      setComments(bugRes.data.comments || []);
      setActivities(bugRes.data.activities || []);
      setProjects(projRes.data.projects || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      setError(extractError(err, 'Failed to load bug details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBug();
  }, [loadBug]);

  if (loading) return <Spinner label="Loading bug details..." />;

  if (error || !bug) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <p className="text-sm font-medium text-red-700">{error || 'Bug not found.'}</p>
        <Link to="/bugs" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Bugs
        </Link>
      </div>
    );
  }

  const isReporter = bug.reporter?._id === user?._id;
  const isAssignee = bug.assignee?._id === user?._id;
  const canEdit = isAdmin || isTester || isReporter || isAssignee;
  const canDelete = isAdmin || isReporter;
  const canAssign = isAdmin || isTester || (!bug.assignee && user?.role === 'developer');
  const overdue = isOverdue(bug);

  const handleStatusChange = async (status) => {
    try {
      const res = await api.patch(`/bugs/${bug._id}/status`, { status });
      setBug(res.data.bug);
      toast.success(res.data.message);
      const refreshed = await api.get(`/bugs/${bug._id}`);
      setActivities(refreshed.data.activities || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleAssignChange = async (assigneeId) => {
    try {
      const res = await api.patch(`/bugs/${bug._id}/assign`, { assignee: assigneeId || null });
      setBug(res.data.bug);
      toast.success(res.data.message);
      const refreshed = await api.get(`/bugs/${bug._id}`);
      setActivities(refreshed.data.activities || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      const res = await api.post(`/bugs/${bug._id}/comments`, { body: commentBody.trim() });
      setComments((prev) => [...prev, res.data.comment]);
      setCommentBody('');
      toast.success('Comment posted.');
      const refreshed = await api.get(`/bugs/${bug._id}`);
      setActivities(refreshed.data.activities || []);
    } catch (err) {
      toast.error(extractError(err));
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/bugs/${bug._id}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      toast.success('Comment deleted.');
      const refreshed = await api.get(`/bugs/${bug._id}`);
      setActivities(refreshed.data.activities || []);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  const handleDeleteBug = async () => {
    setDeleting(true);
    try {
      const res = await api.delete(`/bugs/${bug._id}`);
      toast.success(res.data.message || 'Bug deleted.');
      navigate('/bugs', { replace: true });
    } catch (err) {
      toast.error(extractError(err));
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb & actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link to="/bugs" className="inline-flex items-center gap-1 font-medium hover:text-indigo-600">
            <ArrowLeft className="w-4 h-4" /> Bugs
          </Link>
          <span>/</span>
          <Link to={`/projects/${bug.project?._id}`} className="hover:text-indigo-600">
            {bug.project?.key}
          </Link>
          <span>/</span>
          <span className="font-mono font-semibold text-slate-900">{bug.bugKey}</span>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-600 bg-white border border-red-200 rounded-xl hover:bg-red-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md ring-1 ring-inset ring-indigo-200">
                  {bug.bugKey}
                </span>
                <StatusBadge status={bug.status} />
                <PriorityBadge priority={bug.priority} />
                <SeverityBadge severity={bug.severity} />
                {overdue && (
                  <span className="px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 rounded-full">
                    Overdue
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                {bug.title}
              </h1>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Description
              </h2>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {bug.description}
              </p>
            </div>

            {bug.stepsToReproduce && (
              <div className="border-t border-slate-100 pt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                  Steps to Reproduce
                </h2>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-700 whitespace-pre-wrap font-mono">
                  {bug.stepsToReproduce}
                </div>
              </div>
            )}

            {(bug.expectedBehavior || bug.actualBehavior) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200/70">
                  <h3 className="text-xs font-semibold text-emerald-800 mb-1">Expected Behavior</h3>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">
                    {bug.expectedBehavior || 'Not specified'}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50/50 border border-rose-200/70">
                  <h3 className="text-xs font-semibold text-rose-800 mb-1">Actual Behavior</h3>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">
                    {bug.actualBehavior || 'Not specified'}
                  </p>
                </div>
              </div>
            )}

            {(bug.labels || []).length > 0 && (
              <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-2">
                {bug.labels.map((label) => (
                  <span
                    key={label}
                    className="px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded-full"
                  >
                    #{label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Comments & Activity Tabs */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="flex border-b border-slate-200 px-6">
              <button
                type="button"
                onClick={() => setActiveTab('comments')}
                className={`inline-flex items-center gap-2 py-3.5 px-1 mr-6 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === 'comments'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Comments ({comments.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className={`inline-flex items-center gap-2 py-3.5 px-1 text-sm font-semibold border-b-2 transition-colors ${
                  activeTab === 'activity'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <History className="w-4 h-4" />
                Activity History ({activities.length})
              </button>
            </div>

            <div className="p-6">
              {activeTab === 'comments' ? (
                <div className="space-y-5">
                  {comments.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-6">
                      No comments yet. Start the discussion below.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {comments.map((c) => {
                        const canDelComment = isAdmin || c.author?._id === user?._id;
                        return (
                          <div key={c._id} className="flex items-start gap-3">
                            <Avatar user={c.author} />
                            <div className="flex-1 min-w-0 bg-slate-50 rounded-xl border border-slate-200/80 p-3.5">
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-slate-900">
                                    {c.author?.name || 'User'}
                                  </span>
                                  <RoleBadge role={c.author?.role} />
                                  <span className="text-xs text-slate-400" title={formatDateTime(c.createdAt)}>
                                    {timeAgo(c.createdAt)}
                                  </span>
                                </div>
                                {canDelComment && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(c._id)}
                                    className="text-slate-400 hover:text-red-600 transition-colors"
                                    title="Delete comment"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                                {c.body}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form onSubmit={handleCommentSubmit} className="pt-2 border-t border-slate-100 space-y-2.5">
                    <textarea
                      rows={3}
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Add a comment, triage note, or verification update..."
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={postingComment || !commentBody.trim()}
                        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50"
                      >
                        {postingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        Post Comment
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <div className="space-y-4">
                  {activities.length === 0 ? (
                    <p className="text-sm text-slate-400 text-center py-6">No activity recorded yet.</p>
                  ) : (
                    <div className="relative pl-5 border-l-2 border-slate-200 space-y-5">
                      {activities.map((a) => (
                        <div key={a._id} className="relative">
                          <span className="absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm text-slate-700">
                              <span className="font-semibold text-slate-900">{a.actor?.name || 'User'}</span>{' '}
                              {a.summary}
                            </p>
                            <span className="text-xs text-slate-400 whitespace-nowrap" title={formatDateTime(a.createdAt)}>
                              {timeAgo(a.createdAt)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Metadata Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Bug Controls
            </h2>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
              <select
                value={bug.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              >
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                <UserCheck className="w-3.5 h-3.5" /> Assignee
              </label>
              {canAssign ? (
                <select
                  value={bug.assignee?._id || ''}
                  onChange={(e) => handleAssignChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                >
                  <option value="">Unassigned</option>
                  {users
                    .filter((u) => (user?.role === 'developer' ? u._id === user._id : u.isActive !== false))
                    .map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
                      </option>
                    ))}
                </select>
              ) : (
                <div className="flex items-center gap-2 py-1.5">
                  {bug.assignee ? (
                    <>
                      <Avatar user={bug.assignee} size="xs" />
                      <span className="text-sm font-medium text-slate-800">{bug.assignee.name}</span>
                    </>
                  ) : (
                    <span className="text-sm text-slate-400">Unassigned</span>
                  )}
                </div>
              )}
              {!bug.assignee && user?.role === 'developer' && (
                <button
                  type="button"
                  onClick={() => handleAssignChange(user._id)}
                  className="mt-2 w-full py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  Assign to me
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs">Project</span>
                <Link
                  to={`/projects/${bug.project?._id}`}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-900 hover:text-indigo-600 text-xs"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: bug.project?.color || '#4f46e5' }}
                  />
                  {bug.project?.name}
                </Link>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs">Reporter</span>
                <div className="flex items-center gap-1.5">
                  <Avatar user={bug.reporter} size="xs" />
                  <span className="text-xs font-medium text-slate-800">{bug.reporter?.name}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                  <Monitor className="w-3 h-3" /> Environment
                </span>
                <span className="text-xs font-medium text-slate-800 truncate max-w-[160px]">
                  {bug.environment || '—'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Due date
                </span>
                <span className={`text-xs font-medium ${overdue ? 'text-red-600' : 'text-slate-800'}`}>
                  {formatDate(bug.dueDate)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 text-xs inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Created
                </span>
                <span className="text-xs text-slate-700">{formatDateTime(bug.createdAt)}</span>
              </div>

              {bug.resolvedAt && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 text-xs">Resolved</span>
                  <span className="text-xs text-emerald-700 font-medium">
                    {formatDateTime(bug.resolvedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <BugFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={() => loadBug()}
        bug={bug}
        projects={projects}
        users={users}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteBug}
        loading={deleting}
        title={`Delete ${bug.bugKey}?`}
        description="This will permanently delete this bug report, all comments, and its activity history. This action cannot be undone."
        confirmLabel="Delete Bug"
      />
    </div>
  );
};

export default BugDetailPage;
