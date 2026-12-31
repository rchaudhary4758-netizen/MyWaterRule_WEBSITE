import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';

import mongoose from 'mongoose';

import type { createApp as CreateAppFn } from '../../app.js';
import type { BookingModel as BookingModelRef } from '../../models/booking.model.js';
import type { PlumberModel as PlumberModelRef } from '../../models/plumber.model.js';
import type { UserModel as UserModelRef } from '../../models/user.model.js';
import type { signAccessToken as SignAccessTokenFn } from '../../utils/jwt.js';

process.env.NODE_ENV = 'test';
process.env.PORT = '4023';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/my_waterRule_plumber_test';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'plumber-unit-test-jwt-secret-key-not-prod';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';

interface FakePlumber {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  experienceYears: number;
  specializations: string[];
  bio: string;
  serviceAreas: string[];
  hourlyRate: number;
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
  isVerified: boolean;
  isMaster?: boolean;
  profileImageUrl?: string;
}

interface FakeBooking {
  _id: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  plumberId: mongoose.Types.ObjectId;
  serviceType: string;
  description: string;
  scheduledAt: Date;
  serviceAddress: {
    recipientName: string;
    phoneNumber: string;
    streetLine1: string;
    streetLine2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  serviceCharge: number;
  bookingStatus: string;
  createdAt: Date;
  updatedAt: Date;
}

describe('Plumber Portal RBAC & Ownership Security', () => {
  const plumberUserA = new mongoose.Types.ObjectId();
  const plumberUserB = new mongoose.Types.ObjectId();
  const customerUser = new mongoose.Types.ObjectId();
  const adminUser = new mongoose.Types.ObjectId();

  const plumbersStore: FakePlumber[] = [];
  const bookingsStore: FakeBooking[] = [];

  let plumberAId: mongoose.Types.ObjectId;
  let plumberBId: mongoose.Types.ObjectId;
  let bookingForAId: mongoose.Types.ObjectId;
  let bookingForBId: mongoose.Types.ObjectId;

  let server: Server;
  let baseUrl = '';
  let plumberACookie = '';
  let customerCookie = '';
  let adminCookie = '';

  let createApp: typeof CreateAppFn;
  let UserModel: typeof UserModelRef;
  let PlumberModel: typeof PlumberModelRef;
  let BookingModel: typeof BookingModelRef;
  let signAccessToken: typeof SignAccessTokenFn;

  let originalUserFindById: typeof UserModel.findById;
  let originalUserFind: typeof UserModel.find;
  let originalPlumberFind: typeof PlumberModel.find;
  let originalPlumberCountDocuments: typeof PlumberModel.countDocuments;
  let originalPlumberFindOne: typeof PlumberModel.findOne;
  let originalPlumberCreate: typeof PlumberModel.create;
  let originalPlumberFindOneAndUpdate: typeof PlumberModel.findOneAndUpdate;
  let originalPlumberFindByIdAndUpdate: typeof PlumberModel.findByIdAndUpdate;
  let originalBookingFind: typeof BookingModel.find;
  let originalBookingCountDocuments: typeof BookingModel.countDocuments;
  let originalBookingFindById: typeof BookingModel.findById;
  let originalBookingFindByIdAndUpdate: typeof BookingModel.findByIdAndUpdate;

  function makeChain<T>(value: T) {
    return {
      select: async () => value,
      sort: () => makeChain(value),
      skip: () => makeChain(value),
      limit: async () => value,
      then: (resolve: (v: T) => unknown, reject: (r: unknown) => unknown) =>
        Promise.resolve(value).then(resolve, reject),
    };
  }

  function matchesBookingFilter(booking: FakeBooking, filter: Record<string, unknown>): boolean {
    if (filter.plumberId && String(booking.plumberId) !== String(filter.plumberId)) return false;
    if (filter.customerId && String(booking.customerId) !== String(filter.customerId)) return false;
    if (filter.bookingStatus) {
      if (typeof filter.bookingStatus === 'string') {
        if (booking.bookingStatus !== filter.bookingStatus) return false;
      } else if (typeof filter.bookingStatus === 'object' && filter.bookingStatus !== null) {
        if ('$in' in filter.bookingStatus) {
          const list = (filter.bookingStatus as { $in: string[] }).$in;
          if (!list.includes(booking.bookingStatus)) return false;
        }
        if (
          '$ne' in filter.bookingStatus &&
          booking.bookingStatus === (filter.bookingStatus as { $ne: string }).$ne
        ) {
          return false;
        }
      }
    }
    return true;
  }

  before(async () => {
    ({ createApp } = await import('../../app.js'));
    ({ UserModel } = await import('../../models/user.model.js'));
    ({ PlumberModel } = await import('../../models/plumber.model.js'));
    ({ BookingModel } = await import('../../models/booking.model.js'));
    ({ signAccessToken } = await import('../../utils/jwt.js'));

    plumberBId = new mongoose.Types.ObjectId();
    plumbersStore.push({
      _id: plumberBId,
      userId: plumberUserB,
      experienceYears: 8,
      specializations: ['drainCleaning'],
      bio: 'Other plumber',
      serviceAreas: ['Pune'],
      hourlyRate: 700,
      averageRating: 4.5,
      totalReviews: 12,
      isAvailable: true,
      isVerified: true,
    });

    originalUserFindById = UserModel.findById.bind(UserModel);
    originalUserFind = UserModel.find.bind(UserModel);
    originalPlumberFind = PlumberModel.find.bind(PlumberModel);
    originalPlumberCountDocuments = PlumberModel.countDocuments.bind(PlumberModel);
    originalPlumberFindOne = PlumberModel.findOne.bind(PlumberModel);
    originalPlumberCreate = PlumberModel.create.bind(PlumberModel);
    originalPlumberFindOneAndUpdate = PlumberModel.findOneAndUpdate.bind(PlumberModel);
    originalPlumberFindByIdAndUpdate = PlumberModel.findByIdAndUpdate.bind(PlumberModel);
    originalBookingFind = BookingModel.find.bind(BookingModel);
    originalBookingCountDocuments = BookingModel.countDocuments.bind(BookingModel);
    originalBookingFindById = BookingModel.findById.bind(BookingModel);
    originalBookingFindByIdAndUpdate = BookingModel.findByIdAndUpdate.bind(BookingModel);

    UserModel.findById = ((id: string) => {
      if (String(id) === String(plumberUserA)) {
        return makeChain({
          _id: plumberUserA,
          fullName: 'Plumber A',
          role: 'plumber',
          isActive: true,
        });
      }
      if (String(id) === String(plumberUserB)) {
        return makeChain({
          _id: plumberUserB,
          fullName: 'Plumber B',
          role: 'plumber',
          isActive: true,
        });
      }
      if (String(id) === String(customerUser)) {
        return makeChain({
          _id: customerUser,
          fullName: 'Customer',
          role: 'customer',
          isActive: true,
        });
      }
      if (String(id) === String(adminUser)) {
        return makeChain({
          _id: adminUser,
          fullName: 'Admin',
          role: 'admin',
          isActive: true,
        });
      }
      return makeChain(null);
    }) as typeof UserModel.findById;

    UserModel.find = (() =>
      makeChain([
        { _id: plumberUserA, fullName: 'Plumber A' },
        { _id: plumberUserB, fullName: 'Plumber B' },
      ])) as typeof UserModel.find;

    const matchesPlumber = (p: FakePlumber, filter: Record<string, unknown>) => {
      if (filter.isVerified !== undefined && p.isVerified !== filter.isVerified) return false;
      if (filter.isMaster === true && !p.isMaster) return false;
      if (
        typeof filter.isMaster === 'object' &&
        filter.isMaster !== null &&
        '$ne' in filter.isMaster &&
        Boolean(p.isMaster) === true
      ) {
        return false;
      }
      return true;
    };

    PlumberModel.find = ((filter: Record<string, unknown> = {}) =>
      makeChain(
        plumbersStore.filter((p) => matchesPlumber(p, filter)),
      )) as typeof PlumberModel.find;
    PlumberModel.countDocuments = (async (filter: Record<string, unknown> = {}) =>
      plumbersStore.filter((p) => matchesPlumber(p, filter))
        .length) as unknown as typeof PlumberModel.countDocuments;

    PlumberModel.findOne = ((filter: Record<string, unknown>) => {
      const match = plumbersStore.find((p) => String(p.userId) === String(filter.userId)) ?? null;
      return makeChain(match);
    }) as typeof PlumberModel.findOne;

    PlumberModel.create = (async (doc: Record<string, unknown>) => {
      const record: FakePlumber = {
        _id: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId(String(doc.userId)),
        experienceYears: doc.experienceYears as number,
        specializations: (doc.specializations as string[]) ?? [],
        bio: (doc.bio as string) ?? '',
        serviceAreas: (doc.serviceAreas as string[]) ?? [],
        hourlyRate: doc.hourlyRate as number,
        averageRating: 0,
        totalReviews: 0,
        isAvailable: doc.isAvailable as boolean,
        isVerified: false,
      };
      plumbersStore.push(record);
      return record;
    }) as unknown as typeof PlumberModel.create;

    PlumberModel.findOneAndUpdate = (async (
      filter: Record<string, unknown>,
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = plumbersStore.find((p) => String(p.userId) === String(filter.userId));
      if (!target) return null;
      Object.assign(target, update.$set ?? {});
      return target;
    }) as unknown as typeof PlumberModel.findOneAndUpdate;

    PlumberModel.findByIdAndUpdate = (async (
      id: string,
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = plumbersStore.find((p) => String(p._id) === String(id));
      if (!target) return null;
      Object.assign(target, update.$set ?? {});
      return target;
    }) as unknown as typeof PlumberModel.findByIdAndUpdate;

    BookingModel.find = ((filter: Record<string, unknown> = {}) => {
      const items = bookingsStore.filter((b) => matchesBookingFilter(b, filter));
      return makeChain(items);
    }) as typeof BookingModel.find;

    BookingModel.countDocuments = (async (filter: Record<string, unknown> = {}) => {
      return bookingsStore.filter((b) => matchesBookingFilter(b, filter)).length;
    }) as unknown as typeof BookingModel.countDocuments;

    BookingModel.findById = ((id: string) => {
      const match = bookingsStore.find((b) => String(b._id) === String(id)) ?? null;
      return makeChain(match);
    }) as typeof BookingModel.findById;

    BookingModel.findByIdAndUpdate = (async (
      id: string,
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = bookingsStore.find((b) => String(b._id) === String(id));
      if (!target) return null;
      Object.assign(target, update.$set ?? {}, { updatedAt: new Date() });
      return target;
    }) as unknown as typeof BookingModel.findByIdAndUpdate;

    plumberACookie = `accessToken=${signAccessToken({ userId: String(plumberUserA), role: 'plumber' })}`;
    customerCookie = `accessToken=${signAccessToken({ userId: String(customerUser), role: 'customer' })}`;
    adminCookie = `accessToken=${signAccessToken({ userId: String(adminUser), role: 'admin' })}`;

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
    UserModel.findById = originalUserFindById;
    UserModel.find = originalUserFind;
    PlumberModel.find = originalPlumberFind;
    PlumberModel.countDocuments = originalPlumberCountDocuments;
    PlumberModel.findOne = originalPlumberFindOne;
    PlumberModel.create = originalPlumberCreate;
    PlumberModel.findOneAndUpdate = originalPlumberFindOneAndUpdate;
    PlumberModel.findByIdAndUpdate = originalPlumberFindByIdAndUpdate;
    BookingModel.find = originalBookingFind;
    BookingModel.countDocuments = originalBookingCountDocuments;
    BookingModel.findById = originalBookingFindById;
    BookingModel.findByIdAndUpdate = originalBookingFindByIdAndUpdate;

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('blocks customers and unauthenticated users from plumber-only endpoints', async () => {
    const unauth = await fetch(`${baseUrl}/api/v1/plumbers/me/dashboard`);
    assert.equal(unauth.status, 401);

    const customer = await fetch(`${baseUrl}/api/v1/plumbers/me/dashboard`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(customer.status, 403);
  });

  it('creates plumber profile tied to authenticated user and blocks spoofing privileged fields', async () => {
    const spoofRes = await fetch(`${baseUrl}/api/v1/plumbers/me`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({
        experienceYears: 5,
        hourlyRate: 500,
        isVerified: true,
        userId: String(plumberUserB),
      }),
    });
    assert.equal(spoofRes.status, 400);

    const createWithRateRes = await fetch(`${baseUrl}/api/v1/plumbers/me`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({
        experienceYears: 5,
        hourlyRate: 9999,
      }),
    });
    assert.equal(createWithRateRes.status, 400);

    const createRes = await fetch(`${baseUrl}/api/v1/plumbers/me`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({
        experienceYears: 5,
        specializations: ['leakRepair'],
        bio: 'Experienced residential plumber.',
        serviceAreas: ['Mumbai'],
        isAvailable: true,
      }),
    });
    assert.equal(createRes.status, 201);
    const body = (await createRes.json()) as {
      data: { id: string; userId: string; isVerified: boolean; hourlyRate: number };
    };
    assert.equal(body.data.userId, String(plumberUserA));
    assert.equal(body.data.isVerified, false);
    assert.equal(body.data.hourlyRate, 0);
    plumberAId = new mongoose.Types.ObjectId(body.data.id);

    // Seed two bookings in memory test fixture: one for Plumber A, one for Plumber B.
    const addr = {
      recipientName: 'Home Owner',
      phoneNumber: '+919876543210',
      streetLine1: '10 Lake Road',
      streetLine2: '',
      city: 'Mumbai',
      state: 'MH',
      postalCode: '400001',
      country: 'IN',
    };
    const now = new Date();
    bookingForAId = new mongoose.Types.ObjectId();
    bookingForBId = new mongoose.Types.ObjectId();
    bookingsStore.push(
      {
        _id: bookingForAId,
        customerId: customerUser,
        plumberId: plumberAId,
        serviceType: 'leakRepair',
        description: 'Sink pipe leak',
        scheduledAt: now,
        serviceAddress: addr,
        serviceCharge: 550,
        bookingStatus: 'assigned',
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: bookingForBId,
        customerId: customerUser,
        plumberId: plumberBId,
        serviceType: 'drainCleaning',
        description: 'Private booking for Plumber B',
        scheduledAt: now,
        serviceAddress: addr,
        serviceCharge: 700,
        bookingStatus: 'assigned',
        createdAt: now,
        updatedAt: now,
      },
    );
  });

  it('scopes bookings strictly to the authenticated plumber and blocks cross-plumber access', async () => {
    const listRes = await fetch(`${baseUrl}/api/v1/bookings?plumberId=${String(plumberBId)}`, {
      headers: { Cookie: plumberACookie },
    });
    assert.equal(listRes.status, 200);
    const listBody = (await listRes.json()) as { data: { items: Array<{ id: string }> } };
    assert.equal(listBody.data.items.length, 1);
    assert.equal(listBody.data.items[0]?.id, String(bookingForAId));

    const viewOtherRes = await fetch(`${baseUrl}/api/v1/bookings/${String(bookingForBId)}`, {
      headers: { Cookie: plumberACookie },
    });
    assert.equal(viewOtherRes.status, 403);

    const updateOtherRes = await fetch(
      `${baseUrl}/api/v1/bookings/${String(bookingForBId)}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
        body: JSON.stringify({ bookingStatus: 'confirmed' }),
      },
    );
    assert.equal(updateOtherRes.status, 403);
  });

  it('enforces valid booking status transitions and updates plumber dashboard counts', async () => {
    const acceptRes = await fetch(`${baseUrl}/api/v1/bookings/${String(bookingForAId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ bookingStatus: 'confirmed' }),
    });
    assert.equal(acceptRes.status, 200);

    const startRes = await fetch(`${baseUrl}/api/v1/bookings/${String(bookingForAId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ bookingStatus: 'inProgress' }),
    });
    assert.equal(startRes.status, 200);

    const completeRes = await fetch(`${baseUrl}/api/v1/bookings/${String(bookingForAId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ bookingStatus: 'completed' }),
    });
    assert.equal(completeRes.status, 200);

    // Completed booking cannot revert back to pending.
    const invalidRes = await fetch(`${baseUrl}/api/v1/bookings/${String(bookingForAId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ bookingStatus: 'pending' }),
    });
    assert.equal(invalidRes.status, 400);

    const dashRes = await fetch(`${baseUrl}/api/v1/plumbers/me/dashboard`, {
      headers: { Cookie: plumberACookie },
    });
    assert.equal(dashRes.status, 200);
    const dashBody = (await dashRes.json()) as {
      data: { pendingBookings: number; completedServices: number };
    };
    assert.equal(dashBody.data.pendingBookings, 0);
    assert.equal(dashBody.data.completedServices, 1);
  });

  it('restricts Master Plumbers to authenticated users and hides them from public listing', async () => {
    const masterId = new mongoose.Types.ObjectId();
    plumbersStore.push({
      _id: masterId,
      userId: new mongoose.Types.ObjectId(),
      profileImageUrl: 'https://example.com/master-plumber.jpg',
      experienceYears: 14,
      specializations: ['pipeInstallation'],
      bio: 'Senior company master plumber',
      serviceAreas: ['Mumbai'],
      hourlyRate: 1200,
      averageRating: 4.9,
      totalReviews: 40,
      isAvailable: true,
      isVerified: true,
      isMaster: true,
    });

    // Public guest cannot access /masters
    const guestMasters = await fetch(`${baseUrl}/api/v1/plumbers/masters`);
    assert.equal(guestMasters.status, 401);

    // Public listing does NOT leak master plumbers
    const publicList = await fetch(`${baseUrl}/api/v1/plumbers`);
    assert.equal(publicList.status, 200);
    const publicBody = (await publicList.json()) as {
      data: { items: Array<{ id: string; isMaster?: boolean }> };
    };
    assert.equal(
      publicBody.data.items.some((item) => item.id === String(masterId)),
      false,
    );

    // Authenticated customer CAN view Master Plumbers with photo URL & fee
    const authMasters = await fetch(`${baseUrl}/api/v1/plumbers/masters`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(authMasters.status, 200);
    const authMastersBody = (await authMasters.json()) as {
      data: { items: Array<{ id: string; profileImageUrl?: string; isMaster?: boolean }> };
    };
    assert.equal(authMastersBody.data.items.length, 1);
    assert.equal(authMastersBody.data.items[0]?.id, String(masterId));
    assert.equal(
      authMastersBody.data.items[0]?.profileImageUrl,
      'https://example.com/master-plumber.jpg',
    );
    assert.equal(authMastersBody.data.items[0]?.isMaster, true);

    // Plumber cannot spoof `isMaster: true` on self-update
    const spoofMaster = await fetch(`${baseUrl}/api/v1/plumbers/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ isMaster: true }),
    });
    assert.equal(spoofMaster.status, 400);

    // Plumber cannot change their own `hourlyRate` on `/me` or `/:plumberId`
    const spoofRateMe = await fetch(`${baseUrl}/api/v1/plumbers/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ hourlyRate: 9999 }),
    });
    assert.equal(spoofRateMe.status, 400);

    const spoofRateById = await fetch(`${baseUrl}/api/v1/plumbers/${String(plumberAId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: plumberACookie },
      body: JSON.stringify({ hourlyRate: 9999 }),
    });
    assert.equal(spoofRateById.status, 400);

    // Only Admin can update `hourlyRate` via `/admin/:plumberId`
    const adminRateRes = await fetch(`${baseUrl}/api/v1/plumbers/admin/${String(plumberAId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ hourlyRate: 650 }),
    });
    assert.equal(adminRateRes.status, 200);
    const adminRateBody = (await adminRateRes.json()) as { data: { hourlyRate: number } };
    assert.equal(adminRateBody.data.hourlyRate, 650);
  });
});
