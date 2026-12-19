const mongoose = require('mongoose');

const BUG_STATUSES = ['open', 'in_progress', 'in_review', 'resolved', 'closed', 'reopened'];
const BUG_PRIORITIES = ['low', 'medium', 'high', 'critical'];
const BUG_SEVERITIES = ['minor', 'major', 'critical', 'blocker'];

const bugSchema = new mongoose.Schema(
  {
    bugKey: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Bug title is required'],
      trim: true,
      minlength: [3, 'Bug title must be at least 3 characters'],
      maxlength: [180, 'Bug title cannot exceed 180 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    stepsToReproduce: {
      type: String,
      trim: true,
      maxlength: [3000, 'Steps to reproduce cannot exceed 3000 characters'],
      default: '',
    },
    expectedBehavior: {
      type: String,
      trim: true,
      maxlength: [1500, 'Expected behavior cannot exceed 1500 characters'],
      default: '',
    },
    actualBehavior: {
      type: String,
      trim: true,
      maxlength: [1500, 'Actual behavior cannot exceed 1500 characters'],
      default: '',
    },
    environment: {
      type: String,
      trim: true,
      maxlength: [200, 'Environment cannot exceed 200 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: BUG_STATUSES,
        message: 'Invalid bug status',
      },
      default: 'open',
    },
    priority: {
      type: String,
      enum: {
        values: BUG_PRIORITIES,
        message: 'Invalid bug priority',
      },
      default: 'medium',
    },
    severity: {
      type: String,
      enum: {
        values: BUG_SEVERITIES,
        message: 'Invalid bug severity',
      },
      default: 'major',
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project is required'],
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    labels: [
      {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 30,
      },
    ],
    dueDate: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

bugSchema.index({ project: 1, status: 1, priority: 1 });
bugSchema.index({ assignee: 1, status: 1 });
bugSchema.index({ reporter: 1 });
bugSchema.index({ createdAt: -1 });
bugSchema.index({ title: 'text', description: 'text', bugKey: 'text', labels: 'text' });

module.exports = mongoose.model('Bug', bugSchema);
module.exports.BUG_STATUSES = BUG_STATUSES;
module.exports.BUG_PRIORITIES = BUG_PRIORITIES;
module.exports.BUG_SEVERITIES = BUG_SEVERITIES;
