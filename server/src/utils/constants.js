export const ROLES = {
  STUDENT: 'student',
  TECHNICIAN: 'technician',
  ADMIN: 'admin',
};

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

export const ISSUE_STATUSES = {
  REPORTED: 'Reported',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const ALL_STATUSES = Object.values(ISSUE_STATUSES);

export const ACTIVE_STATUSES = [
  ISSUE_STATUSES.REPORTED,
  ISSUE_STATUSES.ASSIGNED,
  ISSUE_STATUSES.IN_PROGRESS,
];

/**
 * Permitted lifecycle transitions enforced on the backend.
 * Reopening uses a dedicated endpoint/action from Resolved or Closed back to Reported.
 */
export const ALLOWED_STATUS_TRANSITIONS = {
  [ISSUE_STATUSES.REPORTED]: [ISSUE_STATUSES.ASSIGNED],
  [ISSUE_STATUSES.ASSIGNED]: [ISSUE_STATUSES.IN_PROGRESS, ISSUE_STATUSES.RESOLVED],
  [ISSUE_STATUSES.IN_PROGRESS]: [ISSUE_STATUSES.RESOLVED],
  [ISSUE_STATUSES.RESOLVED]: [ISSUE_STATUSES.CLOSED],
  [ISSUE_STATUSES.CLOSED]: [],
};

export const NOTIFICATION_TYPES = {
  ISSUE_REPORTED: 'ISSUE_REPORTED',
  TECHNICIAN_ASSIGNED: 'TECHNICIAN_ASSIGNED',
  STATUS_CHANGED: 'STATUS_CHANGED',
  ISSUE_RESOLVED: 'ISSUE_RESOLVED',
  ISSUE_REOPENED: 'ISSUE_REOPENED',
};
