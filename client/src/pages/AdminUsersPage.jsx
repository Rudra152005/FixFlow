import { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { fetchAdminUsers, updateAdminUserRole } from '../services/adminService';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatDateTime, getErrorMessage } from '../utils/constants';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [pendingUpdate, setPendingUpdate] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminUsers({
        role: roleFilter,
        search: search.trim(),
        limit: 50,
      });
      setUsers(data.users || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to fetch users.'));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const confirmUpdate = async () => {
    if (!pendingUpdate) return;
    setSaving(true);
    try {
      await updateAdminUserRole(pendingUpdate.userId, pendingUpdate.payload);
      toast.success('User permissions updated.');
      await loadUsers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
      setPendingUpdate(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">User &amp; Role Management</h1>
        <p className="mt-1 text-sm text-muted">
          Promote technicians, manage campus accounts, and review registered users.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 rounded-xl border border-borderline bg-surface p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or department..."
            className="w-full rounded-lg border border-borderline bg-canvas py-2 pl-9 pr-3 text-sm text-ink"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
        >
          <option value="">All Roles</option>
          <option value="student">Students</option>
          <option value="technician">Technicians</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-borderline bg-surface">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-borderline bg-canvas text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline">
              {users.map((u) => {
                const isSelf = u._id === currentUser?._id;
                return (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{u.name}</p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {u.department || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${u.name}`}
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          setPendingUpdate({
                            userId: u._id,
                            title: 'Change User Role',
                            message: `Change ${u.name}'s role from ${u.role} to ${e.target.value}?`,
                            payload: { role: e.target.value },
                          })
                        }
                        className="rounded border border-borderline bg-canvas px-2.5 py-1 text-xs font-medium capitalize text-ink disabled:opacity-60"
                      >
                        <option value="student">student</option>
                        <option value="technician">technician</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() =>
                          setPendingUpdate({
                            userId: u._id,
                            title: u.isActive ? 'Deactivate User' : 'Activate User',
                            message: `${u.isActive ? 'Deactivate' : 'Activate'} account for ${u.name}?`,
                            payload: { isActive: !u.isActive },
                          })
                        }
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium disabled:opacity-60 ${
                          u.isActive
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-red-300 bg-red-50 text-red-800'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {formatDateTime(u.createdAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingUpdate)}
        title={pendingUpdate?.title || 'Confirm Change'}
        message={pendingUpdate?.message || ''}
        confirmLabel="Save Change"
        loading={saving}
        onCancel={() => setPendingUpdate(null)}
        onConfirm={confirmUpdate}
      />
    </div>
  );
}
