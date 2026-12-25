import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowBigUp,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquarePlus,
  RotateCcw,
  Star,
  Trash2,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import {
  addWorkNote,
  assignTechnicianToIssue,
  deleteIssue,
  fetchIssueById,
  reopenIssue,
  submitIssueFeedback,
  toggleIssueUpvote,
  updateIssueStatus,
} from '../services/issueService';
import { fetchAdminUsers, updateAdminIssuePriority } from '../services/adminService';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  PRIORITY_LEVELS,
  formatDateTime,
  getErrorMessage,
} from '../utils/constants';

export default function IssueDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [issue, setIssue] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Action states
  const [selectedTechId, setSelectedTechId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [workNote, setWorkNote] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchIssueById(id);
      setIssue(data.issue);
      setFeedbacks(data.feedbacks || []);
      setSelectedPriority(data.issue.priority);
      setSelectedTechId(data.issue.assignedTo?._id || '');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load issue details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchAdminUsers({ role: 'technician', limit: 50 })
        .then((res) => setTechnicians((res.users || []).filter((u) => u.isActive)))
        .catch(() => {});
    }
  }, [user?.role]);

  if (loading) return <LoadingSpinner label="Loading issue details..." />;

  if (error || !issue) {
    return (
      <div className="space-y-4">
        <Link
          to={user?.role === 'admin' ? '/admin/issues' : '/issues'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to issues
        </Link>
        <div className="rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">
          {error || 'Issue not found.'}
        </div>
      </div>
    );
  }

  const isReporter = issue.createdBy?._id === user?._id;
  const isAssignedTech =
    user?.role === 'technician' && issue.assignedTo?._id === user?._id;
  const isAdmin = user?.role === 'admin';

  const hasUpvoted = (issue.upvoters || []).some(
    (voter) => (typeof voter === 'string' ? voter : voter?._id) === user?._id
  );

  const alreadySubmittedCycleFeedback = feedbacks.some(
    (fb) =>
      fb.student?._id === user?._id &&
      fb.resolutionCycle === issue.resolutionCycle
  );

  const handleUpvote = async () => {
    setBusyAction('upvote');
    try {
      await toggleIssueUpvote(issue._id);
      await loadIssue();
      toast.success(hasUpvoted ? 'Upvote removed' : 'Upvoted issue');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedTechId) {
      toast.error('Please select a technician.');
      return;
    }
    setBusyAction('assign');
    try {
      await assignTechnicianToIssue(issue._id, {
        technicianId: selectedTechId,
        note: assignNote,
      });
      setAssignNote('');
      toast.success('Technician assigned.');
      await loadIssue();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handlePriorityChange = async () => {
    setBusyAction('priority');
    try {
      await updateAdminIssuePriority(issue._id, { priority: selectedPriority });
      toast.success(`Priority updated to ${selectedPriority}`);
      await loadIssue();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleStatusTransition = async (nextStatus) => {
    setBusyAction(`status-${nextStatus}`);
    try {
      const formData = new FormData();
      formData.append('status', nextStatus);
      if (statusNote.trim()) formData.append('note', statusNote.trim());
      evidenceFiles.forEach((f) => formData.append('evidence', f));

      await updateIssueStatus(issue._id, formData);
      setStatusNote('');
      setEvidenceFiles([]);
      toast.success(`Issue moved to ${nextStatus}`);
      await loadIssue();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleAddWorkNote = async (e) => {
    e.preventDefault();
    if (!workNote.trim()) return;
    setBusyAction('note');
    try {
      await addWorkNote(issue._id, workNote.trim());
      setWorkNote('');
      toast.success('Progress note added.');
      await loadIssue();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleReopen = async (e) => {
    e.preventDefault();
    if (reopenReason.trim().length < 5) {
      toast.error('Please enter at least 5 characters explaining why.');
      return;
    }
    setBusyAction('reopen');
    try {
      await reopenIssue(issue._id, reopenReason.trim());
      setReopenReason('');
      setShowReopenBox(false);
      toast.success('Issue reopened and sent back for triage.');
      await loadIssue();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setBusyAction('feedback');
    try {
      await submitIssueFeedback(issue._id, {
        rating,
        comment: feedbackComment.trim(),
      });
      setFeedbackComment('');
      toast.success('Thank you for your feedback!');
      await loadIssue();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
    }
  };

  const handleDelete = async () => {
    setBusyAction('delete');
    try {
      await deleteIssue(issue._id);
      toast.success('Issue deleted.');
      navigate(isAdmin ? '/admin/issues' : '/student');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyAction('');
      setConfirmDeleteOpen(false);
    }
  };

  const canDelete =
    isAdmin || (isReporter && issue.status === 'Reported');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isAdmin ? '/admin/issues' : user?.role === 'technician' ? '/technician' : '/issues'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="flex items-center gap-2">
          {user?.role === 'student' && (
            <button
              type="button"
              disabled={busyAction === 'upvote'}
              onClick={handleUpvote}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium ${
                hasUpvoted
                  ? 'border-accent bg-accent text-white'
                  : 'border-borderline bg-surface text-ink hover:border-accent'
              }`}
            >
              <ArrowBigUp className="h-4 w-4" />
              {hasUpvoted ? 'Supported' : 'Support'} ({issue.upvoteCount})
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Main Summary Card */}
      <div className="rounded-xl border border-borderline bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={issue.status} />
          <PriorityBadge priority={issue.priority} />
          <span className="rounded bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink">
            {issue.category}
          </span>
          <span className="rounded bg-canvas px-2.5 py-0.5 text-xs text-muted">
            Severity: {issue.severity}
          </span>
          {issue.reopenInfo?.reopenCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800">
              <RotateCcw className="h-3 w-3" />
              Reopened ({issue.reopenInfo.reopenCount}x)
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold text-ink">{issue.title}</h1>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink">
          {issue.description}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-borderline pt-4 text-xs text-muted sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-accent" />
            <span>
              <strong className="text-ink">{issue.building}</strong> • {issue.location}
            </span>
          </div>
          <div>
            Reported by:{' '}
            <strong className="text-ink">{issue.createdBy?.name || 'Unknown'}</strong>
          </div>
          <div>
            Assigned to:{' '}
            <strong className="text-ink">
              {issue.assignedTo?.name || 'Unassigned'}
            </strong>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            <span>{formatDateTime(issue.createdAt)}</span>
          </div>
        </div>

        {issue.reopenInfo?.lastReopenReason && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <strong>Last Reopen Reason:</strong> {issue.reopenInfo.lastReopenReason}
          </div>
        )}

        {/* Uploaded Issue Images */}
        {issue.images?.length > 0 && (
          <div className="mt-5">
            <h2 className="text-sm font-semibold text-ink">Reported Photos</h2>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {issue.images.map((img, idx) => (
                <a
                  key={idx}
                  href={img.url}
                  target="_blank"
                  rel="noreferrer"
                  className="overflow-hidden rounded-lg border border-borderline bg-canvas"
                >
                  <img
                    src={img.url}
                    alt={`Issue evidence ${idx + 1}`}
                    className="h-44 w-full object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Resolution Evidence Images */}
        {issue.resolutionEvidence?.length > 0 && (
          <div className="mt-5">
            <h2 className="text-sm font-semibold text-ink">Resolution Proof</h2>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {issue.resolutionEvidence.map((img, idx) => (
                <a
                  key={idx}
                  href={img.url}
                  target="_blank"
                  rel="noreferrer"
                  className="overflow-hidden rounded-lg border border-emerald-300 bg-canvas"
                >
                  <img
                    src={img.url}
                    alt={`Resolution proof ${idx + 1}`}
                    className="h-44 w-full object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Admin Controls: Assign Technician & Override Priority */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form
            onSubmit={handleAssign}
            className="rounded-xl border border-borderline bg-surface p-5 space-y-3"
          >
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
              <UserCheck className="h-4 w-4 text-accent" />
              Assign Technician
            </h2>
            <select
              value={selectedTechId}
              onChange={(e) => setSelectedTechId(e.target.value)}
              disabled={!['Reported', 'Assigned'].includes(issue.status)}
              className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
            >
              <option value="">Select technician...</option>
              {technicians.map((tech) => (
                <option key={tech._id} value={tech._id}>
                  {tech.name} ({tech.department || 'General'})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Optional assignment instructions..."
              disabled={!['Reported', 'Assigned'].includes(issue.status)}
              className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={
                busyAction === 'assign' ||
                !['Reported', 'Assigned'].includes(issue.status)
              }
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {busyAction === 'assign' ? 'Assigning...' : 'Assign Technician'}
            </button>
          </form>

          <div className="rounded-xl border border-borderline bg-surface p-5 space-y-3">
            <h2 className="text-base font-semibold text-ink">
              Priority Override
            </h2>
            <p className="text-xs text-muted">
              Current score: {issue.priorityScore} pts (auto-calculated from severity, upvotes, and age).
            </p>
            <div className="flex gap-2">
              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="flex-1 rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
              >
                {PRIORITY_LEVELS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={busyAction === 'priority'}
                onClick={handlePriorityChange}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Technician / Admin Status Transition & Progress Notes */}
      {(isAssignedTech || isAdmin) &&
        ['Assigned', 'In Progress'].includes(issue.status) && (
          <div className="rounded-xl border border-borderline bg-surface p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">
              Technician Resolution Workflow
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <label className="block text-xs font-medium uppercase text-muted">
                  Update Status &amp; Upload Resolution Proof
                </label>
                <textarea
                  rows={2}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional completion note or action summary..."
                  className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
                />
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-borderline bg-canvas px-3 py-2.5 text-xs text-muted hover:border-accent">
                  <UploadCloud className="h-4 w-4 text-accent" />
                  <span>
                    {evidenceFiles.length > 0
                      ? `${evidenceFiles.length} resolution photo(s) selected`
                      : 'Attach resolution proof images (optional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) =>
                      setEvidenceFiles(Array.from(e.target.files || []).slice(0, 3))
                    }
                    className="hidden"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  {issue.status === 'Assigned' && (
                    <button
                      type="button"
                      disabled={busyAction.startsWith('status-')}
                      onClick={() => handleStatusTransition('In Progress')}
                      className="rounded-lg border border-borderline bg-canvas px-4 py-2 text-sm font-medium text-ink hover:border-accent"
                    >
                      Start Work (In Progress)
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyAction.startsWith('status-')}
                    onClick={() => handleStatusTransition('Resolved')}
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
                  >
                    Mark as Resolved
                  </button>
                </div>
              </div>

              <form onSubmit={handleAddWorkNote} className="space-y-3">
                <label className="block text-xs font-medium uppercase text-muted">
                  Add Work Progress Note
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={2}
                  value={workNote}
                  onChange={(e) => setWorkNote(e.target.value)}
                  placeholder="e.g., Inspected power supply, ordered replacement HDMI cable..."
                  className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'note'}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-borderline bg-canvas px-4 py-2 text-sm font-medium text-ink hover:border-accent"
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  Add Work Note
                </button>
              </form>
            </div>
          </div>
        )}

      {/* Student Confirmation / Reopen Actions */}
      {(isReporter || isAdmin) &&
        ['Resolved', 'Closed'].includes(issue.status) && (
          <div className="rounded-xl border border-borderline bg-surface p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink">
              Resolution Verification
            </h2>

            <div className="flex flex-wrap gap-3">
              {issue.status === 'Resolved' && (
                <button
                  type="button"
                  disabled={busyAction === 'status-Closed'}
                  onClick={() => handleStatusTransition('Closed')}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Resolution &amp; Close
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowReopenBox((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
              >
                <RotateCcw className="h-4 w-4" />
                Reopen Issue
              </button>
            </div>

            {showReopenBox && (
              <form onSubmit={handleReopen} className="space-y-3 border-t border-borderline pt-3">
                <label className="block text-sm font-medium text-ink">
                  Why does this issue need to be reopened?
                </label>
                <textarea
                  rows={2}
                  required
                  minLength={5}
                  value={reopenReason}
                  onChange={(e) => setReopenReason(e.target.value)}
                  placeholder="Describe why the fix did not resolve the problem..."
                  className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
                />
                <button
                  type="submit"
                  disabled={busyAction === 'reopen'}
                  className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                >
                  {busyAction === 'reopen' ? 'Reopening...' : 'Submit Reopen Request'}
                </button>
              </form>
            )}
          </div>
        )}

      {/* Student Feedback Form */}
      {isReporter &&
        ['Resolved', 'Closed'].includes(issue.status) &&
        !alreadySubmittedCycleFeedback && (
          <form
            onSubmit={handleFeedbackSubmit}
            className="rounded-xl border border-borderline bg-surface p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-ink">
              Rate This Resolution
            </h2>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`rounded-lg border p-2 ${
                    rating >= star
                      ? 'border-accent bg-accent text-white'
                      : 'border-borderline bg-canvas text-muted'
                  }`}
                  aria-label={`Rate ${star} stars`}
                >
                  <Star className="h-4 w-4 fill-current" />
                </button>
              ))}
              <span className="ml-2 text-sm font-medium text-ink">
                {rating} / 5
              </span>
            </div>
            <textarea
              rows={2}
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              placeholder="Optional comment about repair quality or speed..."
              className="w-full rounded-lg border border-borderline bg-canvas px-3 py-2 text-sm text-ink"
            />
            <button
              type="submit"
              disabled={busyAction === 'feedback'}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Submit Feedback
            </button>
          </form>
        )}

      {/* Work Notes & Activity Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-borderline bg-surface p-5">
          <h2 className="text-base font-semibold text-ink">
            Technician Work Notes ({issue.workNotes?.length || 0})
          </h2>
          {issue.workNotes?.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No work notes recorded yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {issue.workNotes.map((entry) => (
                <li
                  key={entry._id}
                  className="rounded-lg border border-borderline bg-canvas p-3"
                >
                  <p className="text-sm text-ink">{entry.note}</p>
                  <p className="mt-1 text-xs text-muted">
                    {entry.addedBy?.name || 'Staff'} • {formatDateTime(entry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-borderline bg-surface p-5">
          <h2 className="text-base font-semibold text-ink">
            Activity Timeline ({issue.activityHistory?.length || 0})
          </h2>
          <ol className="mt-3 space-y-3">
            {(issue.activityHistory || [])
              .slice()
              .reverse()
              .map((act) => (
                <li
                  key={act._id}
                  className="border-l-2 border-accent pl-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {act.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-xs text-muted">
                      {formatDateTime(act.timestamp)}
                    </span>
                  </div>
                  {act.note && <p className="mt-0.5 text-xs text-muted">{act.note}</p>}
                  <p className="mt-0.5 text-xs text-muted">
                    By {act.performedBy?.name || 'System'} ({act.role})
                  </p>
                </li>
              ))}
          </ol>
        </section>
      </div>

      {/* Feedback History */}
      {feedbacks.length > 0 && (
        <section className="rounded-xl border border-borderline bg-surface p-5">
          <h2 className="text-base font-semibold text-ink">Student Feedback</h2>
          <div className="mt-3 space-y-3">
            {feedbacks.map((fb) => (
              <div
                key={fb._id}
                className="rounded-lg border border-borderline bg-canvas p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">
                    {fb.student?.name || 'Student'} • {fb.rating}/5 ★
                  </span>
                  <span className="text-xs text-muted">
                    {formatDateTime(fb.createdAt)}
                  </span>
                </div>
                {fb.comment && (
                  <p className="mt-1 text-sm text-muted">{fb.comment}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete Issue"
        message="Are you sure you want to permanently delete this issue? This action cannot be undone."
        confirmLabel="Delete Issue"
        danger
        loading={busyAction === 'delete'}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
