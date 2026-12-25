import Issue from '../models/Issue.js';
import User from '../models/User.js';
import Feedback from '../models/Feedback.js';
import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import {
  ALLOWED_STATUS_TRANSITIONS,
  ISSUE_STATUSES,
  NOTIFICATION_TYPES,
  ROLES,
} from '../utils/constants.js';
import { calculatePriority } from './priorityService.js';
import { uploadFilesToCloudinary } from './uploadService.js';
import { createNotification, notifyAdmins } from './notificationService.js';
import { escapeRegex } from './duplicateService.js';

const ISSUE_POPULATE = [
  { path: 'createdBy', select: 'name email role department' },
  { path: 'assignedTo', select: 'name email role department phone' },
  { path: 'workNotes.addedBy', select: 'name role' },
  { path: 'resolutionEvidence.uploadedBy', select: 'name role' },
  { path: 'activityHistory.performedBy', select: 'name role' },
  { path: 'reopenInfo.reopenedBy', select: 'name role' },
];

export const createIssue = async ({ payload, files = [], user }) => {
  const uploadedImages = files.length
    ? await uploadFilesToCloudinary(files, 'fixflow/issues')
    : [];

  const { priority, priorityScore } = calculatePriority({
    severity: payload.severity || 'Medium',
    upvoteCount: 0,
    createdAt: new Date(),
  });

  const issue = await Issue.create({
    title: payload.title,
    description: payload.description,
    category: payload.category,
    building: payload.building,
    location: payload.location,
    severity: payload.severity || 'Medium',
    priority,
    priorityScore,
    status: ISSUE_STATUSES.REPORTED,
    createdBy: user._id,
    images: uploadedImages,
    activityHistory: [
      {
        action: 'ISSUE_REPORTED',
        fromStatus: null,
        toStatus: ISSUE_STATUSES.REPORTED,
        note: 'Issue reported by student',
        performedBy: user._id,
        role: user.role,
      },
    ],
  });

  await Promise.all([
    createNotification({
      recipientId: user._id,
      issueId: issue._id,
      type: NOTIFICATION_TYPES.ISSUE_REPORTED,
      title: 'Issue Reported',
      message: `Your issue "${issue.title}" has been logged and is awaiting triage.`,
    }),
    notifyAdmins({
      issueId: issue._id,
      type: NOTIFICATION_TYPES.ISSUE_REPORTED,
      title: 'New Campus Issue Reported',
      message: `${user.name} reported "${issue.title}" (${issue.category} - ${issue.building}).`,
      excludeUserId: user._id,
    }),
  ]);

  return Issue.findById(issue._id).populate(ISSUE_POPULATE);
};

