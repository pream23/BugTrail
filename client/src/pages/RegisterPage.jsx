import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bug, Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { extractError } from '../api/client';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [config, setConfig] = useState({ isFirstUser: false, allowAdminRegistration: false });
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    jobTitle: '',
    role: 'tester',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/config')
      .then((res) => {
        setConfig({
          isFirstUser: Boolean(res.data.isFirstUser),
          allowAdminRegistration: Boolean(res.data.allowAdminRegistration),
        });
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        jobTitle: form.jobTitle.trim(),
        role: config.isFirstUser ? 'admin' : form.role,
      });
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractError(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const roleChoices = [
    { value: 'tester', label: 'Tester', desc: 'Report, verify, reopen & close bugs' },
    { value: 'developer', label: 'Developer', desc: 'Pick up & resolve assigned bugs' },
  ];
  if (config.allowAdminRegistration) {
    roleChoices.unshift({ value: 'admin', label: 'Admin', desc: 'Full workspace & role management' });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm">
            <Bug className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">BugTrail</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create your account</h1>
          <p className="text-sm text-slate-500 mt-1">
            Join your engineering and QA team on BugTrail.
          </p>

          {config.isFirstUser && (
            <div className="mt-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-start gap-2.5 text-xs text-indigo-800">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-indigo-600" />
              <span>
                You are the first user in this workspace — your account will automatically be granted the{' '}
                <strong>Admin</strong> role.
              </span>
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Priya Sharma"
                  required
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Job title</label>
                <input
                  type="text"
                  value={form.jobTitle}
                  onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
                  placeholder="QA Engineer"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Work email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="priya@company.com"
                required
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password *</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="At least 6 characters"
                required
                minLength={6}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
              />
            </div>

            {!config.isFirstUser && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Role</label>
                <div className={`grid gap-2.5 ${roleChoices.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {roleChoices.map((rc) => {
                    const active = form.role === rc.value;
                    return (
                      <button
                        key={rc.value}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, role: rc.value }))}
                        className={`text-left p-3 rounded-xl border transition-all ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <p className={`text-sm font-semibold ${active ? 'text-indigo-900' : 'text-slate-900'}`}>
                          {rc.label}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{rc.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-sm disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create account
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
