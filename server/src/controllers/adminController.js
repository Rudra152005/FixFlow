import * as adminService from '../services/adminService.js';

export const getDashboard = async (req, res, next) => {
  try {
    const analytics = await adminService.getDashboardAnalytics();
    res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const result = await adminService.listUsers(req.query);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateUserRole = async (req, res, next) => {
  try {
    const user = await adminService.updateUserRole({
      targetUserId: req.params.id,
      role: req.body.role,
      isActive: req.body.isActive,
      adminUser: req.user,
    });
    res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

export const changeIssuePriority = async (req, res, next) => {
  try {
    const issue = await adminService.changeIssuePriority({
      issueId: req.params.id,
      priority: req.body.priority,
      adminUser: req.user,
      note: req.body.note,
    });
    res.status(200).json({
      success: true,
      message: `Issue priority updated to ${issue.priority}.`,
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};