export const listIssues = async ({ query = {}, user }) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = {};

  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.severity) filter.severity = query.severity;
  if (query.building) {
    filter.building = { $regex: new RegExp(escapeRegex(query.building.trim()), 'i') };
  }
  if (query.reopened === 'true') {
    filter['reopenInfo.isReopened'] = true;
  }
  if (query.mine === 'true' && user) {
    filter.createdBy = user._id;
  }
  if (query.assignedToMe === 'true' && user) {
    filter.assignedTo = user._id;
  }

  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { title: regex },
      { description: regex },
      { building: regex },
      { location: regex },
    ];
  }

  let sort = { createdAt: -1 };
  switch (query.sort) {
    case 'oldest':
      sort = { createdAt: 1 };
      break;
    case 'upvotes':
      sort = { upvoteCount: -1, createdAt: -1 };
      break;
    case 'priority':
      sort = { priorityScore: -1, createdAt: -1 };
      break;
    default:
      sort = { createdAt: -1 };
  }

  const [issues, total] = await Promise.all([
    Issue.find(filter)
      .populate('createdBy', 'name email role')
      .populate('assignedTo', 'name email role')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Issue.countDocuments(filter),
  ]);

  return {
    issues,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getIssueById = async (issueId) => {
  const issue = await Issue.findById(issueId).populate(ISSUE_POPULATE);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const feedbacks = await Feedback.find({ issue: issue._id })
    .populate('student', 'name role')
    .sort({ createdAt: -1 });

  return { issue, feedbacks };
};

export const updateIssue = async ({ issueId, payload, user }) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const isOwner = issue.createdBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to edit this issue.');
  }

  if (!isAdmin && issue.status !== ISSUE_STATUSES.REPORTED) {
    throw new ApiError(400, 'Students can only edit an issue before it is assigned.');
  }

  const editableFields = ['title', 'description', 'category', 'building', 'location', 'severity'];
  for (const field of editableFields) {
    if (payload[field] !== undefined) {
      issue[field] = payload[field];
    }
  }

  if (!issue.priorityOverriddenByAdmin) {
    const calculated = calculatePriority({
      severity: issue.severity,
      upvoteCount: issue.upvoteCount,
      createdAt: issue.createdAt,
    });
    issue.priority = calculated.priority;
    issue.priorityScore = calculated.priorityScore;
  }

  issue.activityHistory.push({
    action: 'ISSUE_UPDATED',
    fromStatus: issue.status,
    toStatus: issue.status,
    note: 'Issue details updated',
    performedBy: user._id,
    role: user.role,
  });

  await issue.save();
  return Issue.findById(issue._id).populate(ISSUE_POPULATE);
};

export const deleteIssue = async ({ issueId, user }) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const isOwner = issue.createdBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this issue.');
  }

  if (!isAdmin && issue.status !== ISSUE_STATUSES.REPORTED) {
    throw new ApiError(400, 'Issues can only be deleted by the reporter while status is Reported.');
  }

  await Promise.all([
    Feedback.deleteMany({ issue: issue._id }),
    Notification.deleteMany({ issue: issue._id }),
    issue.deleteOne(),
  ]);

  return { deletedId: issueId };
};

export const toggleUpvote = async ({ issueId, userId }) => {
  const existing = await Issue.findById(issueId);
  if (!existing) {
    throw new ApiError(404, 'Issue not found.');
  }

  const alreadyUpvoted = existing.upvoters.some(
    (id) => id.toString() === userId.toString()
  );

  // Use atomic update operators to guarantee one vote per user under concurrent requests.
  const updated = alreadyUpvoted
    ? await Issue.findOneAndUpdate(
        { _id: issueId, upvoters: userId },
        { $pull: { upvoters: userId } },
        { new: true }
      )
    : await Issue.findOneAndUpdate(
        { _id: issueId, upvoters: { $ne: userId } },
        { $addToSet: { upvoters: userId } },
        { new: true }
      );

  const issue = updated || (await Issue.findById(issueId));
  issue.upvoteCount = issue.upvoters.length;

  const calculated = calculatePriority({
    severity: issue.severity,
    upvoteCount: issue.upvoteCount,
    createdAt: issue.createdAt,
  });

  issue.priorityScore = calculated.priorityScore;
  if (!issue.priorityOverriddenByAdmin) {
    issue.priority = calculated.priority;
  }

  await issue.save();

  return {
    issueId: issue._id,
    upvoted: !alreadyUpvoted,
    upvoteCount: issue.upvoteCount,
    priority: issue.priority,
    priorityScore: issue.priorityScore,
  };
};

