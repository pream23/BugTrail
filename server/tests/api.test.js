const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_automated_bugtrail_verification_only_123456';
process.env.ALLOW_ADMIN_REGISTRATION = 'false';

const createApp = require('../src/app');

let mongod;
let app;
let adminToken;
let testerToken;
let devToken;
let devUserId;
let projectId;
let bugId;
let commentId;

describe('BugTrail API Integration Tests (Real MongoDB via Memory Server)', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await mongoose.connect(uri);
    app = createApp();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns healthy status and connected DB', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('Rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/bugs');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('Registers first user as Admin automatically', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@test.dev',
      password: 'Password123!',
      jobTitle: 'QA Manager',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'admin');
    assert.equal(res.body.user.password, undefined);
    assert.ok(res.body.token);
    adminToken = res.body.token;
  });

  it('Blocks self-assigned Admin role after first user exists', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'fakeadmin@test.dev',
      password: 'Password123!',
      role: 'admin',
    });
    assert.equal(res.status, 403);
    assert.equal(res.body.success, false);
  });

  it('Registers Tester and Developer accounts and rejects duplicate email', async () => {
    const tRes = await request(app).post('/api/auth/register').send({
      name: 'Tester QA',
      email: 'tester@test.dev',
      password: 'Password123!',
      role: 'tester',
    });
    assert.equal(tRes.status, 201);
    assert.equal(tRes.body.user.role, 'tester');
    testerToken = tRes.body.token;

    const dRes = await request(app).post('/api/auth/register').send({
      name: 'Dev One',
      email: 'dev@test.dev',
      password: 'Password123!',
      role: 'developer',
    });
    assert.equal(dRes.status, 201);
    assert.equal(dRes.body.user.role, 'developer');
    devToken = dRes.body.token;
    devUserId = dRes.body.user._id;

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Dup',
      email: 'tester@test.dev',
      password: 'Password123!',
    });
    assert.equal(dupRes.status, 409);
  });

  it('Authenticates via login and returns profile on /api/auth/me', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: 'admin@test.dev',
      password: 'wrongpassword',
    });
    assert.equal(bad.status, 401);

    const good = await request(app).post('/api/auth/login').send({
      email: 'admin@test.dev',
      password: 'Password123!',
    });
    assert.equal(good.status, 200);
    assert.ok(good.body.token);

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${good.body.token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'admin@test.dev');
  });

  it('Enforces Admin-only project creation and allows listing for all roles', async () => {
    const denied = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${testerToken}`)
      .send({ name: 'Nope', key: 'NOPE' });
    assert.equal(denied.status, 403);

    const badKey = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad', key: '1bad' });
    assert.equal(badKey.status, 400);

    const created = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Cloud Console',
        key: 'CLD',
        description: 'Main portal',
        color: '#4f46e5',
        members: [devUserId],
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.project.key, 'CLD');
    projectId = created.body.project._id;

    const list = await request(app)
      .get('/api/projects')
      .set('Authorization', `Bearer ${devToken}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.count, 1);
  });

  it('Handles complete Bug CRUD, validation, sequential keys, and RBAC', async () => {
    const invalid = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${testerToken}`)
      .send({ title: 'x', description: '', project: 'not-an-id' });
    assert.equal(invalid.status, 400);

    const create = await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${testerToken}`)
      .send({
        title: 'Login button unresponsive on Safari',
        description: 'Clicking sign in does not trigger network request on Safari 18.',
        stepsToReproduce: '1. Open login\n2. Click Sign In',
        expectedBehavior: 'API login request sent',
        actualBehavior: 'Nothing happens',
        environment: 'Safari 18 / macOS',
        project: projectId,
        priority: 'critical',
        severity: 'blocker',
        labels: ['auth', 'safari'],
      });
    assert.equal(create.status, 201);
    assert.equal(create.body.bug.bugKey, 'CLD-1');
    bugId = create.body.bug._id;

    // Developer cannot change status of unassigned bug
    const devBlocked = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ status: 'in_progress' });
    assert.equal(devBlocked.status, 403);

    // Tester assigns bug to developer
    const assign = await request(app)
      .patch(`/api/bugs/${bugId}/assign`)
      .set('Authorization', `Bearer ${testerToken}`)
      .send({ assignee: devUserId });
    assert.equal(assign.status, 200);
    assert.equal(assign.body.bug.assignee._id, devUserId);

    // Assigned developer updates status to in_progress and resolved
    const statusRes = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ status: 'in_progress' });
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.bug.status, 'in_progress');

    // Assigned developer cannot close directly (reserved for QA/Admin)
    const devCloseDenied = await request(app)
      .patch(`/api/bugs/${bugId}/status`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ status: 'closed' });
    assert.equal(devCloseDenied.status, 403);

    // Full update
    const updated = await request(app)
      .put(`/api/bugs/${bugId}`)
      .set('Authorization', `Bearer ${testerToken}`)
      .send({ priority: 'high', environment: 'Safari 18.2 / macOS' });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.bug.priority, 'high');
  });

  it('Supports search, multi-filtering, and pagination', async () => {
    await request(app)
      .post('/api/bugs')
      .set('Authorization', `Bearer ${testerToken}`)
      .send({
        title: 'Footer alignment off on mobile',
        description: 'Links wrap unevenly at 375px.',
        project: projectId,
        priority: 'low',
        severity: 'minor',
        labels: ['css'],
      });

    const bySearch = await request(app)
      .get('/api/bugs?search=Safari')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(bySearch.status, 200);
    assert.equal(bySearch.body.bugs.length, 1);
    assert.equal(bySearch.body.bugs[0].bugKey, 'CLD-1');

    const byFilter = await request(app)
      .get('/api/bugs?priority=low&severity=minor')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(byFilter.status, 200);
    assert.equal(byFilter.body.bugs.length, 1);
    assert.equal(byFilter.body.bugs[0].bugKey, 'CLD-2');
  });

  it('Supports comments and records complete activity history', async () => {
    const addComment = await request(app)
      .post(`/api/bugs/${bugId}/comments`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ body: 'Investigating Safari event listener binding.' });
    assert.equal(addComment.status, 201);
    commentId = addComment.body.comment._id;

    const detail = await request(app)
      .get(`/api/bugs/${bugId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.comments.length, 1);
    assert.ok(detail.body.activities.length >= 4); // created, assigned, status, priority/updated, comment

    const delDenied = await request(app)
      .delete(`/api/bugs/${bugId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${testerToken}`);
    assert.equal(delDenied.status, 403);

    const delOk = await request(app)
      .delete(`/api/bugs/${bugId}/comments/${commentId}`)
      .set('Authorization', `Bearer ${devToken}`);
    assert.equal(delOk.status, 200);
  });

  it('Computes real MongoDB dashboard aggregation stats', async () => {
    const res = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    const { summary, byStatus, byPriority, trend, byProject, recentActivity } = res.body.stats;
    assert.equal(summary.totalBugs, 2);
    assert.equal(summary.totalProjects, 1);
    assert.equal(summary.totalUsers, 3);
    assert.equal(trend.length, 14);
    assert.equal(byProject.length, 1);
    assert.ok(Array.isArray(byStatus));
    assert.ok(Array.isArray(byPriority));
    assert.ok(recentActivity.length > 0);
  });

  it('Handles invalid ObjectId and 404 routes cleanly', async () => {
    const badId = await request(app)
      .get('/api/bugs/invalid-object-id')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(badId.status, 400);

    const notFound = await request(app).get('/api/does-not-exist');
    assert.equal(notFound.status, 404);
  });

  it('Enforces delete RBAC and cascades bug deletion', async () => {
    const devDeleteDenied = await request(app)
      .delete(`/api/bugs/${bugId}`)
      .set('Authorization', `Bearer ${devToken}`);
    assert.equal(devDeleteDenied.status, 403);

    const testerDelete = await request(app)
      .delete(`/api/bugs/${bugId}`)
      .set('Authorization', `Bearer ${testerToken}`);
    assert.equal(testerDelete.status, 200);

    const gone = await request(app)
      .get(`/api/bugs/${bugId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(gone.status, 404);
  });

  it('Prevents demoting the last active Admin', async () => {
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    const adminId = me.body.user._id;

    const res = await request(app)
      .patch(`/api/auth/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'tester' });
    assert.equal(res.status, 400);
  });
});
