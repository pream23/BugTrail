const mongoose = require('mongoose');
const Project = require('../models/Project');
const Bug = require('../models/Bug');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const User = require('../models/User');
const { logActivity } = require('../utils/activityLogger');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const attachProjectStats = async (projects) => {
  if (!projects.length) return [];
  const ids = projects.map((p) => p._id);

  const statsAgg = await Bug.aggregate([
    { $match: { project: { $in: ids } } },
    {
      $group: {
        _id: '$project',
        totalBugs: { $sum: 1 },
        openBugs: {
          $sum: {
            $cond: [{ $in: ['$status', ['open', 'in_progress', 'in_review', 'reopened']] }, 1, 0],
          },
        },
        resolvedBugs: {
          $sum: {
            $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0],
          },
        },
        criticalBugs: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$priority', 'critical'] },
                  { $in: ['$status', ['open', 'in_progress', 'in_review', 'reopened']] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(statsAgg.map((s) => [String(s._id), s]));

  return projects.map((p) => {
    const s = statsMap.get(String(p._id));
    return {
      ...p,
      stats: {
        totalBugs: s?.totalBugs || 0,
        openBugs: s?.openBugs || 0,
        resolvedBugs: s?.resolvedBugs || 0,
        criticalBugs: s?.criticalBugs || 0,
      },
    };
  });
};

// GET /api/projects
const listProjects = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (status && ['active', 'archived'].includes(status)) {
    filter.status = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { key: regex }, { description: regex }];
  }

  const projects = await Project.find(filter)
    .populate('owner', 'name email role avatarColor')
    .populate('members', 'name email role avatarColor jobTitle')
    .sort({ status: 1, createdAt: -1 })
    .lean();

  const withStats = await attachProjectStats(projects);

  res.json({
    success: true,
    count: withStats.length,
    projects: withStats,
  });
});

// GET /api/projects/:id
const getProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id)
    .populate('owner', 'name email role avatarColor')
    .populate('members', 'name email role avatarColor jobTitle')
    .lean();

  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const [withStats] = await attachProjectStats([project]);

  const statusBreakdown = await Bug.aggregate([
    { $match: { project: new mongoose.Types.ObjectId(req.params.id) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const priorityBreakdown = await Bug.aggregate([
    { $match: { project: new mongoose.Types.ObjectId(req.params.id) } },
    { $group: { _id: '$priority', count: { $sum: 1 } } },
  ]);

  const recentActivity = await Activity.find({ project: project._id })
    .populate('actor', 'name role avatarColor')
    .populate('bug', 'bugKey title')
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  res.json({
    success: true,
    project: {
      ...withStats,
      statusBreakdown,
      priorityBreakdown,
      recentActivity,
    },
  });
});

// POST /api/projects (admin only)
const createProject = asyncHandler(async (req, res) => {
  const { name, key, description, color, members = [] } = req.body;
  const upperKey = key.toUpperCase().trim();

  const existing = await Project.findOne({ key: upperKey });
  if (existing) {
    throw new ApiError(409, `A project with key "${upperKey}" already exists.`);
  }

  // Ensure valid member IDs and include creator
  const uniqueMembers = Array.from(new Set([String(req.user._id), ...members.map(String)]));
  if (members.length > 0) {
    const validCount = await User.countDocuments({ _id: { $in: uniqueMembers } });
    if (validCount !== uniqueMembers.length) {
      throw new ApiError(400, 'One or more selected members do not exist.');
    }
  }

  const project = await Project.create({
    name: name.trim(),
    key: upperKey,
    description: description || '',
    color: color || '#4f46e5',
    owner: req.user._id,
    members: uniqueMembers,
  });

  await logActivity({
    project: project._id,
    actor: req.user._id,
    action: 'project_created',
    summary: `created project ${project.name} (${project.key})`,
  });

  const populated = await Project.findById(project._id)
    .populate('owner', 'name email role avatarColor')
    .populate('members', 'name email role avatarColor jobTitle')
    .lean();

  const [withStats] = await attachProjectStats([populated]);

  res.status(201).json({
    success: true,
    message: 'Project created successfully.',
    project: withStats,
  });
});

// PUT /api/projects/:id (admin only)
const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const { name, description, status, color, members } = req.body;
  const prevStatus = project.status;

  if (name !== undefined) project.name = name.trim();
  if (description !== undefined) project.description = description;
  if (status !== undefined) project.status = status;
  if (color !== undefined) project.color = color;

  if (members !== undefined) {
    const uniqueMembers = Array.from(new Set([String(project.owner), ...members.map(String)]));
    const validCount = await User.countDocuments({ _id: { $in: uniqueMembers } });
    if (validCount !== uniqueMembers.length) {
      throw new ApiError(400, 'One or more selected members do not exist.');
    }
    project.members = uniqueMembers;
  }

  await project.save();

  await logActivity({
    project: project._id,
    actor: req.user._id,
    action: status && status !== prevStatus && status === 'archived' ? 'project_archived' : 'project_updated',
    field: status && status !== prevStatus ? 'status' : null,
    oldValue: status && status !== prevStatus ? prevStatus : null,
    newValue: status && status !== prevStatus ? status : null,
    summary:
      status && status !== prevStatus
        ? `changed project ${project.key} status from ${prevStatus} to ${status}`
        : `updated project ${project.name} (${project.key})`,
  });

  const populated = await Project.findById(project._id)
    .populate('owner', 'name email role avatarColor')
    .populate('members', 'name email role avatarColor jobTitle')
    .lean();

  const [withStats] = await attachProjectStats([populated]);

  res.json({
    success: true,
    message: 'Project updated successfully.',
    project: withStats,
  });
});

// DELETE /api/projects/:id (admin only)
const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  const bugIds = await Bug.find({ project: project._id }).distinct('_id');
  await Promise.all([
    Comment.deleteMany({ bug: { $in: bugIds } }),
    Activity.deleteMany({ project: project._id }),
    Bug.deleteMany({ project: project._id }),
    project.deleteOne(),
  ]);

  res.json({
    success: true,
    message: `Project ${project.key} and ${bugIds.length} associated bug(s) deleted.`,
  });
});

module.exports = {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
};
