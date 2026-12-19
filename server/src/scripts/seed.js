/**
 * Optional CLI seed script to populate a real MongoDB database with sample QA data
 * for evaluation or demonstration. The application runtime never uses fake data.
 *
 * Usage: npm --prefix server run seed
 */
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Project = require('../models/Project');
const Bug = require('../models/Bug');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Counter = require('../models/Counter');

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

const run = async () => {
  await connectDB();
  console.log('Connected. Seeding BugTrail database...');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    Bug.deleteMany({}),
    Comment.deleteMany({}),
    Activity.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@bugtrail.dev',
    password: 'Password123!',
    role: 'admin',
    jobTitle: 'Engineering Manager',
    avatarColor: '#4f46e5',
  });

  const tester = await User.create({
    name: 'Priya Sharma',
    email: 'tester@bugtrail.dev',
    password: 'Password123!',
    role: 'tester',
    jobTitle: 'Senior QA Engineer',
    avatarColor: '#0891b2',
  });

  const dev1 = await User.create({
    name: 'Rohan Nair',
    email: 'rohan@bugtrail.dev',
    password: 'Password123!',
    role: 'developer',
    jobTitle: 'Full-Stack Developer',
    avatarColor: '#059669',
  });

  const dev2 = await User.create({
    name: 'Sneha Patel',
    email: 'sneha@bugtrail.dev',
    password: 'Password123!',
    role: 'developer',
    jobTitle: 'Backend Engineer',
    avatarColor: '#7c3aed',
  });

  const projects = await Project.create([
    {
      name: 'Cloud Console',
      key: 'CLD',
      description: 'Customer-facing cloud infrastructure dashboard, billing, and VM management portal.',
      color: '#4f46e5',
      owner: admin._id,
      members: [admin._id, tester._id, dev1._id, dev2._id],
    },
    {
      name: 'Auth & Identity API',
      key: 'AUTH',
      description: 'Centralized OAuth2, JWT issuance, SSO, and RBAC permission gateway.',
      color: '#0891b2',
      owner: admin._id,
      members: [admin._id, tester._id, dev2._id],
    },
    {
      name: 'Mobile QA Portal',
      key: 'MOB',
      description: 'Responsive mobile test runner and push-notification bug capture client.',
      color: '#059669',
      owner: admin._id,
      members: [admin._id, tester._id, dev1._id],
    },
  ]);

  const [cld, auth, mob] = projects;

  const bugDefs = [
    {
      project: cld,
      title: 'Billing summary chart shows NaN when workspace has zero invoices',
      description: 'Newly created workspaces without invoices display NaN% on the monthly spend widget.',
      stepsToReproduce: '1. Create a fresh workspace\n2. Open Billing -> Overview\n3. Observe spend delta card',
      expectedBehavior: 'Display 0% or "No invoices yet".',
      actualBehavior: 'Displays "NaN% vs last month".',
      environment: 'Chrome 131 / Production',
      status: 'open',
      priority: 'high',
      severity: 'major',
      reporter: tester._id,
      assignee: dev1._id,
      labels: ['ui', 'billing'],
      createdAt: daysAgo(1),
    },
    {
      project: cld,
      title: 'Cluster auto-scaler fails to respect maximum node cap',
      description: 'Under sudden traffic spike, autoscaler provisioned 14 nodes despite cap set to 10.',
      stepsToReproduce: '1. Set maxNodes=10\n2. Run load test at 5k RPS\n3. Monitor active nodes',
      expectedBehavior: 'Hard cap at 10 nodes.',
      actualBehavior: 'Scaled to 14 nodes before throttling.',
      environment: 'Staging / eu-central-1',
      status: 'in_progress',
      priority: 'critical',
      severity: 'blocker',
      reporter: admin._id,
      assignee: dev2._id,
      labels: ['scaling', 'backend'],
      dueDate: daysAgo(-2),
      createdAt: daysAgo(2),
    },
    {
      project: cld,
      title: 'CSV export omits timezone offset in timestamp column',
      description: 'Exported audit logs show UTC time without Z suffix, causing confusion for IST users.',
      environment: 'Firefox 132 / Windows 11',
      status: 'resolved',
      priority: 'low',
      severity: 'minor',
      reporter: tester._id,
      assignee: dev1._id,
      labels: ['export', 'i18n'],
      createdAt: daysAgo(11),
      resolvedAt: daysAgo(4),
    },
    {
      project: cld,
      title: 'Sidebar collapses unexpectedly on tablet landscape resize',
      description: 'Resizing viewport between 1024px and 1040px flickers the left navigation rail.',
      environment: 'iPad Safari 18',
      status: 'closed',
      priority: 'medium',
      severity: 'minor',
      reporter: tester._id,
      assignee: dev1._id,
      labels: ['responsive', 'css'],
      createdAt: daysAgo(12),
      resolvedAt: daysAgo(8),
    },
    {
      project: auth,
      title: 'Refresh token rotation returns 500 on concurrent tab requests',
      description: 'When two browser tabs refresh an expired JWT simultaneously, the second throws a duplicate key error.',
      stepsToReproduce: '1. Open two tabs signed in\n2. Expire access token\n3. Trigger API call in both tabs',
      expectedBehavior: 'Graceful lock or idempotent 401 retry.',
      actualBehavior: 'HTTP 500 Internal Server Error logged.',
      environment: 'Node 22 / Staging',
      status: 'in_review',
      priority: 'critical',
      severity: 'critical',
      reporter: dev2._id,
      assignee: dev2._id,
      labels: ['jwt', 'security'],
      createdAt: daysAgo(3),
    },
    {
      project: auth,
      title: 'Password reset link expires after 5 minutes instead of 30 minutes',
      description: 'Users clicking reset emails received during peak SMTP delay see token expired.',
      environment: 'Staging API',
      status: 'open',
      priority: 'high',
      severity: 'major',
      reporter: tester._id,
      assignee: null,
      labels: ['auth', 'email'],
      createdAt: daysAgo(0),
    },
    {
      project: auth,
      title: 'Audit log missing IP address behind reverse proxy',
      description: 'trust proxy setting was disabled on Express app, recording 127.0.0.1 for all logins.',
      environment: 'Production / Nginx',
      status: 'resolved',
      priority: 'medium',
      severity: 'major',
      reporter: admin._id,
      assignee: dev2._id,
      labels: ['security', 'infra'],
      createdAt: daysAgo(9),
      resolvedAt: daysAgo(3),
    },
    {
      project: auth,
      title: 'Role filter dropdown resets after editing a user record',
      description: 'Team admin page loses active role filter after updating a member.',
      environment: 'Chrome 131 / macOS',
      status: 'reopened',
      priority: 'medium',
      severity: 'minor',
      reporter: tester._id,
      assignee: dev1._id,
      labels: ['ui', 'regression'],
      createdAt: daysAgo(6),
    },
    {
      project: mob,
      title: 'Dark screenshot attachment rotates 90 degrees on iOS upload',
      description: 'EXIF orientation metadata is not preserved when previewing uploaded evidence.',
      environment: 'iOS 18.2 / Mobile Safari',
      status: 'in_progress',
      priority: 'medium',
      severity: 'major',
      reporter: tester._id,
      assignee: dev1._id,
      labels: ['ios', 'media'],
      createdAt: daysAgo(5),
    },
    {
      project: mob,
      title: 'Push notification deep link opens home instead of bug detail',
      description: 'Tapping an assignment notification ignores the bugId query parameter.',
      environment: 'Android 15 / Pixel 8',
      status: 'open',
      priority: 'high',
      severity: 'major',
      reporter: tester._id,
      assignee: dev1._id,
      labels: ['android', 'notifications'],
      createdAt: daysAgo(4),
    },
    {
      project: mob,
      title: 'Offline draft comment lost after app force-close',
      description: 'Local draft storage only commits on blur instead of debounced change.',
      environment: 'Android 15',
      status: 'closed',
      priority: 'low',
      severity: 'minor',
      reporter: tester._id,
      assignee: dev2._id,
      labels: ['offline', 'ux'],
      createdAt: daysAgo(13),
      resolvedAt: daysAgo(7),
    },
  ];

  const counters = {};
  const createdBugs = [];

  for (const def of bugDefs) {
    const k = def.project.key;
    counters[k] = (counters[k] || 0) + 1;
    const bugKey = `${k}-${counters[k]}`;
    const doc = new Bug({
      bugKey,
      title: def.title,
      description: def.description,
      stepsToReproduce: def.stepsToReproduce || '',
      expectedBehavior: def.expectedBehavior || '',
      actualBehavior: def.actualBehavior || '',
      environment: def.environment || '',
      status: def.status,
      priority: def.priority,
      severity: def.severity,
      project: def.project._id,
      reporter: def.reporter,
      assignee: def.assignee,
      labels: def.labels || [],
      dueDate: def.dueDate || null,
      resolvedAt: def.resolvedAt || null,
      createdAt: def.createdAt,
      updatedAt: def.resolvedAt || def.createdAt,
    });
    await doc.save();
    createdBugs.push(doc);

    await Activity.create({
      bug: doc._id,
      project: doc.project,
      actor: doc.reporter,
      action: 'bug_created',
      summary: `reported bug ${doc.bugKey}: ${doc.title}`,
      createdAt: def.createdAt,
      updatedAt: def.createdAt,
    });
  }

  await Promise.all(
    Object.entries(counters).map(([k, seq]) =>
      Counter.create({ _id: `bug_${k}`, seq })
    )
  );

  // Add sample comments
  await Comment.create([
    {
      bug: createdBugs[1]._id,
      author: dev2._id,
      body: 'Reproduced on staging. Race condition occurs when two scale-up events fire inside the 10-second cooldown window.',
      createdAt: daysAgo(1),
    },
    {
      bug: createdBugs[1]._id,
      author: admin._id,
      body: 'Thanks Sneha—please add a distributed mutex around node pool increments and prioritize for tonight’s patch.',
      createdAt: daysAgo(1),
    },
    {
      bug: createdBugs[4]._id,
      author: dev2._id,
      body: 'PR opened with token rotation grace period of 15s for parallel tab requests.',
      createdAt: daysAgo(2),
    },
  ]);

  console.log('\nSeed complete!');
  console.log('Sample accounts (password for all: Password123!):');
  console.log('  Admin:     admin@bugtrail.dev');
  console.log('  Tester:    tester@bugtrail.dev');
  console.log('  Developer: rohan@bugtrail.dev');
  console.log('  Developer: sneha@bugtrail.dev');
  console.log(`Projects: ${projects.length}, Bugs: ${createdBugs.length}`);

  await disconnectDB();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
