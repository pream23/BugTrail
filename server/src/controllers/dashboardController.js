const Bug = require('../models/Bug');
const Project = require('../models/Project');
const User = require('../models/User');
const Activity = require('../models/Activity');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/dashboard/stats
const getDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();
  const fourteenDaysAgo = new Date(now);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalBugs,
    openBugs,
    inProgressBugs,
    resolvedBugs,
    criticalOpenBugs,
    overdueBugs,
    myAssignedBugs,
    totalProjects,
    activeProjects,
    totalUsers,
    byStatusRaw,
    byPriorityRaw,
    bySeverityRaw,
    byProjectRaw,
    devWorkloadRaw,
    createdTrendRaw,
    resolvedTrendRaw,
    recentActivity,
    urgentBugs,
  ] = await Promise.all([
    Bug.countDocuments(),
    Bug.countDocuments({ status: { $in: ['open', 'reopened'] } }),
    Bug.countDocuments({ status: { $in: ['in_progress', 'in_review'] } }),
    Bug.countDocuments({ status: { $in: ['resolved', 'closed'] } }),
    Bug.countDocuments({
      priority: 'critical',
      status: { $in: ['open', 'in_progress', 'in_review', 'reopened'] },
    }),
    Bug.countDocuments({
      dueDate: { $lt: now, $ne: null },
      status: { $in: ['open', 'in_progress', 'in_review', 'reopened'] },
    }),
    Bug.countDocuments({
      assignee: req.user._id,
      status: { $in: ['open', 'in_progress', 'in_review', 'reopened'] },
    }),
    Project.countDocuments(),
    Project.countDocuments({ status: 'active' }),
    User.countDocuments({ isActive: true }),
    Bug.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Bug.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Bug.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
    Bug.aggregate([
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          open: {
            $sum: {
              $cond: [{ $in: ['$status', ['open', 'in_progress', 'in_review', 'reopened']] }, 1, 0],
            },
          },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'projects',
          localField: '_id',
          foreignField: '_id',
          as: 'project',
        },
      },
      { $unwind: '$project' },
      {
        $project: {
          _id: 0,
          projectId: '$_id',
          name: '$project.name',
          key: '$project.key',
          color: '$project.color',
          total: 1,
          open: 1,
          resolved: 1,
        },
      },
      { $sort: { total: -1 } },
      { $limit: 8 },
    ]),
    Bug.aggregate([
      { $match: { assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $in: ['$status', ['open', 'in_progress', 'in_review', 'reopened']] }, 1, 0],
            },
          },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          name: '$user.name',
          role: '$user.role',
          avatarColor: '$user.avatarColor',
          total: 1,
          active: 1,
          resolved: 1,
        },
      },
      { $sort: { active: -1, total: -1 } },
      { $limit: 6 },
    ]),
    Bug.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Bug.aggregate([
      { $match: { resolvedAt: { $gte: fourteenDaysAgo, $ne: null } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Activity.find()
      .populate('actor', 'name role avatarColor')
      .populate('bug', 'bugKey title')
      .populate('project', 'name key color')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
    Bug.find({
      status: { $in: ['open', 'in_progress', 'in_review', 'reopened'] },
      priority: { $in: ['critical', 'high'] },
    })
      .populate('project', 'name key color')
      .populate('assignee', 'name avatarColor')
      .sort({ priority: 1, createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const toCountMap = (arr) => arr.reduce((acc, item) => ({ ...acc, [item._id]: item.count }), {});

  const statusMap = toCountMap(byStatusRaw);
  const priorityMap = toCountMap(byPriorityRaw);
  const severityMap = toCountMap(bySeverityRaw);

  const byStatus = ['open', 'in_progress', 'in_review', 'resolved', 'closed', 'reopened'].map((s) => ({
    status: s,
    count: statusMap[s] || 0,
  }));
  const byPriority = ['critical', 'high', 'medium', 'low'].map((p) => ({
    priority: p,
    count: priorityMap[p] || 0,
  }));
  const bySeverity = ['blocker', 'critical', 'major', 'minor'].map((s) => ({
    severity: s,
    count: severityMap[s] || 0,
  }));

  // Build 14-day continuous trend
  const createdMap = toCountMap(createdTrendRaw);
  const resolvedMap = toCountMap(resolvedTrendRaw);
  const trend = [];
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(fourteenDaysAgo);
    d.setDate(fourteenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    trend.push({
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      reported: createdMap[key] || 0,
      resolved: resolvedMap[key] || 0,
    });
  }

  const resolutionRate = totalBugs > 0 ? Math.round((resolvedBugs / totalBugs) * 100) : 0;

  res.json({
    success: true,
    stats: {
      summary: {
        totalBugs,
        openBugs,
        inProgressBugs,
        resolvedBugs,
        criticalOpenBugs,
        overdueBugs,
        myAssignedBugs,
        totalProjects,
        activeProjects,
        totalUsers,
        resolutionRate,
      },
      byStatus,
      byPriority,
      bySeverity,
      byProject: byProjectRaw,
      developerWorkload: devWorkloadRaw,
      trend,
      recentActivity,
      urgentBugs,
    },
  });
});

module.exports = { getDashboardStats };
