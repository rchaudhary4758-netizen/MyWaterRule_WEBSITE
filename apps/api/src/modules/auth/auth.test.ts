import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';

import express from 'express';
import mongoose from 'mongoose';

import type { createApp as CreateAppFn } from '../../app.js';
import type { createLoginRateLimiter as CreateLoginRateLimiterFn } from '../../middlewares/rateLimitMiddleware.js';
import type { UserModel as UserModelTypeRef } from '../../models/user.model.js';
import type { signAccessToken as SignAccessTokenFn } from '../../utils/jwt.js';
import type { hashPassword as HashPasswordFn } from '../../utils/password.js';

// Configure isolated test environment variables before loading modules that read `environment`.
process.env.NODE_ENV = 'test';
process.env.PORT = '4021';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/my_waterRule_test';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'unit-test-jwt-secret-key-do-not-use-in-prod';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';

interface FakeUserRecord {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phoneNumber: string;
  passwordHash: string;
  pinHash?: string;
  role: 'customer' | 'admin' | 'plumber';
  isActive: boolean;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

describe('Authentication and RBAC', () => {
  const usersStore: FakeUserRecord[] = [];
  let server: Server;
  let baseUrl = '';
  let customerCookie = '';
  let adminCookie = '';

  let createApp: typeof CreateAppFn;
  let UserModel: typeof UserModelTypeRef;
  let signAccessToken: typeof SignAccessTokenFn;
  let hashPassword: typeof HashPasswordFn;
  let createLoginRateLimiter: typeof CreateLoginRateLimiterFn;

  let originalFindOne: typeof UserModel.findOne;
  let originalCreate: typeof UserModel.create;
  let originalFindById: typeof UserModel.findById;
  let originalFindByIdAndUpdate: typeof UserModel.findByIdAndUpdate;
  let originalFind: typeof UserModel.find;
  let originalCountDocuments: typeof UserModel.countDocuments;

  function makeSelectChain<T>(value: T) {
    return {
      select: async (_fields: string) => value,
      sort: () => makeSelectChain(value),
      skip: () => makeSelectChain(value),
      limit: async () => value,
      then: (resolve: (v: T) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(value).then(resolve, reject),
    };
  }

  function extractCookiePair(response: Response): string {
    const rawCookie = response.headers.get('set-cookie');
    assert.ok(rawCookie, 'Expected Set-Cookie header to be present');
    const [pair] = rawCookie.split(';');
    assert.ok(pair, 'Expected cookie name=value pair');
    return pair;
  }

  before(async () => {
    ({ createApp } = await import('../../app.js'));
    ({ UserModel } = await import('../../models/user.model.js'));
    ({ signAccessToken } = await import('../../utils/jwt.js'));
    ({ hashPassword } = await import('../../utils/password.js'));
    ({ createLoginRateLimiter } = await import('../../middlewares/rateLimitMiddleware.js'));

    originalFindOne = UserModel.findOne.bind(UserModel);
    originalCreate = UserModel.create.bind(UserModel);
    originalFindById = UserModel.findById.bind(UserModel);
    originalFindByIdAndUpdate = UserModel.findByIdAndUpdate.bind(UserModel);
    originalFind = UserModel.find.bind(UserModel);
    originalCountDocuments = UserModel.countDocuments.bind(UserModel);

    UserModel.findByIdAndUpdate = (async (
      id: unknown,
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = usersStore.find((user) => String(user._id) === String(id)) ?? null;
      if (target && update.$set) {
        Object.assign(target, update.$set);
      }
      return target;
    }) as unknown as typeof UserModel.findByIdAndUpdate;

    UserModel.findOne = ((query: Record<string, unknown>) => {
      let match: FakeUserRecord | null = null;
      if (Array.isArray(query.$or)) {
        match =
          usersStore.find((user) =>
            (query.$or as Array<Record<string, unknown>>).some(
              (clause) =>
                (clause.email && user.email === clause.email) ||
                (clause.phoneNumber && user.phoneNumber === clause.phoneNumber),
            ),
          ) ?? null;
      } else if (typeof query.email === 'string') {
        match = usersStore.find((user) => user.email === query.email) ?? null;
      } else if (typeof query.phoneNumber === 'string') {
        match = usersStore.find((user) => user.phoneNumber === query.phoneNumber) ?? null;
      }
      return makeSelectChain(match);
    }) as typeof UserModel.findOne;

    UserModel.create = (async (doc: Omit<FakeUserRecord, '_id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date();
      const record: FakeUserRecord = {
        _id: new mongoose.Types.ObjectId(),
        fullName: doc.fullName,
        email: doc.email,
        phoneNumber: doc.phoneNumber,
        passwordHash: doc.passwordHash,
        role: doc.role,
        isActive: doc.isActive,
        createdAt: now,
        updatedAt: now,
      };
      usersStore.push(record);
      return record;
    }) as unknown as typeof UserModel.create;

    UserModel.findById = ((id: string) => {
      const match = usersStore.find((user) => String(user._id) === String(id)) ?? null;
      return makeSelectChain(match);
    }) as typeof UserModel.findById;

    UserModel.find = (() => makeSelectChain(usersStore)) as typeof UserModel.find;
    UserModel.countDocuments = (async () =>
      usersStore.length) as unknown as typeof UserModel.countDocuments;

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address();
        assert.ok(address && typeof address === 'object');
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    UserModel.findOne = originalFindOne;
    UserModel.create = originalCreate;
    UserModel.findById = originalFindById;
    UserModel.findByIdAndUpdate = originalFindByIdAndUpdate;
    UserModel.find = originalFind;
    UserModel.countDocuments = originalCountDocuments;

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('creates a customer account on signup, hashes password, sets HttpOnly cookie, and hides passwordHash', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Asha Patel',
        email: 'ASHA@Example.com',
        phoneNumber: '+919876543210',
        password: 'StrongPassword123!',
      }),
    });

    assert.equal(response.status, 201);
    const setCookieHeader = response.headers.get('set-cookie') ?? '';
    assert.match(setCookieHeader, /accessToken=/);
    assert.match(setCookieHeader, /HttpOnly/i);
    assert.match(setCookieHeader, /SameSite=Lax/i);
    customerCookie = extractCookiePair(response);

    const body = (await response.json()) as {
      success: boolean;
      data: { user: Record<string, unknown> };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'asha@example.com');
    assert.equal(body.data.user.role, 'customer');
    assert.equal('passwordHash' in body.data.user, false);
    assert.equal('accessToken' in body.data, false);

    const storedUser = usersStore.find((user) => user.email === 'asha@example.com');
    assert.ok(storedUser);
    assert.notEqual(storedUser.passwordHash, 'StrongPassword123!');
    assert.match(storedUser.passwordHash, /^\$2[aby]\$/);
  });

