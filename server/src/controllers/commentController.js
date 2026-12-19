const Comment = require('../models/Comment');
const Bug = require('../models/Bug');
const { logActivity } = require('../utils/activityLogger');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/bugs/:id/comments
const listComments = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id).select('_id');
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  const comments = await Comment.find({ bug: bug._id })
    .populate('author', 'name email role avatarColor jobTitle')
    .sort({ createdAt: 1 })
    .lean();

  res.json({
    success: true,
    count: comments.length,
    comments,
  });
});

// POST /api/bugs/:id/comments
const addComment = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id).select('_id bugKey project');
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  const comment = await Comment.create({
    bug: bug._id,
    author: req.user._id,
    body: req.body.body.trim(),
  });

  await logActivity({
    bug: bug._id,
    project: bug.project,
    actor: req.user._id,
    action: 'comment_added',
    summary: `commented on ${bug.bugKey}`,
  });

  const populated = await Comment.findById(comment._id)
    .populate('author', 'name email role avatarColor jobTitle')
    .lean();

  res.status(201).json({
    success: true,
    message: 'Comment added.',
    comment: populated,
  });
});

// DELETE /api/bugs/:id/comments/:commentId
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findOne({
    _id: req.params.commentId,
    bug: req.params.id,
  });

  if (!comment) {
    throw new ApiError(404, 'Comment not found.');
  }

  const isAdmin = req.user.role === 'admin';
  const isAuthor = String(comment.author) === String(req.user._id);
  if (!isAdmin && !isAuthor) {
    throw new ApiError(403, 'You can only delete your own comments.');
  }

  const bug = await Bug.findById(req.params.id).select('_id bugKey project');
  await comment.deleteOne();

  if (bug) {
    await logActivity({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'comment_deleted',
      summary: `deleted a comment on ${bug.bugKey}`,
    });
  }

  res.json({
    success: true,
    message: 'Comment deleted.',
  });
});

module.exports = { listComments, addComment, deleteComment };
