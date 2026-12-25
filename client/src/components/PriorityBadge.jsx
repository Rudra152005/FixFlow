import { PRIORITY_BADGE_CLASSES } from '../utils/constants';

export default function PriorityBadge({ priority }) {
  const classes =
    PRIORITY_BADGE_CLASSES[priority] || 'bg-stone-100 text-stone-700 border-stone-300';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${classes}`}
    >
      {priority} Priority
    </span>
  );
}
