import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { fetchIssues, toggleIssueUpvote } from '../services/issueService';
import IssueCard from '../components/IssueCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import {
  ISSUE_CATEGORIES,
  PRIORITY_LEVELS,
  STATUS_LIST,
  getErrorMessage,
} from '../utils/constants';

export default function IssuesListPage() {
  const { user } = useAuth();

  const [issues, setIssues] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upvotingId, setUpvotingId] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    category: '',
    status: '',
    priority: '',
    sort: 'newest',
    page: 1,
  });

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        limit: 8,
        page: filters.page,
        sort: filters.sort,
      };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.category) params.category = filters.category;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;

      const data = await fetchIssues(params);
      setIssues(data.issues || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch issues.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleUpvote = async (issueId) => {
    setUpvotingId(issueId);
    try {
      const res = await toggleIssueUpvote(issueId);
      setIssues((prev) =>
        prev.map((item) => {
          if (item._id !== issueId) return item;
          const nextUpvoters = res.upvoted
            ? [...(item.upvoters || []), user._id]
            : (item.upvoters || []).filter((id) => id !== user._id);
          return {
            ...item,
            upvoters: nextUpvoters,
            upvoteCount: res.upvoteCount,
            priority: res.priority,
          };
        })
      );
      toast.success(res.upvoted ? 'Upvoted issue' : 'Upvote removed');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update vote.'));
    } finally {
      setUpvotingId('');
    }
  };

  const resetFilters = () => {
    setFilters({
      search: '',
      category: '',
      status: '',
      priority: '',
      sort: 'newest',
      page: 1,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Campus Issues</h1>
          <p className="mt-1 text-sm text-muted">
            Browse reported issues across campus ({pagination.total} total).
          </p>
        </div>

        {user?.role === 'student' && (
          <Link
            to="/issues/new"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <PlusCircle className="h-4 w-4" />
            Report Issue
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-borderline bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))
            }
            placeholder="Search title, building, or room..."
            className="w-full rounded-lg border border-borderline bg-canvas py-2 pl-9 pr-3 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={filters.category}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, category: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
        >
          <option value="">All Categories</option>
          {ISSUE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
        >
          <option value="">All Statuses</option>
          {STATUS_LIST.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, priority: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="">All Priorities</option>
            {PRIORITY_LEVELS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort issues"
            value={filters.sort}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sort: e.target.value, page: 1 }))
            }
            className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="priority">Highest Priority</option>
            <option value="upvotes">Most Supported</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading campus issues..." />
      ) : error ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : issues.length === 0 ? (
        <EmptyState
          title="No matching issues found"
          description="Try clearing your search or filter selections."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-borderline bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {issues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                currentUserId={user?._id}
                canUpvote={user?.role === 'student'}
                upvoting={upvotingId === issue._id}
                onUpvote={handleUpvote}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-borderline pt-4">
              <p className="text-xs text-muted">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                  className="rounded-lg border border-borderline bg-surface px-3 py-1.5 text-sm font-medium text-ink disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  className="rounded-lg border border-borderline bg-surface px-3 py-1.5 text-sm font-medium text-ink disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
