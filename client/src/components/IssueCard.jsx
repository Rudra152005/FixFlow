import { Link } from 'react-router-dom';
import { ArrowBigUp, MapPin, MessageSquare, RotateCcw } from 'lucide-react';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import { formatRelativeTime } from '../utils/constants';

export default function IssueCard({
  issue,
  currentUserId,
  canUpvote = false,
  onUpvote,
  upvoting = false,
}) {
  const hasUpvoted = (issue.upvoters || []).some(
    (id) => (typeof id === 'string' ? id : id?._id) === currentUserId
  );

  return (
    <article className="flex flex-col justify-between rounded-xl border border-borderline bg-surface p-5 transition-colors hover:border-accent/60">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
            {issue.reopenInfo?.isReopened && (
              <span className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">
                <RotateCcw className="h-3 w-3" />
                Reopened
              </span>
            )}
          </div>
          <span className="text-xs text-muted">
            {formatRelativeTime(issue.createdAt)}
          </span>
        </div>

        <Link to={`/issues/${issue._id}`} className="mt-3 block group">
          <h3 className="text-base font-semibold text-ink group-hover:text-accent">
            {issue.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-muted">
            {issue.description}
          </p>
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-borderline pt-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span className="rounded bg-canvas px-2 py-1 font-medium text-ink">
            {issue.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-accent" />
            {issue.building} • {issue.location}
          </span>
          {issue.workNotes?.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {issue.workNotes.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canUpvote ? (
            <button
              type="button"
              disabled={upvoting}
              onClick={() => onUpvote?.(issue._id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                hasUpvoted
                  ? 'border-accent bg-accent text-white'
                  : 'border-borderline bg-canvas text-ink hover:border-accent'
              }`}
              aria-pressed={hasUpvoted}
            >
              <ArrowBigUp className="h-4 w-4" />
              <span>{issue.upvoteCount || 0}</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg border border-borderline bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
              <ArrowBigUp className="h-4 w-4" />
              {issue.upvoteCount || 0}
            </span>
          )}

          <Link
            to={`/issues/${issue._id}`}
            className="rounded-lg border border-borderline bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
