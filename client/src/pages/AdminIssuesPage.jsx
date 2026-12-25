import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { assignTechnicianToIssue, fetchIssues } from '../services/issueService';
import { fetchAdminUsers, updateAdminIssuePriority } from '../services/adminService';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  STATUS_LIST,
  formatRelativeTime,
  getErrorMessage,
} from '../utils/constants';

export default function AdminIssuesPage() {
  const [issues, setIssues] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    reopened: false,
    page: 1,
  });

  const loadIssues = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        limit: 12,
        sort: 'priority',
      };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.reopened) params.reopened = 'true';

      const data = await fetchIssues(params);
      setIssues(data.issues || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load issues.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  useEffect(() => {
    fetchAdminUsers({ role: 'technician', limit: 50 })
      .then((res) => setTechnicians((res.users || []).filter((u) => u.isActive)))
      .catch(() => {});
  }, []);

  const handleQuickAssign = async (issueId, technicianId) => {
    if (!technicianId) return;
    try {
      await assignTechnicianToIssue(issueId, { technicianId });
      toast.success('Technician assigned.');
      loadIssues();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleQuickPriority = async (issueId, priority) => {
    try {
      await updateAdminIssuePriority(issueId, { priority });
      toast.success(`Priority set to ${priority}`);
      loadIssues();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Manage Campus Issues</h1>
        <p className="mt-1 text-sm text-muted">
          Triage incoming reports, assign technicians, adjust priorities, and review reopened complaints ({pagination.total} total).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-borderline bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value, page: 1 }))
            }
            placeholder="Search issue title or building..."
            className="w-full rounded-lg border border-borderline bg-canvas py-2 pl-9 pr-3 text-sm text-ink"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
        >
          <option value="">All Statuses</option>
          {STATUS_LIST.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.category}
          onChange={(e) =>
            setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
        >
          <option value="">All Categories</option>
          {ISSUE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={filters.reopened}
            onChange={(e) =>
              setFilters((p) => ({ ...p, reopened: e.target.checked, page: 1 }))
            }
            className="accent-accent"
          />
          <span>Reopened only</span>
        </label>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading issues..." />
      ) : issues.length === 0 ? (
        <EmptyState
          title="No issues found"
          description="Try adjusting your filters."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-borderline bg-surface">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-borderline bg-canvas text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Issue</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Votes</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderline">
              {issues.map((issue) => (
                <tr key={issue._id} className="hover:bg-canvas/50">
                  <td className="px-4 py-3">
                    <Link
                      to={`/issues/${issue._id}`}
                      className="font-semibold text-ink hover:text-accent"
                    >
                      {issue.title}
                    </Link>
                    <p className="text-xs text-muted">
                      {issue.category} • {issue.building} ({issue.location}) •{' '}
                      {formatRelativeTime(issue.createdAt)}
                    </p>
                    {issue.reopenInfo?.isReopened && (
                      <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-700">
                        <RotateCcw className="h-3 w-3" />
                        Reopened
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={issue.status} />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Priority for ${issue.title}`}
                      value={issue.priority}
                      onChange={(e) =>
                        handleQuickPriority(issue._id, e.target.value)
                      }
                      className="rounded border border-borderline bg-canvas px-2 py-1 text-xs text-ink"
                    >
                      {PRIORITY_LEVELS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <div className="mt-1">
                      <PriorityBadge priority={issue.priority} />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {['Reported', 'Assigned'].includes(issue.status) ? (
                      <select
                        aria-label={`Assign technician for ${issue.title}`}
                        value={issue.assignedTo?._id || ''}
                        onChange={(e) =>
                          handleQuickAssign(issue._id, e.target.value)
                        }
                        className="rounded border border-borderline bg-canvas px-2 py-1 text-xs text-ink"
                      >
                        <option value="">Unassigned</option>
                        {technicians.map((tech) => (
                          <option key={tech._id} value={tech._id}>
                            {tech.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-ink">
                        {issue.assignedTo?.name || '—'}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-ink">
                    {issue.upvoteCount || 0}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/issues/${issue._id}`}
                      className="rounded-lg border border-borderline bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
                    >
                      Inspect
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              className="rounded-lg border border-borderline bg-surface px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              className="rounded-lg border border-borderline bg-surface px-3 py-1.5 text-xs font-medium disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