export const assignTechnician = async ({ issueId, technicianId, adminUser, note = '' }) => {
  const [issue, technician] = await Promise.all([
    Issue.findById(issueId),
    User.findById(technicianId),
  ]);

  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  if (!technician || !technician.isActive || technician.role !== ROLES.TECHNICIAN) {
    throw new ApiError(400, 'Selected user must be an active technician.');
  }

  if (
    issue.status !== ISSUE_STATUSES.REPORTED &&
    issue.status !== ISSUE_STATUSES.ASSIGNED
  ) {
    throw new ApiError(
      400,
      `Cannot assign technician when issue status is '${issue.status}'.`
    );
  }

  const fromStatus = issue.status;
  issue.assignedTo = technician._id;
  issue.assignedAt = new Date();
  issue.status = ISSUE_STATUSES.ASSIGNED;

  issue.activityHistory.push({
    action: 'TECHNICIAN_ASSIGNED',
    fromStatus,
    toStatus: ISSUE_STATUSES.ASSIGNED,
    note: note || `Assigned to technician ${technician.name}`,
    performedBy: adminUser._id,
    role: adminUser.role,
  });

  await issue.save();

  await Promise.all([
    createNotification({
      recipientId: technician._id,
      issueId: issue._id,
      type: NOTIFICATION_TYPES.TECHNICIAN_ASSIGNED,
      title: 'New Issue Assigned',
      message: `You have been assigned "${issue.title}" (${issue.building} - ${issue.location}).`,
    }),
    createNotification({
      recipientId: issue.createdBy,
      issueId: issue._id,
      type: NOTIFICATION_TYPES.TECHNICIAN_ASSIGNED,
      title: 'Technician Assigned',
      message: `${technician.name} has been assigned to your issue "${issue.title}".`,
    }),
  ]);

  return Issue.findById(issue._id).populate(ISSUE_POPULATE);
};

