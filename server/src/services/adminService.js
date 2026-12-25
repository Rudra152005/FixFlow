import Issue from '../models/Issue.js';
import User from '../models/User.js';
import Feedback from '../models/Feedback.js';
import ApiError from '../utils/ApiError.js';
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  PRIORITY_LEVELS,
  ROLES,
} from '../utils/constants.js';
import { sanitizeUser } from './authService.js';
import { escapeRegex } from './duplicateService.js';

export const getDashboardAnalytics = async () => {
  const [
    totalComplaints,
    statusAgg,
    categoryAgg,
    priorityAgg,
    reopenedCount,
    resolutionAgg,
    feedbackAgg,
    recentIssues,
  ] = await Promise.all([
    Issue.countDocuments(),
    Issue.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Issue.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Issue.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Issue.countDocuments({ 'reopenInfo.isReopened': true }),
    Issue.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      {
        $project: {
          durationHours: {
            $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgHours: { $avg: '$durationHours' },
        },
      },
    ]),
    Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalFeedbacks: { $sum: 1 },
        },
      },
    ]),
    Issue.find()
      .select('title status priority category building activityHistory updatedAt')
      .populate('activityHistory.performedBy', 'name role')
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const statusMap = Object.fromEntries(statusAgg.map((item) => [item._id, item.count]));
  const categoryMap = Object.fromEntries(categoryAgg.map((item) => [item._id, item.count]));
  const priorityMap = Object.fromEntries(priorityAgg.map((item) => [item._id, item.count]));

  const byCategory = ISSUE_CATEGORIES.map((category) => ({
    name: category,
    count: categoryMap[category] || 0,
  }));

  const byPriority = PRIORITY_LEVELS.map((priority) => ({
    name: priority,
    count: priorityMap[priority] || 0,
  }));

  const byStatus = Object.values(ISSUE_STATUSES).map((status) => ({
    name: status,
    count: statusMap[status] || 0,
  }));

  const recentActivity = recentIssues
    .flatMap((issue) =>
      (issue.activityHistory || []).map((entry) => ({
        issueId: issue._id,
        issueTitle: issue.title,
        building: issue.building,
        action: entry.action,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        note: entry.note,
        performedBy: entry.performedBy?.name || 'System',
        role: entry.role,
        timestamp: entry.timestamp,
      }))
    )
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 12);

  return {
    summary: {
      totalComplaints,
      openComplaints: statusMap[ISSUE_STATUSES.REPORTED] || 0,
      assignedComplaints: statusMap[ISSUE_STATUSES.ASSIGNED] || 0,
      inProgressComplaints: statusMap[ISSUE_STATUSES.IN_PROGRESS] || 0,
      resolvedComplaints:
        (statusMap[ISSUE_STATUSES.RESOLVED] || 0) +
        (statusMap[ISSUE_STATUSES.CLOSED] || 0),
      closedComplaints: statusMap[ISSUE_STATUSES.CLOSED] || 0,
      reopenedComplaints: reopenedCount,
      averageResolutionHours: resolutionAgg[0]
        ? Number(resolutionAgg[0].avgHours.toFixed(1))
        : 0,
      averageFeedbackRating: feedbackAgg[0]
        ? Number(feedbackAgg[0].avgRating.toFixed(1))
        : 0,
      totalFeedbacks: feedbackAgg[0]?.totalFeedbacks || 0,
    },
    byCategory,
    byPriority,
    byStatus,
    recentActivity,
  };
};

export const listUsers = async ({ role = '', search = '', page = 1, limit = 20 }) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const filter = {};
  if (role && Object.values(ROLES).includes(role)) {
    filter.role = role;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(sanitizeUser),
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
};

export const updateUserRole = async ({ targetUserId, role, isActive, adminUser }) => {
  const user = await User.findById(targetUserId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user._id.toString() === adminUser._id.toString()) {
    if (role && role !== ROLES.ADMIN) {
      throw new ApiError(400, 'Administrators cannot demote their own role.');
    }
    if (isActive === false) {
      throw new ApiError(400, 'Administrators cannot deactivate their own account.');
    }
  }

  if (role) {
    user.role = role;
  }
  if (typeof isActive === 'boolean') {
    user.isActive = isActive;
  }

  await user.save();
  return sanitizeUser(user);
};

export const changeIssuePriority = async ({ issueId, priority, adminUser, note = '' }) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const previousPriority = issue.priority;
  issue.priority = priority;
  issue.priorityOverriddenByAdmin = true;

  issue.activityHistory.push({
    action: 'PRIORITY_CHANGED',
    fromStatus: issue.status,
    toStatus: issue.status,
    note:
      note?.trim() ||
      `Priority changed from ${previousPriority} to ${priority} by admin`,
    performedBy: adminUser._id,
    role: adminUser.role,
  });

  await issue.save();
  return Issue.findById(issue._id)
    .populate('createdBy', 'name email role')
    .populate('assignedTo', 'name email role');
};