  it('rejects role injection on public signup', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Escalation Attempt',
        email: 'admin.try@example.com',
        phoneNumber: '+919876543211',
        password: 'StrongPassword123!',
        role: 'admin',
      }),
    });

    assert.equal(response.status, 400);
    assert.equal(
      usersStore.some((user) => user.email === 'admin.try@example.com'),
      false,
    );
  });

  it('rejects invalid or non-Indian phone numbers on public signup', async () => {
    const invalidNumbers = [
      '4685746374',
      '9876543210',
      '+914685746374',
      '+9198765',
      '+14155551234',
    ];

    for (const phoneNumber of invalidNumbers) {
      const response = await fetch(`${baseUrl}/api/v1/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Invalid Phone User',
          email: `invalid-${phoneNumber.replace(/\D/g, '')}@example.com`,
          phoneNumber,
          password: 'StrongPassword123!',
        }),
      });

      assert.equal(response.status, 400, `Expected 400 for phoneNumber="${phoneNumber}"`);
    }
  });

  it('rejects duplicate email signup with 409 conflict', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Duplicate Asha',
        email: 'asha@example.com',
        phoneNumber: '+919876543299',
        password: 'StrongPassword123!',
      }),
    });

    assert.equal(response.status, 409);
  });

  it('logs in successfully with valid credentials and sets HttpOnly cookie', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'asha@example.com',
        password: 'StrongPassword123!',
      }),
    });

    assert.equal(response.status, 200);
    const setCookieHeader = response.headers.get('set-cookie') ?? '';
    assert.match(setCookieHeader, /HttpOnly/i);
    customerCookie = extractCookiePair(response);

    const body = (await response.json()) as {
      success: boolean;
      data: { user: Record<string, unknown> };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.user.role, 'customer');
    assert.equal('passwordHash' in body.data.user, false);
  });

  it('rejects invalid password and unknown email with generic 401 error', async () => {
    const wrongPassRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'asha@example.com',
        password: 'WrongPassword!',
      }),
    });
    assert.equal(wrongPassRes.status, 401);
    const wrongPassBody = (await wrongPassRes.json()) as { error: { message: string } };

    const unknownUserRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nobody@example.com',
        password: 'WrongPassword!',
      }),
    });
    assert.equal(unknownUserRes.status, 401);
    const unknownUserBody = (await unknownUserRes.json()) as { error: { message: string } };

    assert.equal(wrongPassBody.error.message, unknownUserBody.error.message);
  });

  it('returns current authenticated user on GET /api/v1/auth/me', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Cookie: customerCookie },
    });

    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      success: boolean;
      data: { user: Record<string, unknown> };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, 'asha@example.com');
    assert.equal('passwordHash' in body.data.user, false);
  });

  it('rejects unauthorized access without or with invalid token', async () => {
    const missingTokenRes = await fetch(`${baseUrl}/api/v1/auth/me`);
    assert.equal(missingTokenRes.status, 401);

    const invalidTokenRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: 'Bearer not-a-valid-jwt' },
    });
    assert.equal(invalidTokenRes.status, 401);
  });

  it('uses database role instead of trusting a spoofed role claim in JWT', async () => {
    const customerRecord = usersStore.find((user) => user.email === 'asha@example.com');
    assert.ok(customerRecord);

    const spoofedToken = signAccessToken({
      userId: String(customerRecord._id),
      role: 'admin',
    });

    const response = await fetch(`${baseUrl}/api/v1/users`, {
      headers: { Authorization: `Bearer ${spoofedToken}` },
    });

    assert.equal(response.status, 403);
  });

  it('enforces roleMiddleware restrictions for customer vs admin', async () => {
    const customerRes = await fetch(`${baseUrl}/api/v1/users`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(customerRes.status, 403);

    const adminRecord: FakeUserRecord = {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Admin User',
      email: 'admin@example.com',
      phoneNumber: '+919800000001',
      passwordHash: 'hashed-admin-password',
      role: 'admin',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    usersStore.push(adminRecord);

    const adminToken = signAccessToken({
      userId: String(adminRecord._id),
      role: 'admin',
    });
    adminCookie = `accessToken=${adminToken}`;

    const adminRes = await fetch(`${baseUrl}/api/v1/users`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminRes.status, 200);
    const adminBody = (await adminRes.json()) as {
      success: boolean;
      data: { items: Array<Record<string, unknown>> };
    };
    assert.equal(adminBody.success, true);
    assert.ok(adminBody.data.items.length >= 2);
    assert.equal(
      adminBody.data.items.every((item) => !('passwordHash' in item)),
      true,
    );
  });

  it('clears the accessToken cookie on logout', async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Cookie: customerCookie },
    });

    assert.equal(response.status, 200);
    const setCookieHeader = response.headers.get('set-cookie') ?? '';
    assert.match(setCookieHeader, /accessToken=;/);
    assert.match(setCookieHeader, /HttpOnly/i);
  });

  it('rejects deactivated users on GET /api/v1/auth/me', async () => {
    const customerRecord = usersStore.find((user) => user.email === 'asha@example.com');
    assert.ok(customerRecord);

    customerRecord.isActive = false;
    try {
      const response = await fetch(`${baseUrl}/api/v1/auth/me`, {
        headers: { Cookie: customerCookie },
      });
      assert.equal(response.status, 401);
    } finally {
      customerRecord.isActive = true;
    }
  });

  it('allows plumber login with registered +91 phone and 4-digit secret PIN only', async () => {
    const plumberPasswordHash = await hashPassword('BackupPlumberPass123!');
    const plumberPinHash = await hashPassword('4829');
    const customerPinHash = await hashPassword('1234');

    const now = new Date();
    usersStore.push({
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Ramesh Plumber',
      email: 'ramesh.plumber@example.com',
      phoneNumber: '+919822334455',
      passwordHash: plumberPasswordHash,
      pinHash: plumberPinHash,
      role: 'plumber',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    const customerRecord = usersStore.find((u) => u.email === 'asha@example.com');
    assert.ok(customerRecord);
    customerRecord.pinHash = customerPinHash;

    // Invalid PIN format rejected with 400.
    const badFormatRes = await fetch(`${baseUrl}/api/v1/auth/plumber-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: '+919822334455',
        secretPin: '48',
      }),
    });
    assert.equal(badFormatRes.status, 400);

    // Wrong 4-digit PIN rejected with 401.
    const wrongPinRes = await fetch(`${baseUrl}/api/v1/auth/plumber-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: '+919822334455',
        secretPin: '0000',
      }),
    });
    assert.equal(wrongPinRes.status, 401);

    // Non-plumber account blocked from plumber PIN portal with 401.
    const nonPlumberRes = await fetch(`${baseUrl}/api/v1/auth/plumber-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: customerRecord.phoneNumber,
        secretPin: '1234',
      }),
    });
    assert.equal(nonPlumberRes.status, 401);

    // Valid plumber phone + PIN succeeds and sets HttpOnly cookie without exposing pinHash.
    const okRes = await fetch(`${baseUrl}/api/v1/auth/plumber-login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: '+919822334455',
        secretPin: '4829',
      }),
    });
    assert.equal(okRes.status, 200);
    assert.match(okRes.headers.get('set-cookie') ?? '', /HttpOnly/i);
    const body = (await okRes.json()) as {
      success: boolean;
      data: { user: Record<string, unknown> };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.user.role, 'plumber');
    assert.equal('pinHash' in body.data.user, false);
    assert.equal('passwordHash' in body.data.user, false);
  });

  it('rate-limits repeated login attempts with 429', async () => {
    const limitedApp = express();
    limitedApp.use(
      '/login',
      createLoginRateLimiter({ limit: 2, windowMs: 60_000 }),
      (_req, res) => {
        res.status(200).json({ ok: true });
      },
    );

    const limitedServer = await new Promise<Server>((resolve) => {
      const s = limitedApp.listen(0, () => resolve(s));
    });

    try {
      const address = limitedServer.address();
      assert.ok(address && typeof address === 'object');
      const url = `http://127.0.0.1:${address.port}/login`;

      const first = await fetch(url, { method: 'POST' });
      const second = await fetch(url, { method: 'POST' });
      const third = await fetch(url, { method: 'POST' });

      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.equal(third.status, 429);
    } finally {
      await new Promise<void>((resolve, reject) => {
        limitedServer.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });
});
