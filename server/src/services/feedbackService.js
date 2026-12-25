import Feedback from '../models/Feedback.js';
import Issue from '../models/Issue.js';
import ApiError from '../utils/ApiError.js';
import { ISSUE_STATUSES } from '../utils/constants.js';

export const submitFeedback = async ({ issueId, studentUser, rating, comment = '' }) => {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new ApiError(404, 'Issue not found.');
  }

  if (issue.createdBy.toString() !== studentUser._id.toString()) {
    throw new ApiError(403, 'Only the student who reported this issue can submit feedback.');
  }

  if (
    issue.status !== ISSUE_STATUSES.RESOLVED &&
    issue.status !== ISSUE_STATUSES.CLOSED
  ) {
    throw new ApiError(400, 'Feedback can only be submitted after the issue is resolved.');
  }

  const existing = await Feedback.findOne({
    issue: issue._id,
    student: studentUser._id,
    resolutionCycle: issue.resolutionCycle,
  });

  if (existing) {
    throw new ApiError(
      409,
      'You have already submitted feedback for this resolution.'
    );
  }

  const feedback = await Feedback.create({
    issue: issue._id,
    student: studentUser._id,
    technician: issue.assignedTo || null,
    resolutionCycle: issue.resolutionCycle,
    rating: Number(rating),
    comment: comment.trim(),
  });

  return Feedback.findById(feedback._id)
    .populate('student', 'name role')
    .populate('technician', 'name role');
};
