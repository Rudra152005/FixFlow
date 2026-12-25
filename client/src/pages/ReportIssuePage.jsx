import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { AlertTriangle, ArrowBigUp, UploadCloud } from 'lucide-react';
import {
  checkDuplicateIssues,
  createIssue,
  toggleIssueUpvote,
} from '../services/issueService';
import {
  ISSUE_CATEGORIES,
  SEVERITY_LEVELS,
  getErrorMessage,
} from '../utils/constants';
import StatusBadge from '../components/StatusBadge';

export default function ReportIssuePage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Classroom Equipment',
    building: '',
    location: '',
    severity: 'Medium',
  });
  const [files, setFiles] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (form.title.trim().length < 4 || !form.category) {
      setDuplicates([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setCheckingDuplicates(true);
      try {
        const matches = await checkDuplicateIssues({
          title: form.title,
          category: form.category,
          building: form.building,
        });
        setDuplicates(matches || []);
      } catch {
        setDuplicates([]);
      } finally {
        setCheckingDuplicates(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [form.title, form.category, form.building]);

  const handleSupportExisting = async (issueId) => {
    try {
      const res = await toggleIssueUpvote(issueId);
      toast.success(
        res.upvoted
          ? 'Supported existing issue! Redirecting...'
          : 'Vote updated. Redirecting...'
      );
      navigate(`/issues/${issueId}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Unable to support issue.'));
    }
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []).slice(0, 3);
    setFiles(selected);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', form.title.trim());
      formData.append('description', form.description.trim());
      formData.append('category', form.category);
      formData.append('building', form.building.trim());
      formData.append('location', form.location.trim());
      formData.append('severity', form.severity);
      files.forEach((file) => formData.append('images', file));

      const created = await createIssue(formData);
      toast.success('Issue reported successfully.');
      navigate(`/issues/${created._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to submit issue.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Report a Campus Issue</h1>
        <p className="mt-1 text-sm text-muted">
          Describe the problem clearly so administrators can assign the right technician.
        </p>
      </div>

      {/* Duplicate Detection Banner */}
      {(checkingDuplicates || duplicates.length > 0) && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 className="text-sm font-semibold">
              {checkingDuplicates
                ? 'Checking for similar active complaints...'
                : 'Similar active issues already exist'}
            </h2>
          </div>

          {duplicates.length > 0 && (
            <div className="mt-3 space-y-2.5">
              <p className="text-xs text-amber-800">
                Support an existing complaint instead of creating a duplicate, or continue if your issue is distinct.
              </p>
              {duplicates.map((match) => (
                <div
                  key={match._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-canvas p-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/issues/${match._id}`}
                        className="text-sm font-semibold text-ink hover:text-accent"
                      >
                        {match.title}
                      </Link>
                      <StatusBadge status={match.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {match.building} • {match.location} • {match.similarityPercent}% match
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSupportExisting(match._id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
                  >
                    <ArrowBigUp className="h-4 w-4" />
                    Support ({match.upvoteCount})
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-borderline bg-surface p-6"
      >
        <div>
          <label htmlFor="issue-title" className="block text-sm font-medium text-ink">
            Issue Title
          </label>
          <input
            id="issue-title"
            type="text"
            required
            minLength={5}
            maxLength={150}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Projector not turning on in Lecture Hall 204"
            className="mt-1.5 w-full rounded-lg border border-borderline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="issue-category" className="block text-sm font-medium text-ink">
              Category
            </label>
            <select
              id="issue-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-borderline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-severity" className="block text-sm font-medium text-ink">
              Severity
            </label>
            <select
              id="issue-severity"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
              className="mt-1.5 w-full rounded-lg border border-borderline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {SEVERITY_LEVELS.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="issue-building" className="block text-sm font-medium text-ink">
              Campus Building
            </label>
            <input
              id="issue-building"
              type="text"
              required
              value={form.building}
              onChange={(e) => setForm({ ...form, building: e.target.value })}
              placeholder="e.g., Academic Block B"
              className="mt-1.5 w-full rounded-lg border border-borderline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="issue-location" className="block text-sm font-medium text-ink">
              Room / Specific Location
            </label>
            <input
              id="issue-location"
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g., Room 204"
              className="mt-1.5 w-full rounded-lg border border-borderline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="issue-desc" className="block text-sm font-medium text-ink">
            Detailed Description
          </label>
          <textarea
            id="issue-desc"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe what happened, how long it has persisted, and any safety hazards."
            className="mt-1.5 w-full rounded-lg border border-borderline bg-canvas px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ink">
            Upload Issue Images (Optional, max 3 JPEG/PNG/WebP)
          </label>
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-borderline bg-canvas px-4 py-5 text-sm text-muted hover:border-accent">
            <UploadCloud className="h-5 w-5 text-accent" />
            <span>
              {files.length > 0
                ? `${files.length} image(s) selected: ${files.map((f) => f.name).join(', ')}`
                : 'Click to select photos'}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex justify-end gap-3 border-t border-borderline pt-4">
          <Link
            to="/student"
            className="rounded-lg border border-borderline bg-canvas px-4 py-2.5 text-sm font-medium text-ink hover:border-accent"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Issue'}
          </button>
        </div>
      </form>
    </div>
  );
}
