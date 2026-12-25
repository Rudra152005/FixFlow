import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, Wrench } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { fetchTechnicianIssues } from '../services/issueService';
import StatCard from '../components/StatCard';
import IssueCard from '../components/IssueCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { getErrorMessage } from '../utils/constants';

export default function TechnicianDashboardPage() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState({
    pendingCount: 0,
    inProgressCount: 0,
    completedCount: 0,
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 30, sort: 'priority' };
      if (statusFilter) params.status = statusFilter;
      const data = await fetchTechnicianIssues(params);
      setIssues(data.issues || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load assigned tasks.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const tabs = [
    { label: 'All Assigned', value: '' },
    { label: 'Pending (Assigned)', value: 'Assigned' },
    { label: 'In Progress', value: 'In Progress' },
    { label: 'Resolved', value: 'Resolved' },
    { label: 'Closed', value: 'Closed' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Technician Workspace</h1>
        <p className="mt-1 text-sm text-muted">
          Manage assigned maintenance tickets, log work notes, and upload resolution proof.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Pending Tasks" value={stats.pendingCount} icon={Clock} />
        <StatCard
          label="In Progress"
          value={stats.inProgressCount}
          icon={Wrench}
        />
        <StatCard
          label="Completed"
          value={stats.completedCount}
          icon={CheckCircle2}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium ${
              statusFilter === tab.value
                ? 'border-accent bg-accent text-white'
                : 'border-borderline bg-surface text-ink hover:border-accent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading assigned issues..." />
      ) : error ? (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      ) : issues.length === 0 ? (
        <EmptyState
          title="No tasks in this view"
          description="You have no assigned campus issues matching the selected status."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {issues.map((issue) => (
            <IssueCard
              key={issue._id}
              issue={issue}
              currentUserId={user?._id}
            />
          ))}
        </div>
      )}
    </div>
  );
}
