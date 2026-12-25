import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNotifications } from '../hooks/useNotifications';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatRelativeTime, getErrorMessage } from '../utils/constants';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markRead, markAllRead } =
    useNotifications();

  const handleMarkAll = async () => {
    try {
      await markAllRead();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Notifications</h1>
          <p className="mt-1 text-sm text-muted">
            {unreadCount} unread update(s) across your campus issues.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="inline-flex items-center gap-2 rounded-lg border border-borderline bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:border-accent"
          >
            <CheckCheck className="h-4 w-4 text-accent" />
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          title="You're all caught up"
          description="Notifications will appear here when issues are reported, assigned, resolved, or reopened."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => (
            <div
              key={item._id}
              className={`flex flex-wrap items-start justify-between gap-3 rounded-xl border p-4 ${
                item.isRead
                  ? 'border-borderline bg-surface/60'
                  : 'border-accent/60 bg-surface'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-lg bg-canvas p-2 text-accent">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-ink">
                      {item.title}
                    </h2>
                    {!item.isRead && (
                      <span className="h-2 w-2 rounded-full bg-accent" />
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted">{item.message}</p>
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                    <span>{formatRelativeTime(item.createdAt)}</span>
                    {item.issue?._id && (
                      <Link
                        to={`/issues/${item.issue._id}`}
                        className="font-medium text-accent hover:underline"
                      >
                        View Issue
                      </Link>
                    )}
                  </div>
                </div>
              </div>

              {!item.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(item._id)}
                  className="rounded-lg border border-borderline bg-canvas px-3 py-1 text-xs font-medium text-ink hover:border-accent"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
