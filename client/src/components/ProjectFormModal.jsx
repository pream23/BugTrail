import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from './Modal';
import api, { extractError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { PROJECT_COLORS } from '../utils/format';

const ProjectFormModal = ({ open, onClose, onSaved, project = null, users = [] }) => {
  const toast = useToast();
  const isEdit = Boolean(project);
  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    color: PROJECT_COLORS[0],
    status: 'active',
    members: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (project) {
      setForm({
        name: project.name || '',
        key: project.key || '',
        description: project.description || '',
        color: project.color || PROJECT_COLORS[0],
        status: project.status || 'active',
        members: (project.members || []).map((m) => m._id || m),
      });
    } else {
      setForm({
        name: '',
        key: '',
        description: '',
        color: PROJECT_COLORS[0],
        status: 'active',
        members: [],
      });
    }
  }, [open, project]);

  const toggleMember = (id) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(id)
        ? prev.members.filter((m) => m !== id)
        : [...prev.members, id],
    }));
  };

  const handleNameChange = (value) => {
    setForm((prev) => {
      if (isEdit || prev.keyTouched) return { ...prev, name: value };
      const suggested = value
        .replace(/[^a-zA-Z0-9\s]/g, '')
        .trim()
        .split(/\s+/)
        .map((w) => w[0] || '')
        .join('')
        .toUpperCase()
        .slice(0, 5);
      return { ...prev, name: value, key: suggested };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        color: form.color,
        members: form.members,
      };
      if (isEdit) {
        payload.status = form.status;
      } else {
        payload.key = form.key.trim().toUpperCase();
      }

      const res = isEdit
        ? await api.put(`/projects/${project._id}`, payload)
        : await api.post('/projects', payload);

      toast.success(res.data.message || 'Project saved.');
      onSaved(res.data.project);
      onClose();
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition-all';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${project.name}` : 'Create Project'}
      subtitle="Organize bugs, team members, and QA metrics by project."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Cloud Console"
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Key *
            </label>
            <input
              type="text"
              value={form.key}
              disabled={isEdit}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  key: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
                  keyTouched: true,
                }))
              }
              placeholder="CLD"
              className={`${inputCls} uppercase font-mono disabled:bg-slate-100 disabled:text-slate-500`}
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Description
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Scope of this project and QA responsibilities..."
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Accent Color
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {PROJECT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, color }))}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    form.color === color ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Select color ${color}`}
                />
              ))}
            </div>
          </div>

          {isEdit && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                className={inputCls}
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          )}
        </div>

        {users.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Team Members
            </label>
            <div className="max-h-40 overflow-y-auto scrollbar-thin border border-slate-200 rounded-lg divide-y divide-slate-100">
              {users.map((u) => {
                const checked = form.members.includes(u._id);
                return (
                  <label
                    key={u._id}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(u._id)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-medium text-slate-800 flex-1 truncate">{u.name}</span>
                    <span className="text-xs text-slate-500 capitalize">{u.role}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isEdit ? 'Save Project' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ProjectFormModal;
