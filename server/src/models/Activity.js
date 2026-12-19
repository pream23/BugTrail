const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    bug: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bug',
      default: null,
      index: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'bug_created',
        'bug_updated',
        'bug_deleted',
        'status_changed',
        'priority_changed',
        'severity_changed',
        'assigned',
        'unassigned',
        'comment_added',
        'comment_deleted',
        'project_created',
        'project_updated',
        'project_archived',
        'project_deleted',
      ],
    },
    field: {
      type: String,
      default: null,
    },
    oldValue: {
      type: String,
      default: null,
    },
    newValue: {
      type: String,
      default: null,
    },
    summary: {
      type: String,
      required: true,
      maxlength: 500,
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

activitySchema.index({ createdAt: -1 });
activitySchema.index({ bug: 1, createdAt: -1 });

module.exports = mongoose.model('Activity', activitySchema);
