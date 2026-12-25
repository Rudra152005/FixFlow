import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';
import Issue from '../src/models/Issue.js';
import Notification from '../src/models/Notification.js';
import Feedback from '../src/models/Feedback.js';

const runId = Date.now();
const studentEmail = `student.${runId}@fixflow-test.local`;
const student2Email = `student2.${runId}@fixflow-test.local`;
const techEmail = `tech.${runId}@fixflow-test.local`;
const adminEmail = `admin.${runId}@fixflow-test.local`;

let server;
let baseUrl;
let studentToken;
let student2Token;
let techToken;
let adminToken;
let techUserId;
let createdIssueId;

const apiRequest = async (path, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

before(async () => {
  await connectDB();

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });

  // Create dedicated test technician & admin accounts directly in DB.
  const [techUser, adminUser] = await Promise.all([
    User.create({
      name: 'Test Technician',
      email: techEmail,
      password: 'Password@123',
      role: 'technician',
      department: 'IT Support',
    }),
    User.create({
      name: 'Test Admin',
      email: adminEmail,
      password: 'Password@123',
      role: 'admin',
      department: 'Campus Ops',
    }),
  ]);
  techUserId = techUser._id.toString();

  const [techLogin, adminLogin] = await Promise.all([
    apiRequest('/auth/login', {
      method: 'POST',
      body: { email: techEmail, password: 'Password@123' },
    }),
    apiRequest('/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: 'Password@123' },
    }),
  ]);

  assert.equal(techLogin.status, 200);
  assert.equal(adminLogin.status, 200);
  techToken = techLogin.data.data.token;
  adminToken = adminLogin.data.data.token;
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    const testUsers = await User.find({
      email: { $in: [studentEmail, student2Email, techEmail, adminEmail] },
    }).select('_id');
    const testUserIds = testUsers.map((u) => u._id);

    if (createdIssueId) {
      await Feedback.deleteMany({ issue: createdIssueId });
      await Notification.deleteMany({ issue: createdIssueId });
      await Issue.deleteMany({ _id: createdIssueId });
    }

    if (testUserIds.length > 0) {
      await Notification.deleteMany({ recipient: { $in: testUserIds } });
      await User.deleteMany({ _id: { $in: testUserIds } });
    }
  }

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
});

test('Health endpoint returns 200', async () => {
  const res = await apiRequest('/health');
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
});

test('Auth registration enforces student role, rejects duplicates, and validates login', async () => {
  // Attempt privilege escalation by sending role: "admin"
  const reg = await apiRequest('/auth/register', {
    method: 'POST',
    body: {
      name: 'Test Student',
      email: studentEmail,
      password: 'Password@123',
      role: 'admin',
      department: 'CSE',
    },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.data.user.role, 'student');
  studentToken = reg.data.data.token;

  // Register second student for upvote testing
  const reg2 = await apiRequest('/auth/register', {
    method: 'POST',
    body: {
      name: 'Second Student',
      email: student2Email,
      password: 'Password@123',
    },
  });
  assert.equal(reg2.status, 201);
  student2Token = reg2.data.data.token;

  // Duplicate email rejected
  const dup = await apiRequest('/auth/register', {
    method: 'POST',
    body: {
      name: 'Duplicate',
      email: studentEmail,
      password: 'Password@123',
    },
  });
  assert.equal(dup.status, 409);

  // Wrong password rejected
  const badLogin = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email: studentEmail, password: 'WrongPassword!' },
  });
  assert.equal(badLogin.status, 401);

  // Unauthenticated access rejected
  const unauth = await apiRequest('/auth/me');
  assert.equal(unauth.status, 401);
});

test('RBAC blocks student from admin and technician routes', async () => {
  const adminDash = await apiRequest('/admin/dashboard', { token: studentToken });
  assert.equal(adminDash.status, 403);

  const techIssues = await apiRequest('/technician/issues', { token: studentToken });
  assert.equal(techIssues.status, 403);
});

