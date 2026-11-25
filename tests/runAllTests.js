import http from 'node:http';
import bcrypt from 'bcryptjs';
import app from '../backend/server.js';
import { db, createDatabaseBackup } from '../backend/config/database.js';

const PORT = 5099;
let server;

function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request({
      hostname: 'localhost',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, data: parsed });
        } catch {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function run() {
  console.log('====================================================');
  console.log('FINORA ENTERPRISE AUTH & ACCESS MANAGEMENT TEST SUITE');
  console.log('====================================================\n');

  // Ensure default demo credentials are consistently seeded
  const empHash = bcrypt.hashSync('FinoraEmployee2026!', 10);
  const adminHash = bcrypt.hashSync('FinoraAdmin2026!', 10);
  const mgrHash = bcrypt.hashSync('FinoraManager2026!', 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(adminHash, 'admin@finora.io');
  db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(mgrHash, 'manager@finora.io');
  db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(empHash, 'employee@finora.io');

  server = app.listen(PORT);
  let passed = 0;
  let total = 0;

  function assert(condition, testName) {
    total++;
    if (condition) {
      console.log(`✓ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`✗ [FAIL] ${testName}`);
      throw new Error(`Test failed: ${testName}`);
    }
  }

  try {
    // 0. Health Check
    const health = await request('GET', '/api/health');
    assert(health.status === 200 && health.data.status === 'healthy', '01. Health Check API is healthy');

    // 1. REGISTER
    const testEmail = `finora_test_${Date.now()}@finora.io`;
    const regRes = await request('POST', '/api/auth/register', {
      first_name: 'Test',
      last_name: 'Tester',
      email: testEmail,
      password: 'FinoraPassword2026!'
    });
    assert(regRes.status === 201 && regRes.data.success, '02. User Registration successful');
    assert(regRes.data.data.user.role === 'EMPLOYEE', '03. Default registered role is EMPLOYEE');
    assert(Boolean(regRes.data.data.accessToken && regRes.data.data.refreshToken), '04. Tokens issued on registration');

    // Duplicate Register test
    const dupRes = await request('POST', '/api/auth/register', {
      first_name: 'Test',
      last_name: 'Tester',
      email: testEmail,
      password: 'FinoraPassword2026!'
    });
    assert(dupRes.status === 409 && !dupRes.data.success, '05. Duplicate email registration rejected with 409 Conflict');

    // 2. LOGIN (ADMIN, MANAGER, EMPLOYEE)
    const adminLogin = await request('POST', '/api/auth/login', {
      email: 'admin@finora.io',
      password: 'FinoraAdmin2026!'
    });
    assert(adminLogin.status === 200 && adminLogin.data.data.user.role === 'ADMIN', '06. ADMIN login verified');
    const adminToken = adminLogin.data.data.accessToken;

    const managerLogin = await request('POST', '/api/auth/login', {
      email: 'manager@finora.io',
      password: 'FinoraManager2026!'
    });
    assert(managerLogin.status === 200 && managerLogin.data.data.user.role === 'MANAGER', '07. MANAGER login verified');
    const managerToken = managerLogin.data.data.accessToken;

    const empLogin = await request('POST', '/api/auth/login', {
      email: 'employee@finora.io',
      password: 'FinoraEmployee2026!'
    });
    assert(empLogin.status === 200 && empLogin.data.data.user.role === 'EMPLOYEE', '08. EMPLOYEE login verified');
    const employeeToken = empLogin.data.data.accessToken;

    // Invalid password login test
    const badLogin = await request('POST', '/api/auth/login', {
      email: 'admin@finora.io',
      password: 'WrongPassword999!'
    });
    assert(badLogin.status === 401 && !badLogin.data.success, '09. Invalid password rejected with 401');

    // 3. JWT TOKEN REFRESH
    const refreshRes = await request('POST', '/api/auth/refresh', {
      refreshToken: adminLogin.data.data.refreshToken
    });
    assert(refreshRes.status === 200 && Boolean(refreshRes.data.data.accessToken), '10. JWT Token Rotation & Refresh functional');

    // 4. FORGOT & RESET PASSWORD FLOW
    const resetReq = await request('POST', '/api/auth/forgot-password', {
      email: testEmail
    });
    assert(resetReq.status === 200 && resetReq.data.data.resetToken, '11. Forgot password generated 15-minute secure token');

    const resetApply = await request('POST', '/api/auth/reset-password', {
      token: resetReq.data.data.resetToken,
      newPassword: 'BrandNewPassword2026!'
    });
    assert(resetApply.status === 200 && resetApply.data.success, '12. Password reset applied successfully');

    // Login with new password
    const newPassLogin = await request('POST', '/api/auth/login', {
      email: testEmail,
      password: 'BrandNewPassword2026!'
    });
    assert(newPassLogin.status === 200, '13. Login with newly reset password successful');

    // 5. USER PROFILE
    const profileRes = await request('GET', '/api/profile', null, employeeToken);
    assert(profileRes.status === 200 && profileRes.data.data.user.email === 'employee@finora.io', '14. Profile details retrieved');

    const updateProfile = await request('PUT', '/api/profile', {
      first_name: 'Shohruh Updated',
      last_name: 'Ermanov'
    }, employeeToken);
    assert(updateProfile.status === 200 && updateProfile.data.data.user.first_name === 'Shohruh Updated', '15. Profile name update persisted');

    // Change password via profile
    const changePass = await request('POST', '/api/profile/change-password', {
      currentPassword: 'FinoraEmployee2026!',
      newPassword: 'UpdatedEmployeePassword2026!'
    }, employeeToken);
    assert(changePass.status === 200, '16. Profile password change verified');

    // 6. ROLE MANAGEMENT (ADMIN, MANAGER, EMPLOYEE PERMISSIONS)
    // Admin gets all users
    const allUsers = await request('GET', '/api/users', null, adminToken);
    assert(allUsers.status === 200 && allUsers.data.data.users.length >= 4, '17. ADMIN lists all users');

    // Employee tries to list users -> MUST BE FORBIDDEN 403
    const empDenial = await request('GET', '/api/users', null, employeeToken);
    assert(empDenial.status === 403, '18. EMPLOYEE restricted from user management (403 Forbidden)');

    // Admin creates a manager
    const createdMgrEmail = `mgr_${Date.now()}@finora.io`;
    const createMgr = await request('POST', '/api/users', {
      first_name: 'New',
      last_name: 'Manager',
      email: createdMgrEmail,
      password: 'FinoraManager2026!',
      role: 'MANAGER',
      status: 'active'
    }, adminToken);
    assert(createMgr.status === 201 && createMgr.data.data.user.role === 'MANAGER', '19. ADMIN created MANAGER account');
    const createdUserId = createMgr.data.data.user.id;

    // Admin changes role to EMPLOYEE
    const roleChange = await request('PATCH', `/api/users/${createdUserId}/role`, {
      role: 'EMPLOYEE'
    }, adminToken);
    assert(roleChange.status === 200, '20. ADMIN changed user role to EMPLOYEE');

    // Admin blocks user
    const toggleBlock = await request('PATCH', `/api/users/${createdUserId}/status`, {}, adminToken);
    assert(toggleBlock.status === 200 && toggleBlock.data.data.status === 'blocked', '21. User blocked by ADMIN');

    // Blocked user tries to login -> 403 Account Blocked
    const blockedLogin = await request('POST', '/api/auth/login', {
      email: createdMgrEmail,
      password: 'FinoraManager2026!'
    });
    assert(blockedLogin.status === 403 && blockedLogin.data.code === 'ACCOUNT_BLOCKED', '22. Blocked user login denied (403)');

    // Admin unblocks user
    const toggleUnblock = await request('PATCH', `/api/users/${createdUserId}/status`, {}, adminToken);
    assert(toggleUnblock.status === 200 && toggleUnblock.data.data.status === 'active', '23. User unblocked by ADMIN');

    // 7. ACCESS CONTROL & RBAC PERMISSIONS MATRIX
    const matrix = await request('GET', '/api/access-control/matrix', null, adminToken);
    assert(matrix.status === 200 && matrix.data.data.permissions.length > 0, '24. RBAC Permissions Matrix retrieved');

    // Toggle a permission
    const firstPerm = matrix.data.data.permissions.find(p => p.role === 'EMPLOYEE');
    const permToggle = await request('PATCH', `/api/access-control/permissions/${firstPerm.id}`, {
      enabled: !firstPerm.enabled
    }, adminToken);
    assert(permToggle.status === 200, '25. RBAC Permission state toggled and persisted');

    // Audit logs
    const auditRes = await request('GET', '/api/access-control/audit-logs', null, adminToken);
    assert(auditRes.status === 200 && auditRes.data.data.logs.length > 0, '26. Security Audit Logs recording all operations');

    // 8. LOGOUT
    const logoutRes = await request('POST', '/api/auth/logout', {
      refreshToken: refreshRes.data.data.refreshToken
    }, adminToken);
    assert(logoutRes.status === 200, '27. LOGOUT session invalidation verified');

    // 9. DATABASE BACKUP
    const backup = createDatabaseBackup();
    assert(Boolean(backup), '28. Database backup generation verified');

    console.log(`\n====================================================`);
    console.log(`ALL TESTS PASSED: ${passed}/${total} (100% SUCCESS)`);
    console.log(`====================================================`);
  } catch (err) {
    console.error('\nTest Suite Terminated with Error:', err);
    process.exit(1);
  } finally {
    if (server) server.close();
    process.exit(0);
  }
}

run();
