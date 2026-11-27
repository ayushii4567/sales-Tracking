import test, { mock, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

// Ensure test env is valid before importing serverless handler
process.env.VERCEL = '1';
process.env.NODE_ENV = 'production';
process.env.MONGO_URI = 'mongodb+srv://test:test@example.mongodb.net/sales_tracking';
process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
process.env.CLIENT_URL = 'https://sales-tracking-sandy.vercel.app';

const { default: handler } = await import('../../api/index.js');
const { default: User } = await import('../models/User.js');
const { default: Visit } = await import('../models/Visit.js');

let server;
let baseUrl;

function request(path, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers
        }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, body: raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (body !== undefined) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// In-memory store representing database state for deterministic zero-Atlas-write API testing
let mockDbState;
let serverReadyState = 1;

before(async () => {
  const adminHash = await bcrypt.hash('TestAdmin!Pass#2026', 10);
  const salesHash = await bcrypt.hash('TestSales!Pass#2026', 10);

  mockDbState = {
    users: [
      {
        _id: '670000000000000000000001',
        employeeId: 'INS001',
        name: 'Anshika Dubey',
        email: 'admin@inextsoftware.in',
        password: adminHash,
        role: 'admin',
        phone: '+91 7880091996',
        territory: 'HQ',
        avatar: '',
        status: 'Active',
        createdAt: new Date('2026-10-14T00:00:00Z')
      },
      {
        _id: '670000000000000000000002',
        employeeId: 'EMP101',
        name: 'Rahul Verma',
        email: 'rahul.verma@inextsoftware.in',
        password: salesHash,
        role: 'sales_rep',
        phone: '+91 9827144521',
        territory: 'Raipur',
        avatar: '',
        status: 'Active',
        createdAt: new Date('2026-10-14T00:00:00Z')
      },
      {
        _id: '670000000000000000000003',
        employeeId: 'EMP102',
        name: 'Pooja Sharma',
        email: 'pooja.sharma@inextsoftware.in',
        password: salesHash,
        role: 'sales_rep',
        phone: '+91 9425288190',
        territory: 'Bhilai',
        avatar: '',
        status: 'Active',
        createdAt: new Date('2026-10-14T00:00:00Z')
      }
    ],
    visits: []
  };

  // Stub mongoose connection + global cache so zero calls leave to Atlas during unit/integration tests
  Object.defineProperty(mongoose.connection, 'readyState', {
    configurable: true,
    get: () => serverReadyState
  });
  globalThis.__mongooseCache = { conn: mongoose, promise: Promise.resolve(mongoose), listenersBound: true };
  mock.method(mongoose, 'connect', async () => mongoose);

  mock.method(User, 'findById', (id) => ({
    select: async () => {
      const u = mockDbState.users.find((x) => x._id === String(id));
      return u ? { ...u } : null;
    }
  }));

  mock.method(User, 'findOne', async (query) => {
    let found = null;
    if (query.$or) {
      found = mockDbState.users.find((u) =>
        query.$or.some(
          (cond) =>
            (cond.employeeId && u.employeeId === cond.employeeId) ||
            (cond.email && u.email === cond.email)
        )
      );
    } else if (query.email) {
      found = mockDbState.users.find(
        (u) => u.email === query.email && (!query._id?.$ne || u._id !== String(query._id.$ne))
      );
    } else if (query.employeeId) {
      found = mockDbState.users.find(
        (u) => u.employeeId === query.employeeId && (!query.role || u.role === query.role)
      );
    } else if (query._id) {
      found = mockDbState.users.find(
        (u) => u._id === String(query._id) && (!query.role || u.role === query.role)
      );
    }
    if (!found) return null;
    return {
      ...found,
      async save() {
        const idx = mockDbState.users.findIndex((u) => u._id === this._id);
        if (idx >= 0) mockDbState.users[idx] = { ...mockDbState.users[idx], ...this };
        return this;
      }
    };
  });

  mock.method(User, 'find', (filter) => {
    const matched = mockDbState.users.filter((u) => (!filter?.role ? true : u.role === filter.role));
    return {
      select() {
        return {
          sort: async () => matched.map(({ password: _p, ...rest }) => rest),
          lean: async () => matched.map((u) => ({ employeeId: u.employeeId }))
        };
      }
    };
  });

  mock.method(User, 'create', async (doc) => {
    const created = {
      _id: `67000000000000000000000${mockDbState.users.length + 1}`,
      ...doc,
      createdAt: new Date()
    };
    mockDbState.users.push(created);
    return created;
  });

  mock.method(Visit, 'findOne', async (query) => {
    return (
      mockDbState.visits.find(
        (v) =>
          (!query.employeeId || v.employeeId === query.employeeId) &&
          (!query.status || v.status === query.status)
      ) || null
    );
  });

  mock.method(Visit, 'create', async (doc) => {
    // Enforce partial unique index semantics matching Visit.js
    const conflict = mockDbState.visits.find(
      (v) => v.employeeId === doc.employeeId && v.status === 'In Progress'
    );
    if (conflict) {
      const err = new Error('Duplicate active visit');
      err.code = 11000;
      throw err;
    }
    const created = {
      _id: `68000000000000000000000${mockDbState.visits.length + 1}`,
      ...doc,
      createdAt: new Date(Date.now() - 120000),
      toObject() {
        const { toObject: _t, save: _s, ...plain } = this;
        return plain;
      },
      async save() {
        const idx = mockDbState.visits.findIndex((x) => x._id === this._id);
        if (idx >= 0) mockDbState.visits[idx] = this;
        return this;
      }
    };
    mockDbState.visits.push(created);
    return created;
  });

  mock.method(Visit, 'findById', async (id) => {
    return mockDbState.visits.find((v) => v._id === String(id)) || null;
  });

  mock.method(Visit, 'find', (query) => ({
    sort: async () =>
      mockDbState.visits.filter(
        (v) =>
          (!query.employeeId || v.employeeId === query.employeeId) &&
          (!query.status || v.status === query.status) &&
          (!query.date || v.date === query.date)
      )
  }));

  server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  mock.restoreAll();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Serverless /api/health returns 200 when connected and 503 when disconnected', async () => {
  serverReadyState = 1;
  const healthy = await request('/api/health');
  assert.equal(healthy.status, 200);
  assert.equal(healthy.body.status, 'online');
  assert.equal(healthy.body.database, 'connected');

  serverReadyState = 0;
  // Simulate DB disconnect during runtime check
  const origConnectStub = mock.method(mongoose, 'connect', async () => {
    throw new Error('Atlas unreachable');
  });
  globalThis.__mongooseCache.promise = null;
  globalThis.__mongooseCache.conn = null;
  const unhealthy = await request('/api/health');
  assert.equal(unhealthy.status, 503);
  assert.equal(unhealthy.body.status, 'unhealthy');
  assert.equal(unhealthy.body.database, 'disconnected');

  // Restore connected state and mock
  origConnectStub.mock.restore();
  mock.method(mongoose, 'connect', async () => mongoose);
  serverReadyState = 1;
  globalThis.__mongooseCache.conn = mongoose;
  globalThis.__mongooseCache.promise = Promise.resolve(mongoose);
});

test('Login, /api/auth/me, Admin/Employee RBAC, employee APIs, isolation, and visit lifecycle', async () => {
  // 1. Wrong password rejected by bcrypt
  const badLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { employeeId: 'INS001', password: 'WrongPassword' }
  });
  assert.equal(badLogin.status, 401);

  // 2. Admin login + /api/auth/me
  const adminLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { employeeId: 'INS001', password: 'TestAdmin!Pass#2026' }
  });
  assert.equal(adminLogin.status, 200);
  assert.ok(adminLogin.body.token);
  const adminToken = adminLogin.body.token;

  const meRes = await request('/api/auth/me', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(meRes.status, 200);
  assert.equal(meRes.body.user.id, 'INS001');

  // 3. Employee login (EMP101 and EMP102)
  const emp1Login = await request('/api/auth/login', {
    method: 'POST',
    body: { employeeId: 'EMP101', password: 'TestSales!Pass#2026' }
  });
  assert.equal(emp1Login.status, 200);
  const emp1Token = emp1Login.body.token;

  const emp2Login = await request('/api/auth/login', {
    method: 'POST',
    body: { employeeId: 'EMP102', password: 'TestSales!Pass#2026' }
  });
  assert.equal(emp2Login.status, 200);
  const emp2Token = emp2Login.body.token;

  // 4. Sales Rep blocked from Admin Employee endpoints (403)
  const forbiddenEmpList = await request('/api/employees', {
    headers: { Authorization: `Bearer ${emp1Token}` }
  });
  assert.equal(forbiddenEmpList.status, 403);

  // 5. Admin employee APIs: enforces custom >=8 char password & rejects >1.5MB avatar
  const shortPassRes = await request('/api/employees', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { name: 'New Rep', email: 'new@example.com', phone: '9999999999', password: '123' }
  });
  assert.equal(shortPassRes.status, 400);

  const bigAvatarRes = await request('/api/employees', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      name: 'New Rep',
      email: 'new@example.com',
      phone: '9999999999',
      password: 'ValidCustom!Password1',
      avatar: 'x'.repeat(1600000)
    }
  });
  assert.equal(bigAvatarRes.status, 413);

  const createEmpRes = await request('/api/employees', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: {
      name: 'Deepak Agrawal',
      email: 'deepak@example.com',
      phone: '+91 9827166554',
      territory: 'Tatibandh',
      password: 'ValidCustom!Password1'
    }
  });
  assert.equal(createEmpRes.status, 201);
  assert.equal(createEmpRes.body.employee.id, 'EMP103');
  assert.equal(createEmpRes.body.employee.password, undefined);
  assert.equal(createEmpRes.body.employee.avatar, '');

  // Invalid email, invalid phone, duplicate email rejected cleanly with 400
  const badEmailRes = await request('/api/employees', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { name: 'Bad Email', email: 'not-an-email', phone: '+91 9827166554', password: 'ValidCustom!Password1' }
  });
  assert.equal(badEmailRes.status, 400);

  const dupEmailRes = await request('/api/employees', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { name: 'Dup Email', email: 'deepak@example.com', phone: '+91 9827166554', password: 'ValidCustom!Password1' }
  });
  assert.equal(dupEmailRes.status, 400);

  // Clear avatar & update territory
  const clearAvatarRes = await request('/api/employees/EMP103', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: { avatar: '', territory: 'Civil Lines' }
  });
  assert.equal(clearAvatarRes.status, 200);
  assert.equal(clearAvatarRes.body.employee.avatar, '');
  assert.equal(clearAvatarRes.body.employee.territory, 'Civil Lines');

  // 6. Visit Check-in & Repeated Check-in Rejection
  const checkInRes = await request('/api/visits/check-in', {
    method: 'POST',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: {
      customerName: 'Apex Diagnostics',
      personMet: 'Dr. Sahu',
      contactNumber: '9827100112',
      remarks: 'Product briefing',
      checkInLocation: { latitude: 21.2514, longitude: 81.6296, accuracy: 12, isSimulated: false }
    }
  });
  assert.equal(checkInRes.status, 201);
  const visitId = checkInRes.body.visit.id;
  assert.equal(checkInRes.body.visit.status, 'In Progress');

  const duplicateCheckIn = await request('/api/visits/check-in', {
    method: 'POST',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: {
      customerName: 'Another Store',
      personMet: 'Owner',
      checkInLocation: { latitude: 21.2515, longitude: 81.6297, accuracy: 10, isSimulated: false }
    }
  });
  assert.equal(duplicateCheckIn.status, 400);

  // 7. Data Isolation: EMP102 cannot see EMP101's visit nor check it out
  const emp2Visits = await request('/api/visits?employeeId=EMP101', {
    headers: { Authorization: `Bearer ${emp2Token}` }
  });
  assert.equal(emp2Visits.status, 200);
  assert.equal(emp2Visits.body.visits.length, 0);

  const crossUserCheckout = await request(`/api/visits/${visitId}/check-out`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${emp2Token}` },
    body: { checkOutLocation: { latitude: 21.25, longitude: 81.63, accuracy: 8 } }
  });
  assert.equal(crossUserCheckout.status, 403);

  // Admin CAN see EMP101's visit
  const adminVisits = await request('/api/visits', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(adminVisits.status, 200);
  assert.equal(adminVisits.body.visits.length, 1);
  assert.equal(adminVisits.body.visits[0].id, visitId);

  // 8. Check-out & Repeated Check-out Idempotency
  const checkoutRes = await request(`/api/visits/${visitId}/check-out`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: {
      checkOutLocation: { latitude: 21.252, longitude: 81.6301, accuracy: 9, isSimulated: false },
      checkoutRemarks: 'Meeting completed cleanly.'
    }
  });
  assert.equal(checkoutRes.status, 200);
  assert.equal(checkoutRes.body.visit.status, 'Completed');
  assert.ok(checkoutRes.body.visit.durationMinutes >= 1);

  // Retry checkout (e.g. network timeout retry) must succeed idempotently without throwing 400
  const retryCheckoutRes = await request(`/api/visits/${visitId}/check-out`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: {
      checkOutLocation: { latitude: 21.252, longitude: 81.6301, accuracy: 9, isSimulated: false },
      checkoutRemarks: 'Retry after timeout'
    }
  });
  assert.equal(retryCheckoutRes.status, 200);
  assert.equal(retryCheckoutRes.body.visit.status, 'Completed');

  // 9. Validation, Security & Negative Edge Cases
  // Case-insensitive Employee ID login ('emp101')
  const lowerLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { employeeId: 'emp101', password: 'TestSales!Pass#2026' }
  });
  assert.equal(lowerLogin.status, 200);

  // Simulated GPS coordinates rejected in production mode
  const simCheckIn = await request('/api/visits/check-in', {
    method: 'POST',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: {
      customerName: 'Simulated Shop',
      personMet: 'Owner',
      checkInLocation: { latitude: 21.25, longitude: 81.63, accuracy: 10, isSimulated: true }
    }
  });
  assert.equal(simCheckIn.status, 400);

  // Invalid / out-of-range coordinates rejected
  const invalidCoordsCheckIn = await request('/api/visits/check-in', {
    method: 'POST',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: {
      customerName: 'Invalid Coords Shop',
      personMet: 'Owner',
      checkInLocation: { latitude: 95.5, longitude: 81.63, accuracy: 10, isSimulated: false }
    }
  });
  assert.equal(invalidCoordsCheckIn.status, 400);

  // Invalid visit ID format on check-out returns 404 cleanly (no 500 CastError)
  const invalidVisitCheckout = await request('/api/visits/invalid-object-id/check-out', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${emp1Token}` },
    body: { checkoutRemarks: 'Test' }
  });
  assert.equal(invalidVisitCheckout.status, 404);

  // Blank checkoutRemarks does NOT duplicate check-in remarks
  const emp2CheckIn = await request('/api/visits/check-in', {
    method: 'POST',
    headers: { Authorization: `Bearer ${emp2Token}` },
    body: {
      customerName: 'Bhilai Traders',
      personMet: 'R. Verma',
      remarks: 'Initial check-in note',
      checkInLocation: { latitude: 21.2188, longitude: 81.3855, accuracy: 12, isSimulated: false }
    }
  });
  assert.equal(emp2CheckIn.status, 201);
  const emp2CheckoutBlank = await request(`/api/visits/${emp2CheckIn.body.visit.id}/check-out`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${emp2Token}` },
    body: { checkOutLocation: null, checkoutRemarks: '' }
  });
  assert.equal(emp2CheckoutBlank.status, 200);
  assert.equal(emp2CheckoutBlank.body.visit.checkoutRemarks, '');

  // Inactive employee login & existing token revocation
  const toggleRes = await request('/api/employees/EMP102/toggle-status', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(toggleRes.status, 200);
  assert.equal(toggleRes.body.employee.status, 'Inactive');

  const inactiveLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { employeeId: 'EMP102', password: 'TestSales!Pass#2026' }
  });
  assert.equal(inactiveLogin.status, 403);

  const revokedSessionRes = await request('/api/visits', {
    headers: { Authorization: `Bearer ${emp2Token}` }
  });
  assert.equal(revokedSessionRes.status, 403);

  // Admin account cannot be modified/toggled via sales_rep employee endpoints
  const protectAdminRes = await request(`/api/employees/${mockDbState.users[0]._id}/toggle-status`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(protectAdminRes.status, 404);

  // Unknown API route returns JSON 404 (never HTML fallback)
  const notFound = await request('/api/nonexistent-endpoint', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.success, false);
});
