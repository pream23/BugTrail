import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from './Modal';
import api, { extractError } from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  PRIORITY_OPTIONS,
  SEVERITY_OPTIONS,
  STATUS_OPTIONS,
} from '../utils/format';

const EMPTY = {
  title: '',
  project: '',
  description: '',
  stepsToReproduce: '',
  expectedBehavior: '',
  actualBehavior: '',
  environment: '',
  priority: 'medium',
  severity: 'major',
  status: 'open',
  assignee: '',
  labels: '',
  dueDate: '',
};

const BugFormModal = ({
  open,
  onClose,
  onSaved,
  bug = null,
  projects = [],
  users = [],
  defaultProjectId = '',
}) => {
  const toast = useToast();
  const isEdit = Boolean(bug);
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (bug) {
      setForm({
        title: bug.title || '',
        project: bug.project?._id || bug.project || '',
        description: bug.description || '',
        stepsToReproduce: bug.stepsToReproduce || '',
        expectedBehavior: bug.expectedBehavior || '',
        actualBehavior: bug.actualBehavior || '',
        environment: bug.environment || '',
        priority: bug.priority || 'medium',
        severity: bug.severity || 'major',
        status: bug.status || 'open',
        assignee: bug.assignee?._id || bug.assignee || '',
        labels: Array.isArray(bug.labels) ? bug.labels.join(', ') : '',
        dueDate: bug.dueDate ? new Date(bug.dueDate).toISOString().slice(0, 10) : '',
      });
    } else {
      const activeProjects = projects.filter((p) => p.status !== 'archived');
      setForm({
        ...EMPTY,
        project: defaultProjectId || activeProjects[0]?._id || '',
      });
    }
  }, [open, bug, projects, defaultProjectId]);

  const activeProjects = projects.filter((p) => p.status !== 'archived' || p._id === form.project);
  const activeUsers = users.filter((u) => u.isActive !== false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim() || !form.description.trim() || (!isEdit && !form.project)) {
      setError('Title, project, and description are required.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      stepsToReproduce: form.stepsToReproduce.trim(),
      expectedBehavior: form.expectedBehavior.trim(),
      actualBehavior: form.actualBehavior.trim(),
      environment: form.environment.trim(),
      priority: form.priority,
      severity: form.severity,
      status: form.status,
      assignee: form.assignee || null,
      labels: form.labels
        .split(',')
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean),
      dueDate: form.dueDate || null,
    };
    if (!isEdit) payload.project = form.project;

    setSubmitting(true);
    try {
      const res = isEdit
        ? await api.put(`/bugs/${bug._id}`, payload)
        : await api.post('/bugs', payload);
      toast.success(res.data.message || (isEdit ? 'Bug updated.' : 'Bug reported.'));
      onSaved(res.data.bug);
      onClose();
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all';
  const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${bug.bugKey}` : 'Report New Bug'}
      subtitle={
        isEdit
          ? 'Update bug details, classification, and reproduction notes.'
          : 'Log a detailed defect report so developers can triage and fix it quickly.'
      }
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Title *</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Concise summary of the bug"
            className={inputCls}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {!isEdit && (
            <div className="sm:col-span-2 lg:col-span-1">
              <label className={labelCls}>Project *</label>
              <select
                name="project"
                value={form.project}
                onChange={handleChange}
                className={inputCls}
                required
              >
                <option value="">Select project</option>
                {activeProjects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.key} — {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className={labelCls}>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange} className={inputCls}>
              {PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Severity</label>
            <select name="severity" value={form.severity} onChange={handleChange} className={inputCls}>
              {SEVERITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Status</label>
            <select name="status" value={form.status} onChange={handleChange} className={inputCls}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {isEdit && (
            <div>
              <label className={labelCls}>Assignee</label>
              <select name="assignee" value={form.assignee} onChange={handleChange} className={inputCls}>
                <option value="">Unassigned</option>
                {activeUsers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className={labelCls}>Description *</label>
          <textarea
            name="description"
            rows={3}
            value={form.description}
            onChange={handleChange}
            placeholder="Describe the issue and its user impact..."
            className={inputCls}
            required
          />
        </div>

        <div>
          <label className={labelCls}>Steps to Reproduce</label>
          <textarea
            name="stepsToReproduce"
            rows={3}
            value={form.stepsToReproduce}
            onChange={handleChange}
            placeholder={'1. Go to...\n2. Click...\n3. Observe error...'}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Expected Behavior</label>
            <textarea
              name="expectedBehavior"
              rows={2}
              value={form.expectedBehavior}
              onChange={handleChange}
              placeholder="What should have happened"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Actual Behavior</label>
            <textarea
              name="actualBehavior"
              rows={2}
              value={form.actualBehavior}
              onChange={handleChange}
              placeholder="What actually happened"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>Environment</label>
            <input
              type="text"
              name="environment"
              value={form.environment}
              onChange={handleChange}
              placeholder="e.g. Chrome 131 / Staging"
              className={inputCls}
            />
          </div>
          {!isEdit && (
            <div>
              <label className={labelCls}>Assign To</label>
              <select name="assignee" value={form.assignee} onChange={handleChange} className={inputCls}>
                <option value="">Unassigned</option>
                {activeUsers.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className={labelCls}>Due Date</label>
            <input
              type="date"
              name="dueDate"
              value={form.dueDate}
              onChange={handleChange}
              className={inputCls}
            />
          </div>
          <div className={isEdit ? 'sm:col-span-1' : 'sm:col-span-3'}>
            <label className={labelCls}>Labels (comma-separated)</label>
            <input
              type="text"
              name="labels"
              value={form.labels}
              onChange={handleChange}
              placeholder="ui, auth, regression"
              className={inputCls}
            />
          </div>
        </div>

        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? 'Save Changes' : 'Submit Bug Report'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default BugFormModal;
