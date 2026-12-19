const Bug = require('../models/Bug');
const Project = require('../models/Project');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const { nextBugKey } = require('../utils/bugKey');
const { logActivity } = require('../utils/activityLogger');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const populateBug = (query) =>
  query
    .populate('project', 'name key color status')
    .populate('reporter', 'name email role avatarColor jobTitle')
    .populate('assignee', 'name email role avatarColor jobTitle');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatStatusLabel = (status) => status.replace(/_/g, ' ');

const canChangeStatus = (user, bug, nextStatus) => {
  if (user.role === 'admin') return true;
  if (user.role === 'tester') {
    return true;
  }
  if (user.role === 'developer') {
    const isAssigned = bug.assignee && String(bug.assignee._id || bug.assignee) === String(user._id);
    const isReporter = String(bug.reporter._id || bug.reporter) === String(user._id);
    if (!isAssigned && !isReporter) {
      return false;
    }
    return ['in_progress', 'in_review', 'resolved', 'open'].includes(nextStatus);
  }
  return false;
};

// GET /api/bugs
const listBugs = asyncHandler(async (req, res) => {
  const {
    search,
    project,
    status,
    priority,
    severity,
    assignee,
    reporter,
    label,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = req.query;

  const filter = {};

  if (project) {
    filter.project = project;
  }
  if (status) {
    const statuses = String(status).split(',').filter(Boolean);
    filter.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
  }
  if (priority) {
    const priorities = String(priority).split(',').filter(Boolean);
    filter.priority = priorities.length > 1 ? { $in: priorities } : priorities[0];
  }
  if (severity) {
    const severities = String(severity).split(',').filter(Boolean);
    filter.severity = severities.length > 1 ? { $in: severities } : severities[0];
  }
  if (assignee === 'unassigned') {
    filter.assignee = null;
  } else if (assignee === 'me') {
    filter.assignee = req.user._id;
  } else if (assignee) {
    filter.assignee = assignee;
  }
  if (reporter === 'me') {
    filter.reporter = req.user._id;
  } else if (reporter) {
    filter.reporter = reporter;
  }
  if (label) {
    filter.labels = String(label).toLowerCase().trim();
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { title: regex },
      { bugKey: regex },
      { description: regex },
      { labels: regex },
      { environment: regex },
    ];
  }

  const allowedSorts = ['createdAt', 'updatedAt', 'priority', 'severity', 'status', 'dueDate', 'title', 'bugKey'];
  const sortField = allowedSorts.includes(sortBy) ? sortBy : 'createdAt';
  const dir = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [bugs, total] = await Promise.all([
    populateBug(
      Bug.find(filter)
        .sort({ [sortField]: dir })
        .skip(skip)
        .limit(limitNum)
    ).lean(),
    Bug.countDocuments(filter),
  ]);

  // Attach comment counts
  const bugIds = bugs.map((b) => b._id);
  const commentCounts = await Comment.aggregate([
    { $match: { bug: { $in: bugIds } } },
    { $group: { _id: '$bug', count: { $sum: 1 } } },
  ]);
  const commentMap = new Map(commentCounts.map((c) => [String(c._id), c.count]));

  const enriched = bugs.map((b) => ({
    ...b,
    commentCount: commentMap.get(String(b._id)) || 0,
  }));

  res.json({
    success: true,
    bugs: enriched,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

// GET /api/bugs/:id
const getBug = asyncHandler(async (req, res) => {
  const bug = await populateBug(Bug.findById(req.params.id)).lean();
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  const [comments, activities] = await Promise.all([
    Comment.find({ bug: bug._id })
      .populate('author', 'name email role avatarColor jobTitle')
      .sort({ createdAt: 1 })
      .lean(),
    Activity.find({ bug: bug._id })
      .populate('actor', 'name email role avatarColor')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({
    success: true,
    bug,
    comments,
    activities,
  });
});

// POST /api/bugs
const createBug = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    project: projectId,
    priority = 'medium',
    severity = 'major',
    status = 'open',
    assignee = null,
    stepsToReproduce = '',
    expectedBehavior = '',
    actualBehavior = '',
    environment = '',
    labels = [],
    dueDate = null,
  } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Selected project not found.');
  }
  if (project.status === 'archived') {
    throw new ApiError(400, 'Cannot report bugs in an archived project.');
  }

  let assigneeUser = null;
  if (assignee) {
    assigneeUser = await User.findById(assignee);
    if (!assigneeUser || !assigneeUser.isActive) {
      throw new ApiError(400, 'Selected assignee does not exist or is inactive.');
    }
  }

  const bugKey = await nextBugKey(project.key);
  const cleanLabels = Array.from(
    new Set(
      (Array.isArray(labels) ? labels : [])
        .map((l) => String(l).trim().toLowerCase())
        .filter(Boolean)
    )
  ).slice(0, 10);

  const bug = await Bug.create({
    bugKey,
    title: title.trim(),
    description: description.trim(),
    project: project._id,
    reporter: req.user._id,
    assignee: assigneeUser ? assigneeUser._id : null,
    priority,
    severity,
    status,
    stepsToReproduce,
    expectedBehavior,
    actualBehavior,
    environment,
    labels: cleanLabels,
    dueDate: dueDate || null,
    resolvedAt: ['resolved', 'closed'].includes(status) ? new Date() : null,
  });

  await logActivity({
    bug: bug._id,
    project: project._id,
    actor: req.user._id,
    action: 'bug_created',
    summary: `reported bug ${bug.bugKey}: ${bug.title}`,
  });

  if (assigneeUser) {
    await logActivity({
      bug: bug._id,
      project: project._id,
      actor: req.user._id,
      action: 'assigned',
      field: 'assignee',
      oldValue: 'Unassigned',
      newValue: assigneeUser.name,
      summary: `assigned ${bug.bugKey} to ${assigneeUser.name}`,
    });
  }

  const populated = await populateBug(Bug.findById(bug._id)).lean();

  res.status(201).json({
    success: true,
    message: `Bug ${bug.bugKey} created successfully.`,
    bug: { ...populated, commentCount: 0 },
  });
});

// PUT /api/bugs/:id
const updateBug = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id);
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  const isAdmin = req.user.role === 'admin';
  const isTester = req.user.role === 'tester';
  const isReporter = String(bug.reporter) === String(req.user._id);
  const isAssignee = bug.assignee && String(bug.assignee) === String(req.user._id);

  if (!isAdmin && !isTester && !isReporter && !isAssignee) {
    throw new ApiError(403, 'You do not have permission to edit this bug.');
  }

  const {
    title,
    description,
    stepsToReproduce,
    expectedBehavior,
    actualBehavior,
    environment,
    priority,
    severity,
    status,
    assignee,
    labels,
    dueDate,
  } = req.body;

  const activities = [];
  const updatedFields = [];

  if (title !== undefined && title.trim() !== bug.title) {
    bug.title = title.trim();
    updatedFields.push('title');
  }
  if (description !== undefined && description.trim() !== bug.description) {
    bug.description = description.trim();
    updatedFields.push('description');
  }
  if (stepsToReproduce !== undefined && stepsToReproduce !== bug.stepsToReproduce) {
    bug.stepsToReproduce = stepsToReproduce;
    updatedFields.push('steps to reproduce');
  }
  if (expectedBehavior !== undefined && expectedBehavior !== bug.expectedBehavior) {
    bug.expectedBehavior = expectedBehavior;
    updatedFields.push('expected behavior');
  }
  if (actualBehavior !== undefined && actualBehavior !== bug.actualBehavior) {
    bug.actualBehavior = actualBehavior;
    updatedFields.push('actual behavior');
  }
  if (environment !== undefined && environment !== bug.environment) {
    bug.environment = environment;
    updatedFields.push('environment');
  }
  if (labels !== undefined) {
    bug.labels = Array.from(
      new Set(labels.map((l) => String(l).trim().toLowerCase()).filter(Boolean))
    ).slice(0, 10);
    updatedFields.push('labels');
  }
  if (dueDate !== undefined) {
    bug.dueDate = dueDate || null;
    updatedFields.push('due date');
  }

  if (priority !== undefined && priority !== bug.priority) {
    activities.push({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'priority_changed',
      field: 'priority',
      oldValue: bug.priority,
      newValue: priority,
      summary: `changed priority from ${bug.priority} to ${priority}`,
    });
    bug.priority = priority;
  }

  if (severity !== undefined && severity !== bug.severity) {
    activities.push({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'severity_changed',
      field: 'severity',
      oldValue: bug.severity,
      newValue: severity,
      summary: `changed severity from ${bug.severity} to ${severity}`,
    });
    bug.severity = severity;
  }

  if (status !== undefined && status !== bug.status) {
    if (!canChangeStatus(req.user, bug, status)) {
      throw new ApiError(
        403,
        'Developers can only update status to open, in progress, in review, or resolved on bugs assigned to them.'
      );
    }
    const oldStatus = bug.status;
    bug.status = status;
    bug.resolvedAt = ['resolved', 'closed'].includes(status) ? bug.resolvedAt || new Date() : null;
    activities.push({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'status_changed',
      field: 'status',
      oldValue: oldStatus,
      newValue: status,
      summary: `changed status from ${formatStatusLabel(oldStatus)} to ${formatStatusLabel(status)}`,
    });
  }

  if (assignee !== undefined) {
    const newAssigneeId = assignee ? String(assignee) : null;
    const oldAssigneeId = bug.assignee ? String(bug.assignee) : null;

    if (newAssigneeId !== oldAssigneeId) {
      if (!isAdmin && !isTester && newAssigneeId !== String(req.user._id)) {
        throw new ApiError(403, 'Only Admins and Testers can assign bugs to other team members.');
      }
      const oldUser = oldAssigneeId ? await User.findById(oldAssigneeId).select('name') : null;
      if (newAssigneeId) {
        const newUser = await User.findById(newAssigneeId).select('name isActive');
        if (!newUser || !newUser.isActive) {
          throw new ApiError(400, 'Selected assignee does not exist or is inactive.');
        }
        bug.assignee = newUser._id;
        activities.push({
          bug: bug._id,
          project: bug.project,
          actor: req.user._id,
          action: 'assigned',
          field: 'assignee',
          oldValue: oldUser ? oldUser.name : 'Unassigned',
          newValue: newUser.name,
          summary: `assigned ${bug.bugKey} to ${newUser.name}`,
        });
      } else {
        bug.assignee = null;
        activities.push({
          bug: bug._id,
          project: bug.project,
          actor: req.user._id,
          action: 'unassigned',
          field: 'assignee',
          oldValue: oldUser ? oldUser.name : 'Unassigned',
          newValue: 'Unassigned',
          summary: `unassigned ${bug.bugKey}`,
        });
      }
    }
  }

  if (updatedFields.length > 0) {
    activities.push({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'bug_updated',
      summary: `updated ${updatedFields.join(', ')}`,
    });
  }

  await bug.save();
  await Promise.all(activities.map((a) => logActivity(a)));

  const populated = await populateBug(Bug.findById(bug._id)).lean();

  res.json({
    success: true,
    message: `Bug ${bug.bugKey} updated successfully.`,
    bug: populated,
  });
});

