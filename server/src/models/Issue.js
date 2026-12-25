import mongoose from 'mongoose';
import {
  ALL_STATUSES,
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  PRIORITY_LEVELS,
  SEVERITY_LEVELS,
} from '../utils/constants.js';

const imageAssetSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const resolutionEvidenceSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: '' },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const workNoteSchema = new mongoose.Schema(
  {
    note: {
      type: String,
      required: [true, 'Work note cannot be empty'],
      trim: true,
      maxlength: [1000, 'Work note cannot exceed 1000 characters'],
    },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const activityHistorySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: null },
    note: { type: String, trim: true, default: '' },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const normalizeText = (text = '') =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const issueSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    normalizedTitle: {
      type: String,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Detailed description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ISSUE_CATEGORIES,
        message: 'Invalid issue category',
      },
    },
    building: {
      type: String,
      required: [true, 'Campus building is required'],
      trim: true,
      maxlength: [100, 'Building name cannot exceed 100 characters'],
    },
    location: {
      type: String,
      required: [true, 'Room number or specific location is required'],
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: {
        values: SEVERITY_LEVELS,
        message: 'Invalid severity level',
      },
      default: 'Medium',
    },
    priority: {
      type: String,
      enum: PRIORITY_LEVELS,
      default: 'Medium',
    },
    priorityScore: {
      type: Number,
      default: 0,
    },
    priorityOverriddenByAdmin: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ALL_STATUSES,
      default: ISSUE_STATUSES.REPORTED,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    images: {
      type: [imageAssetSchema],
      default: [],
    },
    resolutionEvidence: {
      type: [resolutionEvidenceSchema],
      default: [],
    },
    workNotes: {
      type: [workNoteSchema],
      default: [],
    },
    upvoters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    resolutionCycle: {
      type: Number,
      default: 1,
      min: 1,
    },
    reopenInfo: {
      isReopened: { type: Boolean, default: false },
      reopenCount: { type: Number, default: 0 },
      lastReopenReason: { type: String, trim: true, default: '' },
      reopenedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reopenedAt: { type: Date, default: null },
    },
    activityHistory: {
      type: [activityHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

issueSchema.index({ status: 1, category: 1, building: 1 });
issueSchema.index({ createdBy: 1, createdAt: -1 });
issueSchema.index({ assignedTo: 1, status: 1 });
issueSchema.index({ priorityScore: -1, createdAt: -1 });

issueSchema.pre('validate', function syncDerivedFields(next) {
  if (this.title) {
    this.normalizedTitle = normalizeText(this.title);
  }
  if (Array.isArray(this.upvoters)) {
    this.upvoteCount = this.upvoters.length;
  }
  next();
});

const Issue = mongoose.model('Issue', issueSchema);

export { normalizeText };
export default Issue;
