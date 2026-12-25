import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  RotateCcw,
  Timer,
  UserCheck,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchAdminDashboard } from '../services/adminService';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatRelativeTime, getErrorMessage } from '../utils/constants';

const PRIORITY_COLORS = {
  Low: '#A8A29E',
  Medium: '#D97706',
  High: '#B76E4C',
  Critical: '#B91C1C',
};

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminDashboard()
      .then((res) => setData(res))
      .catch((err) => setError(getErrorMessage(err, 'Unable to load analytics.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading campus analytics..." />;

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">
        {error || 'Failed to load dashboard.'}
      </div>
    );
  }

  const { summary, byCategory, byPriority, recentActivity } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Admin Analytics Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Monitor campus complaint volume, resolution speed, and reopened issues.
          </p>
        </div>

        <Link
          to="/admin/issues"
          className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Manage &amp; Assign Issues
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Complaints"
          value={summary.totalComplaints}
          icon={ClipboardList}
        />
        <StatCard
          label="Open (Reported)"
          value={summary.openComplaints}
          icon={AlertCircle}
        />
        <StatCard
          label="Assigned"
          value={summary.assignedComplaints}
          icon={UserCheck}
        />
        <StatCard
          label="In Progress"
          value={summary.inProgressComplaints}
          icon={Wrench}
        />
        <StatCard
          label="Resolved / Closed"
          value={summary.resolvedComplaints}
          icon={CheckCircle2}
        />
        <StatCard
          label="Reopened"
          value={summary.reopenedComplaints}
          icon={RotateCcw}
        />
        <StatCard
          label="Avg Resolution Time"
          value={`${summary.averageResolutionHours} hrs`}
          icon={Timer}
        />
        <StatCard
          label="Avg Feedback Rating"
          value={
            summary.totalFeedbacks > 0
              ? `${summary.averageFeedbackRating} / 5`
              : 'N/A'
          }
          hint={`${summary.totalFeedbacks} review(s)`}
          icon={Clock}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-borderline bg-surface p-5">
          <h2 className="text-base font-semibold text-ink">Issues by Category</h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={byCategory}
                margin={{ top: 10, right: 16, left: -12, bottom: 28 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#D8CFC2" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#1C1C1C', fontSize: 11 }}
                  angle={-20}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#6B6B6B', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#B76E4C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-borderline bg-surface p-5">
          <h2 className="text-base font-semibold text-ink">Issues by Priority</h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byPriority}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={({ name, count }) => `${name} (${count})`}
                >
                  {byPriority.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={PRIORITY_COLORS[entry.name] || '#B76E4C'}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="rounded-xl border border-borderline bg-surface p-5">
        <h2 className="text-base font-semibold text-ink">Recent Activity</h2>
        {recentActivity.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No issue activity recorded yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-borderline">
            {recentActivity.map((item, index) => (
              <div
                key={`${item.issueId}-${index}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <Link
                    to={`/issues/${item.issueId}`}
                    className="font-medium text-ink hover:text-accent"
                  >
                    {item.issueTitle}
                  </Link>
                  <p className="text-xs text-muted">
                    {item.action.replace(/_/g, ' ')} • {item.note} — by{' '}
                    {item.performedBy} ({item.role})
                  </p>
                </div>
                <span className="text-xs text-muted">
                  {formatRelativeTime(item.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