// PATCH /api/bugs/:id/status
const updateBugStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const bug = await Bug.findById(req.params.id);
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  if (!canChangeStatus(req.user, bug, status)) {
    throw new ApiError(
      403,
      'Developers can only update status to open, in progress, in review, or resolved on bugs assigned to them.'
    );
  }

  if (bug.status !== status) {
    const oldStatus = bug.status;
    bug.status = status;
    bug.resolvedAt = ['resolved', 'closed'].includes(status) ? bug.resolvedAt || new Date() : null;
    await bug.save();

    await logActivity({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'status_changed',
      field: 'status',
      oldValue: oldStatus,
      newValue: status,
      summary: `changed status from ${formatStatusLabel(oldStatus)} to ${formatStatusLabel(status)}`,
    });
  }

  const populated = await populateBug(Bug.findById(bug._id)).lean();

  res.json({
    success: true,
    message: `Status updated to ${formatStatusLabel(status)}.`,
    bug: populated,
  });
});

// PATCH /api/bugs/:id/assign
const assignBug = asyncHandler(async (req, res) => {
  const { assignee = null } = req.body;
  const bug = await Bug.findById(req.params.id);
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  const isAdminOrTester = req.user.role === 'admin' || req.user.role === 'tester';
  const isSelfAssign = assignee && String(assignee) === String(req.user._id) && !bug.assignee;

  if (!isAdminOrTester && !isSelfAssign) {
    throw new ApiError(403, 'Only Admins and Testers can reassign bugs. Developers can pick up unassigned bugs.');
  }

  const oldUser = bug.assignee ? await User.findById(bug.assignee).select('name') : null;

  if (assignee) {
    const newUser = await User.findById(assignee).select('name isActive role');
    if (!newUser || !newUser.isActive) {
      throw new ApiError(400, 'Assignee not found or inactive.');
    }
    bug.assignee = newUser._id;
    await bug.save();

    await logActivity({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'assigned',
      field: 'assignee',
      oldValue: oldUser ? oldUser.name : 'Unassigned',
      newValue: newUser.name,
      summary: `assigned ${bug.bugKey} to ${newUser.name}`,
    });
  } else {
    bug.assignee = null;
    await bug.save();

    await logActivity({
      bug: bug._id,
      project: bug.project,
      actor: req.user._id,
      action: 'unassigned',
      field: 'assignee',
      oldValue: oldUser ? oldUser.name : 'Unassigned',
      newValue: 'Unassigned',
      summary: `unassigned ${bug.bugKey}`,
    });
  }

  const populated = await populateBug(Bug.findById(bug._id)).lean();

  res.json({
    success: true,
    message: assignee ? 'Bug assigned successfully.' : 'Bug unassigned.',
    bug: populated,
  });
});

// DELETE /api/bugs/:id
const deleteBug = asyncHandler(async (req, res) => {
  const bug = await Bug.findById(req.params.id);
  if (!bug) {
    throw new ApiError(404, 'Bug not found.');
  }

  const isAdmin = req.user.role === 'admin';
  const isReporter = String(bug.reporter) === String(req.user._id);

  if (!isAdmin && !isReporter) {
    throw new ApiError(403, 'Only an Admin or the bug reporter can delete this bug.');
  }

  await Promise.all([
    Comment.deleteMany({ bug: bug._id }),
    Activity.deleteMany({ bug: bug._id }),
    bug.deleteOne(),
  ]);

  res.json({
    success: true,
    message: `Bug ${bug.bugKey} deleted successfully.`,
  });
});

module.exports = {
  listBugs,
  getBug,
  createBug,
  updateBug,
  updateBugStatus,
  assignBug,
  deleteBug,
};
