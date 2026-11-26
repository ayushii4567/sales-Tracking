import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validateEnv, getJwtSecret } from '../config/env.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { addEmployee } from '../controllers/employeeController.js';
import { loginUser } from '../controllers/authController.js';

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test('validateEnv rejects missing or weak JWT_SECRET in production', () => {
  const backup = { ...process.env };
  try {
    process.env.MONGO_URI = 'mongodb+srv://user:pass@example.mongodb.net/sales_tracking';
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_URL = 'https://app.example.com';

    delete process.env.JWT_SECRET;
    assert.throws(() => validateEnv(), /JWT_SECRET/);

    process.env.JWT_SECRET = 'secret';
    assert.throws(() => validateEnv(), /at least 32 characters|high-entropy/);

    process.env.JWT_SECRET = 'short_secret';
    assert.throws(() => validateEnv(), /at least 32 characters/);

    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    assert.doesNotThrow(() => validateEnv());
  } finally {
    process.env = backup;
  }
});

test('validateEnv rejects missing CLIENT_URL in production', () => {
  const backup = { ...process.env };
  try {
    process.env.MONGO_URI = 'mongodb+srv://user:pass@example.mongodb.net/sales_tracking';
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    delete process.env.CLIENT_URL;

    assert.throws(() => validateEnv(), /CLIENT_URL/);
  } finally {
    process.env = backup;
  }
});

test('getJwtSecret throws without fallback when JWT_SECRET is absent', () => {
  const backup = process.env.JWT_SECRET;
  try {
    delete process.env.JWT_SECRET;
    assert.throws(() => getJwtSecret(), /missing/);
  } finally {
    if (backup !== undefined) process.env.JWT_SECRET = backup;
  }
});

test('protect middleware rejects missing or invalid JWT tokens with 401', async () => {
  const backup = process.env.JWT_SECRET;
  try {
    process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
    const res1 = mockRes();
    await protect({ headers: {} }, res1, () => {});
    assert.equal(res1.statusCode, 401);

    const res2 = mockRes();
    await protect({ headers: { authorization: 'Bearer invalid.jwt.token' } }, res2, () => {});
    assert.equal(res2.statusCode, 401);
  } finally {
    if (backup !== undefined) process.env.JWT_SECRET = backup;
  }
});

test('adminOnly middleware blocks sales_rep role with 403', () => {
  const res = mockRes();
  let nextCalled = false;
  adminOnly({ user: { role: 'sales_rep' } }, res, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
});

test('addEmployee controller rejects missing or short custom passwords with 400', async () => {
  const res1 = mockRes();
  await addEmployee(
    { body: { name: 'Test User', email: 'test@example.com', phone: '9999999999' } },
    res1
  );
  assert.equal(res1.statusCode, 400);
  assert.match(res1.body.message, /at least 8 characters/);

  const res2 = mockRes();
  await addEmployee(
    { body: { name: 'Test User', email: 'test@example.com', phone: '9999999999', password: '123' } },
    res2
  );
  assert.equal(res2.statusCode, 400);
});

test('loginUser rejects missing credentials with 400', async () => {
  const res = mockRes();
  await loginUser({ body: { employeeId: '', password: '' } }, res);
  assert.equal(res.statusCode, 400);
});

test('bcrypt verification rejects plaintext match against hashed secret and enforces JWT validation', async () => {
  const secret = crypto.randomBytes(32).toString('hex');
  const randomPassword = crypto.randomBytes(12).toString('hex');
  const hash = await bcrypt.hash(randomPassword, 10);

  assert.equal(await bcrypt.compare(randomPassword, hash), true);
  assert.equal(await bcrypt.compare(hash, hash), false);
  assert.equal(await bcrypt.compare('wrong_password', hash), false);

  const token = jwt.sign({ id: 'test-user' }, secret, { expiresIn: '1h' });
  assert.throws(() => jwt.verify(token, 'secret'));
  const decoded = jwt.verify(token, secret);
  assert.equal(decoded.id, 'test-user');
});
