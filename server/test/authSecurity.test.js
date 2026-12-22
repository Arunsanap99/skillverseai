import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.NODE_ENV = 'test';

const { app } = await import('../src/app.js');
const { authenticate, optionalAuthenticate, requireVerifiedEmail } = await import('../src/middleware/authenticate.js');
const {
  authorize,
  requirePermission,
  requireOwnerOrRole,
  PERMISSIONS,
  ROLES,
} = await import('../src/middleware/authorize.js');
const { syncSessionSchema } = await import('../src/validators/auth.validator.js');
const { AuthService } = await import('../src/services/auth.service.js');

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe('AuthN / AuthZ Middleware & RBAC Unit Tests', () => {
  it('rejects missing Authorization header with 401', async () => {
    const req = { headers: {} };
    const res = createMockRes();
    let nextCalled = false;
    await authenticate(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('rejects malformed non-Bearer Authorization header with 401', async () => {
    const req = { headers: { authorization: 'Basic abc123' } };
    const res = createMockRes();
    let nextCalled = false;
    await authenticate(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  it('rejects invalid token strings with 401 instead of falling back to dev stub', async () => {
    const req = { headers: { authorization: 'Bearer not-a-valid-jwt' } };
    const res = createMockRes();
    let nextCalled = false;
    await authenticate(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.error.code, 'INVALID_TOKEN');
  });

  it('allows guest requests on optionalAuthenticate when no header is supplied', async () => {
    const req = { headers: {} };
    const res = createMockRes();
    let nextCalled = false;
    await optionalAuthenticate(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
    assert.equal(req.user, undefined);
  });

  it('rejects invalid tokens on optionalAuthenticate when header IS supplied', async () => {
    const req = { headers: { authorization: 'Bearer bogus-token' } };
    const res = createMockRes();
    let nextCalled = false;
    await optionalAuthenticate(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
  });

  it('accepts test-token-student and test-token-admin in test mode and normalizes non-admin tokens to student', async () => {
    const reqStudent = { headers: { authorization: 'Bearer test-token-student' } };
    const resStudent = createMockRes();
    await authenticate(reqStudent, resStudent, () => {});
    assert.equal(reqStudent.user.role, 'student');
    assert.equal(reqStudent.user.admin, false);

    const reqRecruiter = { headers: { authorization: 'Bearer test-token-recruiter' } };
    const resRecruiter = createMockRes();
    await authenticate(reqRecruiter, resRecruiter, () => {});
    assert.equal(reqRecruiter.user.role, 'student');
    assert.equal(reqRecruiter.user.admin, false);

    const reqAdmin = { headers: { authorization: 'Bearer test-token-admin' } };
    const resAdmin = createMockRes();
    await authenticate(reqAdmin, resAdmin, () => {});
    assert.equal(reqAdmin.user.role, 'admin');
    assert.equal(reqAdmin.user.admin, true);
  });

  it('enforces authorize() role checks and requirePermission()', () => {
    const studentReq = { user: { uid: 'u1', role: ROLES.STUDENT, admin: false } };
    const adminReq = { user: { uid: 'a1', role: ROLES.ADMIN, admin: true } };

    const res1 = createMockRes();
    let passed1 = false;
    authorize([ROLES.ADMIN])(studentReq, res1, () => { passed1 = true; });
    assert.equal(passed1, false);
    assert.equal(res1.statusCode, 403);

    const res2 = createMockRes();
    let passed2 = false;
    authorize([ROLES.ADMIN])(adminReq, res2, () => { passed2 = true; });
    assert.equal(passed2, true);

    const res3 = createMockRes();
    let passed3 = false;
    requirePermission(PERMISSIONS.ADMIN_KNOWLEDGE)(studentReq, res3, () => { passed3 = true; });
    assert.equal(passed3, false);
    assert.equal(res3.statusCode, 403);
    assert.equal(res3.body.error.code, 'FORBIDDEN_PERMISSION');

    const res4 = createMockRes();
    let passed4 = false;
    requirePermission(PERMISSIONS.TAKE_ASSESSMENT)(studentReq, res4, () => { passed4 = true; });
    assert.equal(passed4, true);
  });

  it('enforces requireOwnerOrRole() ownership isolation', () => {
    const mw = requireOwnerOrRole((req) => req.params.userId, [ROLES.ADMIN]);

    const resOwn = createMockRes();
    let passOwn = false;
    mw({ user: { uid: 'u1', role: 'student' }, params: { userId: 'u1' } }, resOwn, () => { passOwn = true; });
    assert.equal(passOwn, true);

    const resOther = createMockRes();
    let passOther = false;
    mw({ user: { uid: 'u1', role: 'student' }, params: { userId: 'u2' } }, resOther, () => { passOther = true; });
    assert.equal(passOther, false);
    assert.equal(resOther.statusCode, 403);
    assert.equal(resOther.body.error.code, 'FORBIDDEN_OWNERSHIP');

    const resAdmin = createMockRes();
    let passAdmin = false;
    mw({ user: { uid: 'a1', role: 'admin', admin: true }, params: { userId: 'u2' } }, resAdmin, () => { passAdmin = true; });
    assert.equal(passAdmin, true);
  });

  it('enforces requireVerifiedEmail() for unverified regular users and exempts admins', () => {
    const resUnverified = createMockRes();
    let passUnverified = false;
    requireVerifiedEmail({ user: { uid: 'u1', role: 'student', admin: false, emailVerified: false } }, resUnverified, () => {
      passUnverified = true;
    });
    assert.equal(passUnverified, false);
    assert.equal(resUnverified.statusCode, 403);
    assert.equal(resUnverified.body.error.code, 'EMAIL_NOT_VERIFIED');

    const resVerified = createMockRes();
    let passVerified = false;
    requireVerifiedEmail({ user: { uid: 'u1', role: 'student', admin: false, emailVerified: true } }, resVerified, () => {
      passVerified = true;
    });
    assert.equal(passVerified, true);

    const resAdmin = createMockRes();
    let passAdmin = false;
    requireVerifiedEmail({ user: { uid: 'a1', role: 'admin', admin: true, emailVerified: false } }, resAdmin, () => {
      passAdmin = true;
    });
    assert.equal(passAdmin, true);
  });
});

describe('Two-Tier Role & Privilege Escalation Prevention Tests', () => {
  it('syncSessionSchema strips any client-supplied role field', () => {
    const parsed = syncSessionSchema.safeParse({ displayName: 'User', role: 'admin' });
    assert.equal(parsed.success, true);
    assert.equal('role' in parsed.data, false);
  });

  it('AuthService.syncSession always assigns student role to non-admin users', async () => {
    const uid = `usr_sec_test_${Date.now()}`;
    const user = await AuthService.syncSession(
      { uid, email: 'attacker@example.com', role: 'student', admin: false, emailVerified: true },
      { role: 'admin', displayName: 'Attempted Admin' }
    );
    assert.equal(user.role, 'student');
    assert.equal(user.admin, false);
  });

  it('AuthService.syncSession preserves admin role when Firebase custom claim is admin', async () => {
    const uid = `usr_admin_test_${Date.now()}`;
    const user = await AuthService.syncSession(
      { uid, email: 'admin@example.com', role: 'admin', admin: true, emailVerified: true },
      { displayName: 'Platform Admin' }
    );
    assert.equal(user.role, 'admin');
    assert.equal(user.admin, true);
  });
});

describe('Protected Backend API Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const apiFetch = async (path, options = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, body };
  };

  it('blocks unauthenticated access to /api/v1/auth/sync-session', async () => {
    const { status } = await apiFetch('/api/v1/auth/sync-session', {
      method: 'POST',
      body: JSON.stringify({ displayName: 'Anon' }),
    });
    assert.equal(status, 401);
  });

  it('confirms POST /api/v1/auth/switch-role route has been removed (404)', async () => {
    const { status } = await apiFetch('/api/v1/auth/switch-role', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token-student' },
      body: JSON.stringify({ role: 'admin' }),
    });
    assert.equal(status, 404);
  });

  it('blocks unauthenticated and student access to /api/v1/admin/knowledge/stats', async () => {
    const unauth = await apiFetch('/api/v1/admin/knowledge/stats');
    assert.equal(unauth.status, 401);

    const student = await apiFetch('/api/v1/admin/knowledge/stats', {
      headers: { Authorization: 'Bearer test-token-student' },
    });
    assert.equal(student.status, 403);
  });

  it('blocks student access to POST /api/v1/admin/knowledge/ingest and /api/v1/interviews/admin/import', async () => {
    const knowledge = await apiFetch('/api/v1/admin/knowledge/ingest', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token-student' },
    });
    assert.equal(knowledge.status, 403);

    const interview = await apiFetch('/api/v1/interviews/admin/import', {
      method: 'POST',
      headers: { Authorization: 'Bearer test-token-student' },
    });
    assert.equal(interview.status, 403);
  });

  it('blocks unauthenticated access to resume AI assist and aptitude submission', async () => {
    const resume = await apiFetch('/api/v1/resume/ai-assist', {
      method: 'POST',
      body: JSON.stringify({ prompt: 'improve' }),
    });
    assert.equal(resume.status, 401);

    const aptitude = await apiFetch('/api/v1/aptitude/tests/test-1/submit', {
      method: 'POST',
      body: JSON.stringify({ userAnswers: {} }),
    });
    assert.equal(aptitude.status, 401);
  });

  it('blocks cross-user IDOR on GET /api/v1/interviews/history?studentId=other_user', async () => {
    const { status } = await apiFetch('/api/v1/interviews/history?studentId=other_user_123', {
      headers: { Authorization: 'Bearer test-token-student' },
    });
    assert.equal(status, 403);
  });

  it('unconditionally rejects demo tokens across all environments with 401 DEMO_AUTH_DISABLED', async () => {
    for (const demoToken of ['demo-student-token', 'demo-admin-token', 'demo-student-local']) {
      const req = { headers: { authorization: `Bearer ${demoToken}` } };
      const res = createMockRes();
      let nextCalled = false;
      await authenticate(req, res, () => { nextCalled = true; });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 401);
      assert.equal(res.body.error.code, 'DEMO_AUTH_DISABLED');
    }
  });

  it('rejects demo tokens on resume, portfolio, interview, and admin API endpoints', async () => {
    const headers = { Authorization: 'Bearer demo-admin-token' };
    assert.equal((await apiFetch('/api/v1/resume/ai-assist', { method: 'POST', headers, body: JSON.stringify({}) })).status, 401);
    assert.equal((await apiFetch('/api/v1/portfolio', { method: 'POST', headers, body: JSON.stringify({}) })).status, 401);
    assert.equal((await apiFetch('/api/v1/study/dashboard', { headers })).status, 401);
    assert.equal((await apiFetch('/api/v1/interviews/session', { method: 'POST', headers, body: JSON.stringify({}) })).status, 401);
    assert.equal((await apiFetch('/api/v1/aptitude/tests/test-1/submit', { method: 'POST', headers, body: JSON.stringify({}) })).status, 401);
    assert.equal((await apiFetch('/api/v1/admin/knowledge/stats', { headers })).status, 401);
  });
});
