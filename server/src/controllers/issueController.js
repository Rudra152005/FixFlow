import * as issueService from '../services/issueService.js';
import { findSimilarIssues } from '../services/duplicateService.js';
import { submitFeedback } from '../services/feedbackService.js';

export const checkDuplicates = async (req, res, next) => {
  try {
    const matches = await findSimilarIssues(req.body);
    res.status(200).json({
      success: true,
      data: { matches },
    });
  } catch (error) {
    next(error);
  }
};

export const createIssue = async (req, res, next) => {
  try {
    const issue = await issueService.createIssue({
      payload: req.body,
      files: req.files || [],
      user: req.user,
    });
    res.status(201).json({
      success: true,
      message: 'Issue reported successfully.',
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};

export const getIssues = async (req, res, next) => {
  try {
    const result = await issueService.listIssues({
      query: req.query,
      user: req.user,
    });
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getIssueById = async (req, res, next) => {
  try {
    const result = await issueService.getIssueById(req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const updateIssue = async (req, res, next) => {
  try {
    const issue = await issueService.updateIssue({
      issueId: req.params.id,
      payload: req.body,
      user: req.user,
    });
    res.status(200).json({
      success: true,
      message: 'Issue updated successfully.',
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteIssue = async (req, res, next) => {
  try {
    const result = await issueService.deleteIssue({
      issueId: req.params.id,
      user: req.user,
    });
    res.status(200).json({
      success: true,
      message: 'Issue deleted successfully.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleUpvote = async (req, res, next) => {
  try {
    const result = await issueService.toggleUpvote({
      issueId: req.params.id,
      userId: req.user._id,
    });
    res.status(200).json({
      success: true,
      message: result.upvoted ? 'Issue upvoted.' : 'Upvote removed.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const assignTechnician = async (req, res, next) => {
  try {
    const issue = await issueService.assignTechnician({
      issueId: req.params.id,
      technicianId: req.body.technicianId,
      adminUser: req.user,
      note: req.body.note,
    });
    res.status(200).json({
      success: true,
      message: 'Technician assigned successfully.',
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req, res, next) => {
  try {
    const issue = await issueService.updateIssueStatus({
      issueId: req.params.id,
      nextStatus: req.body.status,
      user: req.user,
      note: req.body.note,
      files: req.files || [],
    });
    res.status(200).json({
      success: true,
      message: `Issue status updated to ${issue.status}.`,
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};

export const addWorkNote = async (req, res, next) => {
  try {
    const issue = await issueService.addWorkNote({
      issueId: req.params.id,
      user: req.user,
      note: req.body.note,
    });
    res.status(201).json({
      success: true,
      message: 'Work note added.',
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};

export const reopenIssue = async (req, res, next) => {
  try {
    const issue = await issueService.reopenIssue({
      issueId: req.params.id,
      user: req.user,
      reason: req.body.reason,
    });
    res.status(200).json({
      success: true,
      message: 'Issue reopened successfully.',
      data: { issue },
    });
  } catch (error) {
    next(error);
  }
};

export const createFeedback = async (req, res, next) => {
  try {
    const feedback = await submitFeedback({
      issueId: req.params.id,
      studentUser: req.user,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully.',
      data: { feedback },
    });
  } catch (error) {
    next(error);
  }
};
