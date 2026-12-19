const User = require('../models/User');
const Bug = require('../models/Bug');
const { signToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, jobTitle } = req.body;

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // First user registered in an empty DB automatically becomes Admin.
  const userCount = await User.countDocuments();
  let assignedRole = 'tester';

  if (userCount === 0) {
    assignedRole = 'admin';
  } else if (role === 'admin') {
    if (process.env.ALLOW_ADMIN_REGISTRATION === 'true') {
      assignedRole = 'admin';
    } else {
      throw new ApiError(
        403,
        'Admin accounts cannot be self-assigned. Register as Tester or Developer, or ask an Admin to promote your account.'
      );
    }
  } else if (role === 'developer' || role === 'tester') {
    assignedRole = role;
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: assignedRole,
    jobTitle: jobTitle ? jobTitle.trim() : '',
    lastLoginAt: new Date(),
  });

  const token = signToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message:
      userCount === 0
        ? 'Account created. As the first user, you have been assigned the Admin role.'
        : 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user._id, user.role);

  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user: user.toJSON(),
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// GET /api/auth/config (public non-sensitive registration config)
const getAuthConfig = (_req, res) => {
  User.countDocuments()
    .then((count) => {
      res.json({
        success: true,
        isFirstUser: count === 0,
        allowAdminRegistration: process.env.ALLOW_ADMIN_REGISTRATION === 'true',
      });
    })
    .catch(() => {
      res.json({
        success: true,
        isFirstUser: false,
        allowAdminRegistration: process.env.ALLOW_ADMIN_REGISTRATION === 'true',
      });
    });
};

// GET /api/auth/users (authenticated directory with bug counts)
const listUsers = asyncHandler(async (req, res) => {
  const { role, search, active } = req.query;
  const filter = {};

  if (role && ['admin', 'tester', 'developer'].includes(role)) {
    filter.role = role;
  }
  if (active === 'true') filter.isActive = true;
  if (active === 'false') filter.isActive = false;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
  }

  const users = await User.find(filter).sort({ role: 1, name: 1 }).lean();

  const [assignedAgg, reportedAgg] = await Promise.all([
    Bug.aggregate([
      { $match: { assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          totalAssigned: { $sum: 1 },
          openAssigned: {
            $sum: {
              $cond: [{ $in: ['$status', ['open', 'in_progress', 'in_review', 'reopened']] }, 1, 0],
            },
          },
          resolvedAssigned: {
            $sum: {
              $cond: [{ $in: ['$status', ['resolved', 'closed']] }, 1, 0],
            },
          },
        },
      },
    ]),
    Bug.aggregate([
      {
        $group: {
          _id: '$reporter',
          totalReported: { $sum: 1 },
        },
      },
    ]),
  ]);

  const assignedMap = new Map(assignedAgg.map((a) => [String(a._id), a]));
  const reportedMap = new Map(reportedAgg.map((r) => [String(r._id), r.totalReported]));

  const enriched = users.map((u) => {
    const stats = assignedMap.get(String(u._id)) || {
      totalAssigned: 0,
      openAssigned: 0,
      resolvedAssigned: 0,
    };
    return {
      ...u,
      stats: {
        totalAssigned: stats.totalAssigned,
        openAssigned: stats.openAssigned,
        resolvedAssigned: stats.resolvedAssigned,
        totalReported: reportedMap.get(String(u._id)) || 0,
      },
    };
  });

  res.json({
    success: true,
    count: enriched.length,
    users: enriched,
  });
});

// PATCH /api/auth/users/:id (admin only)
const updateUser = asyncHandler(async (req, res) => {
  const { role, isActive, jobTitle } = req.body;
  const target = await User.findById(req.params.id);

  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  // Prevent removing or deactivating the last active admin
  if (target.role === 'admin' && (role && role !== 'admin' || isActive === false)) {
    const activeAdmins = await User.countDocuments({ role: 'admin', isActive: true });
    if (activeAdmins <= 1) {
      throw new ApiError(400, 'Cannot demote or deactivate the last active Administrator.');
    }
  }

  if (role !== undefined) target.role = role;
  if (isActive !== undefined) target.isActive = isActive;
  if (jobTitle !== undefined) target.jobTitle = jobTitle;

  await target.save();

  res.json({
    success: true,
    message: 'User updated successfully.',
    user: target.toJSON(),
  });
});

module.exports = { register, login, getMe, getAuthConfig, listUsers, updateUser };
