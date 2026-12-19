import React, { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck, Users } from 'lucide-react';
import api, { extractError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { Avatar, RoleBadge } from '../components/Badge';
import { ROLE_OPTIONS, formatDate } from '../utils/format';

const TeamPage = () => {
  const { user: currentUser, isAdmin } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      const res = await api.get('/auth/users', { params });
      setUsers(res.data.users || []);
    } catch (err) {
      toast.error(extractError(err, 'Failed to load team directory.'));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUpdate = async (userId, payload) => {
    try {
      const res = await api.patch(`/auth/users/${userId}`, payload);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, ...res.data.user } : u))
      );
      toast.success(res.data.message);
    } catch (err) {
      toast.error(extractError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Team</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {users.length} member{users.length === 1 ? '' : 's'} with live workload statistics.
          </p>
        </div>
        {isAdmin && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-semibold text-indigo-700">
            <ShieldCheck className="w-4 h-4" /> Admin role controls enabled
          </div>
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
            placeholder="Search members by name, email, or title..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:border-indigo-500 outline-none"
        >
          <option value="">All Roles</option>
          {ROLE_OPTIONS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <Spinner label="Loading team members..." />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No team members match" description="Try clearing your search or role filter." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-3">Member</th>
                  <th className="py-3 px-3 whitespace-nowrap">Role</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Active</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Resolved</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Reported</th>
                  <th className="py-3 px-3 whitespace-nowrap">Joined</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar user={u} />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {u.name}
                            {u._id === currentUser?._id && (
                              <span className="ml-1.5 text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                                You
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 truncate max-w-[230px]">
                            {u.email}
                            {u.jobTitle ? ` • ${u.jobTitle}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {isAdmin ? (
                        <select
                          value={u.role}
                          onChange={(e) => handleUpdate(u._id, { role: e.target.value })}
                          className="text-xs font-semibold bg-white border border-slate-300 rounded-lg px-2 py-1 focus:border-indigo-500 outline-none"
                        >
                          {ROLE_OPTIONS.map((r) => (
                            <option key={r.value} value={r.value}>{r.label}</option>
                          ))}
                        </select>
                      ) : (
                        <RoleBadge role={u.role} />
                      )}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-indigo-700">
                      {u.stats?.openAssigned ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center font-semibold text-emerald-700">
                      {u.stats?.resolvedAssigned ?? 0}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700">
                      {u.stats?.totalReported ?? 0}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {isAdmin && u._id !== currentUser?._id ? (
                        <button
                          type="button"
                          onClick={() => handleUpdate(u._id, { isActive: !u.isActive })}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-full ring-1 ring-inset transition-colors ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ring-1 ring-inset ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                              : 'bg-slate-100 text-slate-600 ring-slate-200'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamPage;
