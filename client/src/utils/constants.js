export const ISSUE_CATEGORIES = [
  'Electricity',
  'Water Supply',
  'Internet/Wi-Fi',
  'Classroom Equipment',
  'Furniture',
  'Cleanliness',
  'Other',
];

export const SEVERITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];
export const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];
export const STATUS_LIST = ['Reported', 'Assigned', 'In Progress', 'Resolved', 'Closed'];

export const STATUS_BADGE_CLASSES = {
  Reported: 'bg-stone-200 text-stone-800 border-stone-300',
  Assigned: 'bg-amber-100 text-amber-900 border-amber-300',
  'In Progress': 'bg-sky-100 text-sky-900 border-sky-300',
  Resolved: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Closed: 'bg-neutral-200 text-neutral-700 border-neutral-300',
};

export const PRIORITY_BADGE_CLASSES = {
  Low: 'bg-stone-100 text-stone-700 border-stone-300',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  High: 'bg-orange-100 text-orange-900 border-orange-300',
  Critical: 'bg-red-100 text-red-900 border-red-300',
};

export const formatDateTime = (dateValue) => {
  if (!dateValue) return '—';
  return new Date(dateValue).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatRelativeTime = (dateValue) => {
  if (!dateValue) return '';
  const diffMs = Date.now() - new Date(dateValue).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

export const getErrorMessage = (error, fallback = 'Something went wrong.') => {
  if (error?.code === 'ERR_NETWORK' || (!error?.response && error?.message === 'Network Error')) {
    const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
    return `Cannot reach the FixFlow backend (${apiBase}). Start the server on port 5000 and try again.`;
  }
  return error?.response?.data?.message || error?.message || fallback;
};