test('Issue validation, creation, duplicate detection, and atomic upvoting work end-to-end', async () => {
  // Missing/short fields fail validation
  const invalid = await apiRequest('/issues', {
    method: 'POST',
    token: studentToken,
    body: { title: 'Hi', description: 'short', category: 'InvalidCat' },
  });
  assert.equal(invalid.status, 400);

  // Valid creation
  const created = await apiRequest('/issues', {
    method: 'POST',
    token: studentToken,
    body: {
      title: `Projector HDMI port damaged ${runId}`,
      description: 'The projector in Lecture Hall 204 fails to detect laptop HDMI signal.',
      category: 'Classroom Equipment',
      building: 'Academic Block B',
      location: 'Room 204',
      severity: 'High',
    },
  });
  assert.equal(created.status, 201);
  createdIssueId = created.data.data.issue._id;
  assert.equal(created.data.data.issue.status, 'Reported');
  assert.equal(created.data.data.issue.priority, 'High');

  // Duplicate check finds the active issue
  const dupCheck = await apiRequest('/issues/check-duplicates', {
    method: 'POST',
    token: student2Token,
    body: {
      title: `Projector HDMI port broken ${runId}`,
      category: 'Classroom Equipment',
      building: 'Academic Block B',
    },
  });
  assert.equal(dupCheck.status, 200);
  assert.ok(
    dupCheck.data.data.matches.some((m) => m._id === createdIssueId),
    'Expected duplicate detector to return the newly created issue'
  );

  // Upvote toggle (add then remove)
  const voteOn = await apiRequest(`/issues/${createdIssueId}/upvote`, {
    method: 'POST',
    token: student2Token,
  });
  assert.equal(voteOn.status, 200);
  assert.equal(voteOn.data.data.upvoted, true);
  assert.equal(voteOn.data.data.upvoteCount, 1);

  const voteOff = await apiRequest(`/issues/${createdIssueId}/upvote`, {
    method: 'POST',
    token: student2Token,
  });
  assert.equal(voteOff.status, 200);
  assert.equal(voteOff.data.data.upvoted, false);
  assert.equal(voteOff.data.data.upvoteCount, 0);
});

test('Lifecycle transitions, assignment, notes, feedback uniqueness, reopen, and notifications work', async () => {
  // Student cannot assign technician
  const forbiddenAssign = await apiRequest(`/issues/${createdIssueId}/assign`, {
    method: 'POST',
    token: studentToken,
    body: { technicianId: techUserId },
  });
  assert.equal(forbiddenAssign.status, 403);

  // Invalid transition before assignment
  const invalidTransition = await apiRequest(`/issues/${createdIssueId}/status`, {
    method: 'PATCH',
    token: adminToken,
    body: { status: 'Resolved' },
  });
  assert.equal(invalidTransition.status, 400);

  // Admin assigns technician
  const assigned = await apiRequest(`/issues/${createdIssueId}/assign`, {
    method: 'POST',
    token: adminToken,
    body: { technicianId: techUserId, note: 'Check HDMI cable and port' },
  });
  assert.equal(assigned.status, 200);
  assert.equal(assigned.data.data.issue.status, 'Assigned');

  // Technician adds work note and moves Assigned -> In Progress -> Resolved
  const noteRes = await apiRequest(`/issues/${createdIssueId}/notes`, {
    method: 'POST',
    token: techToken,
    body: { note: 'Replaced faulty HDMI coupler.' },
  });
  assert.equal(noteRes.status, 201);

  const inProgress = await apiRequest(`/issues/${createdIssueId}/status`, {
    method: 'PATCH',
    token: techToken,
    body: { status: 'In Progress' },
  });
  assert.equal(inProgress.status, 200);
  assert.equal(inProgress.data.data.issue.status, 'In Progress');

  const resolved = await apiRequest(`/issues/${createdIssueId}/status`, {
    method: 'PATCH',
    token: techToken,
    body: { status: 'Resolved', note: 'Tested with laptop; display working.' },
  });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.data.data.issue.status, 'Resolved');

  // Feedback submission & duplicate prevention in same resolution cycle
  const fb1 = await apiRequest(`/issues/${createdIssueId}/feedback`, {
    method: 'POST',
    token: studentToken,
    body: { rating: 5, comment: 'Fixed quickly!' },
  });
  assert.equal(fb1.status, 201);

  const fbDup = await apiRequest(`/issues/${createdIssueId}/feedback`, {
    method: 'POST',
    token: studentToken,
    body: { rating: 4, comment: 'Second attempt' },
  });
  assert.equal(fbDup.status, 409);

  // Student reopens issue with reason
  const reopened = await apiRequest(`/issues/${createdIssueId}/reopen`, {
    method: 'POST',
    token: studentToken,
    body: { reason: 'Signal drops intermittently after 5 minutes.' },
  });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.data.data.issue.status, 'Reported');
  assert.equal(reopened.data.data.issue.reopenInfo.isReopened, true);
  assert.equal(reopened.data.data.issue.resolutionCycle, 2);

  // Notifications retrieval & mark read
  const notifs = await apiRequest('/notifications', { token: techToken });
  assert.equal(notifs.status, 200);
  assert.ok(notifs.data.data.notifications.length >= 1);

  const firstNotifId = notifs.data.data.notifications[0]._id;
  const markRead = await apiRequest(`/notifications/${firstNotifId}/read`, {
    method: 'PATCH',
    token: techToken,
  });
  assert.equal(markRead.status, 200);
  assert.equal(markRead.data.data.notification.isRead, true);

  // Admin analytics endpoint returns expected structure
  const dashboard = await apiRequest('/admin/dashboard', { token: adminToken });
  assert.equal(dashboard.status, 200);
  assert.ok(typeof dashboard.data.data.summary.totalComplaints === 'number');
  assert.ok(Array.isArray(dashboard.data.data.byCategory));
  assert.ok(Array.isArray(dashboard.data.data.byPriority));
});
