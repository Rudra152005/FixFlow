import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FileWarning, PlusCircle, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { fetchIssues, toggleIssueUpvote } from '../services/issueService';
import StatCard from '../components/StatCard';
import IssueCard from '../components/IssueCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { getErrorMessage } from '../utils/constants';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [myIssues, setMyIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [upvotingId, setUpvotingId] = useState('');

  const loadMyIssues = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchIssues({ mine: 'true', limit: 20 });
      setMyIssues(data.issues || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your reported issues.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMyIssues();
  }, []);

  const handleUpvote = async (issueId) => {
    setUpvotingId(issueId);
    try {
      const res = await toggleIssueUpvote(issueId);
      setMyIssues((prev) =>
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
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update vote.'));
    } finally {
      setUpvotingId('');
    }
  };

  const openCount = myIssues.filter((i) => i.status === 'Reported').length;
  const activeCount = myIssues.filter((i) =>
    ['Assigned', 'In Progress'].includes(i.status)
  ).length;
  const resolvedCount = myIssues.filter((i) =>
    ['Resolved', 'Closed'].includes(i.status)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Track your reported campus issues, support existing reports, and confirm fixes.
          </p>
        </div>

        <Link
          to="/issues/new"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <PlusCircle className="h-4 w-4" />
          Report New Issue
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="My Reports"
          value={myIssues.length}
          icon={FileWarning}
        />
        <StatCard
          label="Awaiting Assignment"
          value={openCount}
          icon={Clock}
        />
        <StatCard
          label="In Progress"
          value={activeCount}
          icon={Wrench}
        />
        <StatCard
          label="Resolved / Closed"
          value={resolvedCount}
          icon={CheckCircle2}
        />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">My Reported Issues</h2>
          <Link to="/issues" className="text-sm font-medium text-accent hover:underline">
            Browse all campus issues
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading your issues..." />
        ) : error ? (
          <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        ) : myIssues.length === 0 ? (
          <EmptyState
            title="No issues reported yet"
            description="Spotted a broken projector, Wi-Fi outage, or water leak? Report it or upvote an existing campus issue."
            action={
              <Link
                to="/issues/new"
                className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
              >
                <PlusCircle className="h-4 w-4" />
                Report Issue
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {myIssues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                currentUserId={user?._id}
                canUpvote
                upvoting={upvotingId === issue._id}
                onUpvote={handleUpvote}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
