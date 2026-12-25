import { STATUS_BADGE_CLASSES } from '../utils/constants';

export default function StatusBadge({ status }) {
  const classes =
    STATUS_BADGE_CLASSES[status] || 'bg-stone-100 text-stone-800 border-stone-300';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      {status}
    </span>
  );
}
