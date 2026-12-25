import Issue from '../models/Issue.js';
import { ISSUE_STATUSES } from '../utils/constants.js';
import * as issueService from '../services/issueService.js';

export const getAssignedIssues = async (req, res, next) => {
  try {
    const query = {
      ...req.query,
      assignedToMe: 'true',
    };

    const [listResult, pendingCount, inProgressCount, completedCount] =
      await Promise.all([
        issueService.listIssues({ query, user: req.user }),
        Issue.countDocuments({
          assignedTo: req.user._id,
          status: ISSUE_STATUSES.ASSIGNED,
        }),
        Issue.countDocuments({
          assignedTo: req.user._id,
          status: ISSUE_STATUSES.IN_PROGRESS,
        }),
        Issue.countDocuments({
          assignedTo: req.user._id,
          status: { $in: [ISSUE_STATUSES.RESOLVED, ISSUE_STATUSES.CLOSED] },
        }),
      ]);

    res.status(200).json({
      success: true,
      data: {
        ...listResult,
        stats: {
          pendingCount,
          inProgressCount,
          completedCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