export const updateIssueStatus = async ({
  issueId,
  nextStatus,
  user,
  note = '',
  files = [],
}) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[issue.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid status transition from '${issue.status}' to '${nextStatus}'.`
    );
  }

  const isAdmin = user.role === ROLES.ADMIN;
  const isAssignedTech =
    user.role === ROLES.TECHNICIAN &&
    issue.assignedTo &&
    issue.assignedTo.toString() === user._id.toString();
  const isReporter = issue.createdBy.toString() === user._id.toString();

  if (nextStatus === ISSUE_STATUSES.IN_PROGRESS || nextStatus === ISSUE_STATUSES.RESOLVED) {
    if (!isAssignedTech && !isAdmin) {
      throw new ApiError(
        403,
        'Only the assigned technician or an administrator can move this issue to In Progress or Resolved.'
      );
    }
  } else if (nextStatus === ISSUE_STATUSES.CLOSED) {
    if (!isReporter && !isAdmin) {
      throw new ApiError(
        403,
        'Only the reporting student or an administrator can close a resolved issue.'
      );
    }
  } else {
    throw new ApiError(403, 'Unauthorized status transition.');
  }

  if (files.length > 0) {
    const uploadedProof = await uploadFilesToCloudinary(files, 'fixflow/resolutions');
    uploadedProof.forEach((asset) => {
      issue.resolutionEvidence.push({
        ...asset,
        uploadedBy: user._id,
        uploadedAt: new Date(),
      });
    });
  }

  if (note && note.trim()) {
    issue.workNotes.push({
      note: note.trim(),
      addedBy: user._id,
    });
  }

  const fromStatus = issue.status;
  issue.status = nextStatus;

  if (nextStatus === ISSUE_STATUSES.RESOLVED) {
    issue.resolvedAt = new Date();
    issue.reopenInfo.isReopened = false;
  }

  if (nextStatus === ISSUE_STATUSES.CLOSED) {
    issue.closedAt = new Date();
  }

  issue.activityHistory.push({
    action: nextStatus === ISSUE_STATUSES.RESOLVED ? 'ISSUE_RESOLVED' : 'STATUS_CHANGED',
    fromStatus,
    toStatus: nextStatus,
    note: note?.trim() || `Status updated from ${fromStatus} to ${nextStatus}`,
    performedBy: user._id,
    role: user.role,
  });

  await issue.save();

  const notifType =
    nextStatus === ISSUE_STATUSES.RESOLVED
      ? NOTIFICATION_TYPES.ISSUE_RESOLVED
      : NOTIFICATION_TYPES.STATUS_CHANGED;

  const notificationPromises = [];
  if (issue.createdBy.toString() !== user._id.toString()) {
    notificationPromises.push(
      createNotification({
        recipientId: issue.createdBy,
        issueId: issue._id,
        type: notifType,
        title:
          nextStatus === ISSUE_STATUSES.RESOLVED
            ? 'Issue Marked Resolved'
            : 'Issue Status Updated',
        message: `Your issue "${issue.title}" is now ${nextStatus}.`,
      })
    );
  }

  if (
    nextStatus === ISSUE_STATUSES.CLOSED &&
    issue.assignedTo &&
    issue.assignedTo.toString() !== user._id.toString()
  ) {
    notificationPromises.push(
      createNotification({
        recipientId: issue.assignedTo,
        issueId: issue._id,
        type: NOTIFICATION_TYPES.STATUS_CHANGED,
        title: 'Resolution Confirmed',
        message: `Issue "${issue.title}" has been confirmed and closed.`,
      })
    );
  }

  await Promise.all(notificationPromises);

  return Issue.findById(issue._id).populate(ISSUE_POPULATE);
};

export const addWorkNote = async ({ issueId, user, note }) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const isAdmin = user.role === ROLES.ADMIN;
  const isAssignedTech =
    user.role === ROLES.TECHNICIAN &&
    issue.assignedTo &&
    issue.assignedTo.toString() === user._id.toString();

  if (!isAdmin && !isAssignedTech) {
    throw new ApiError(403, 'Only the assigned technician or an admin can add work notes.');
  }

  issue.workNotes.push({
    note: note.trim(),
    addedBy: user._id,
  });

  issue.activityHistory.push({
    action: 'WORK_NOTE_ADDED',
    fromStatus: issue.status,
    toStatus: issue.status,
    note: note.trim(),
    performedBy: user._id,
    role: user.role,
  });

  await issue.save();
  return Issue.findById(issue._id).populate(ISSUE_POPULATE);
};

export const reopenIssue = async ({ issueId, user, reason }) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  const isOwner = issue.createdBy.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Only the reporting student or an admin can reopen this issue.');
  }

  if (
    issue.status !== ISSUE_STATUSES.RESOLVED &&
    issue.status !== ISSUE_STATUSES.CLOSED
  ) {
    throw new ApiError(400, 'Only Resolved or Closed issues can be reopened.');
  }

  const fromStatus = issue.status;
  const previousTech = issue.assignedTo;

  issue.status = ISSUE_STATUSES.REPORTED;
  issue.resolvedAt = null;
  issue.closedAt = null;
  issue.assignedTo = null;
  issue.assignedAt = null;
  issue.resolutionCycle += 1;
  issue.reopenInfo = {
    isReopened: true,
    reopenCount: (issue.reopenInfo?.reopenCount || 0) + 1,
    lastReopenReason: reason.trim(),
    reopenedBy: user._id,
    reopenedAt: new Date(),
  };

  issue.activityHistory.push({
    action: 'ISSUE_REOPENED',
    fromStatus,
    toStatus: ISSUE_STATUSES.REPORTED,
    note: `Reopened: ${reason.trim()}`,
    performedBy: user._id,
    role: user.role,
  });

  await issue.save();

  const tasks = [
    notifyAdmins({
      issueId: issue._id,
      type: NOTIFICATION_TYPES.ISSUE_REOPENED,
      title: 'Issue Reopened',
      message: `"${issue.title}" was reopened: ${reason.trim()}`,
      excludeUserId: user._id,
    }),
  ];

  if (previousTech && previousTech.toString() !== user._id.toString()) {
    tasks.push(
      createNotification({
        recipientId: previousTech,
        issueId: issue._id,
        type: NOTIFICATION_TYPES.ISSUE_REOPENED,
        title: 'Previously Resolved Issue Reopened',
        message: `"${issue.title}" was reopened by ${user.name}: ${reason.trim()}`,
      })
    );
  }

  await Promise.all(tasks);

  return Issue.findById(issue._id).populate(ISSUE_POPULATE);
};
