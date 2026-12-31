import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';

import mongoose from 'mongoose';

import type { createApp as CreateAppFn } from '../../app.js';
import type { BookingModel as BookingModelRef } from '../../models/booking.model.js';
import type { OrderModel as OrderModelRef } from '../../models/order.model.js';
import type { PlumberModel as PlumberModelRef } from '../../models/plumber.model.js';
import type { ProductModel as ProductModelRef } from '../../models/product.model.js';
import type { UserModel as UserModelRef } from '../../models/user.model.js';
import type { signAccessToken as SignAccessTokenFn } from '../../utils/jwt.js';

process.env.NODE_ENV = 'test';
process.env.PORT = '4025';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/my_waterRule_bookings_test';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'bookings-unit-test-jwt-secret-key-not-prod';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';

interface FakePlumber {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  hourlyRate: number;
  isVerified: boolean;
  isAvailable: boolean;
}

interface FakeBooking {
  _id: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  plumberId: mongoose.Types.ObjectId | null;
  serviceType: string;
  description: string;
  scheduledAt: Date;
  serviceAddress: Record<string, string>;
  serviceCharge: number;
  bookingStatus: string;
  checkoutGroupId?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface FakeOrder {
  _id: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  items: Array<{
    productId: mongoose.Types.ObjectId;
    productName: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
  }>;
  totalAmount: number;
  shippingAddress: Record<string, string>;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  checkoutGroupId?: string;
  createdAt: Date;
  updatedAt: Date;
}

describe('Complete Plumber Booking Lifecycle & checkoutGroupId', () => {
  const customerAId = new mongoose.Types.ObjectId();
  const customerBId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();
  const plumberUser1 = new mongoose.Types.ObjectId();
  const plumberUser2 = new mongoose.Types.ObjectId();

  const verifiedPlumber1 = new mongoose.Types.ObjectId();
  const verifiedPlumber2 = new mongoose.Types.ObjectId();
  const unverifiedPlumber = new mongoose.Types.ObjectId();
  const unavailablePlumber = new mongoose.Types.ObjectId();
  const productId = new mongoose.Types.ObjectId();

  const plumbersStore: FakePlumber[] = [];
  const bookingsStore: FakeBooking[] = [];
  const ordersStore: FakeOrder[] = [];
  const productsStore = [
    {
      _id: productId,
      productName: 'Instant Geyser',
      price: 4500,
      stockQuantity: 5,
      isActive: true,
    },
  ];

  const address = {
    recipientName: 'Asha Patel',
    phoneNumber: '+919876543210',
    streetLine1: '10 Hill Road',
    streetLine2: '',
    city: 'Mumbai',
    state: 'MH',
    postalCode: '400050',
    country: 'IN',
  };

  const futureDateIso = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const pastDateIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  let server: Server;
  let baseUrl = '';
  let customerACookie = '';
  let customerBCookie = '';
  let adminCookie = '';
  let plumber1Cookie = '';
  let plumber2Cookie = '';
  let unassignedBookingId = '';

  let createApp: typeof CreateAppFn;
  let UserModel: typeof UserModelRef;
  let PlumberModel: typeof PlumberModelRef;
  let BookingModel: typeof BookingModelRef;
  let OrderModel: typeof OrderModelRef;
  let ProductModel: typeof ProductModelRef;
  let signAccessToken: typeof SignAccessTokenFn;

  let origUserFindById: typeof UserModel.findById;
  let origUserFind: typeof UserModel.find;
  let origPlumberFind: typeof PlumberModel.find;
  let origPlumberFindById: typeof PlumberModel.findById;
  let origPlumberFindOne: typeof PlumberModel.findOne;
  let origBookingCreate: typeof BookingModel.create;
  let origBookingFind: typeof BookingModel.find;
  let origBookingCountDocuments: typeof BookingModel.countDocuments;
  let origBookingFindById: typeof BookingModel.findById;
  let origBookingFindByIdAndUpdate: typeof BookingModel.findByIdAndUpdate;
  let origOrderCreate: typeof OrderModel.create;
  let origOrderFind: typeof OrderModel.find;
  let origOrderCountDocuments: typeof OrderModel.countDocuments;
  let origProductFindById: typeof ProductModel.findById;
  let origProductFindOneAndUpdate: typeof ProductModel.findOneAndUpdate;
  let origProductFindByIdAndUpdate: typeof ProductModel.findByIdAndUpdate;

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

  before(async () => {
    ({ createApp } = await import('../../app.js'));
    ({ UserModel } = await import('../../models/user.model.js'));
    ({ PlumberModel } = await import('../../models/plumber.model.js'));
    ({ BookingModel } = await import('../../models/booking.model.js'));
    ({ OrderModel } = await import('../../models/order.model.js'));
    ({ ProductModel } = await import('../../models/product.model.js'));
    ({ signAccessToken } = await import('../../utils/jwt.js'));

    plumbersStore.push(
      {
        _id: verifiedPlumber1,
        userId: plumberUser1,
        hourlyRate: 600,
        isVerified: true,
        isAvailable: true,
      },
      {
        _id: verifiedPlumber2,
        userId: plumberUser2,
        hourlyRate: 750,
        isVerified: true,
        isAvailable: true,
      },
      {
        _id: unverifiedPlumber,
        userId: new mongoose.Types.ObjectId(),
        hourlyRate: 400,
        isVerified: false,
        isAvailable: true,
      },
      {
        _id: unavailablePlumber,
        userId: new mongoose.Types.ObjectId(),
        hourlyRate: 500,
        isVerified: true,
        isAvailable: false,
      },
    );

    origUserFindById = UserModel.findById.bind(UserModel);
    origUserFind = UserModel.find.bind(UserModel);
    origPlumberFind = PlumberModel.find.bind(PlumberModel);
    origPlumberFindById = PlumberModel.findById.bind(PlumberModel);
    origPlumberFindOne = PlumberModel.findOne.bind(PlumberModel);
    origBookingCreate = BookingModel.create.bind(BookingModel);
    origBookingFind = BookingModel.find.bind(BookingModel);
    origBookingCountDocuments = BookingModel.countDocuments.bind(BookingModel);
    origBookingFindById = BookingModel.findById.bind(BookingModel);
    origBookingFindByIdAndUpdate = BookingModel.findByIdAndUpdate.bind(BookingModel);
    origOrderCreate = OrderModel.create.bind(OrderModel);
    origOrderFind = OrderModel.find.bind(OrderModel);
    origOrderCountDocuments = OrderModel.countDocuments.bind(OrderModel);
    origProductFindById = ProductModel.findById.bind(ProductModel);
    origProductFindOneAndUpdate = ProductModel.findOneAndUpdate.bind(ProductModel);
    origProductFindByIdAndUpdate = ProductModel.findByIdAndUpdate.bind(ProductModel);

    UserModel.findById = ((id: string) => {
      const usersById: Record<string, { fullName: string; phoneNumber: string; role: string }> = {
        [String(customerAId)]: {
          fullName: 'Customer A',
          phoneNumber: '+919876543210',
          role: 'customer',
        },
        [String(customerBId)]: {
          fullName: 'Customer B',
          phoneNumber: '+919876543211',
          role: 'customer',
        },
        [String(adminId)]: { fullName: 'Admin', phoneNumber: '+919876543212', role: 'admin' },
        [String(plumberUser1)]: {
          fullName: 'Plumber One',
          phoneNumber: '+919876543221',
          role: 'plumber',
        },
        [String(plumberUser2)]: {
          fullName: 'Plumber Two',
          phoneNumber: '+919876543222',
          role: 'plumber',
        },
      };
      const match = usersById[String(id)];
      return makeChain(
        match ? { _id: new mongoose.Types.ObjectId(id), ...match, isActive: true } : null,
      );
    }) as typeof UserModel.findById;
    UserModel.find = (() =>
      makeChain([{ _id: customerAId, fullName: 'Customer A' }])) as typeof UserModel.find;

    PlumberModel.find = ((filter: Record<string, unknown> = {}) => {
      const inList =
        typeof filter._id === 'object' && filter._id !== null && '$in' in filter._id
          ? (filter._id as { $in: unknown[] }).$in.map(String)
          : null;
      const items = inList
        ? plumbersStore.filter((p) => inList.includes(String(p._id)))
        : plumbersStore;
      return makeChain(items);
    }) as typeof PlumberModel.find;

    PlumberModel.findById = ((id: string) => {
      return makeChain(plumbersStore.find((p) => String(p._id) === String(id)) ?? null);
    }) as typeof PlumberModel.findById;

    PlumberModel.findOne = ((filter: Record<string, unknown>) => {
      return makeChain(
        plumbersStore.find((p) => String(p.userId) === String(filter.userId)) ?? null,
      );
    }) as typeof PlumberModel.findOne;

    BookingModel.create = (async (doc: Record<string, unknown>) => {
      const now = new Date();
      const record: FakeBooking = {
        _id: new mongoose.Types.ObjectId(),
        customerId: new mongoose.Types.ObjectId(String(doc.customerId)),
        plumberId: doc.plumberId ? new mongoose.Types.ObjectId(String(doc.plumberId)) : null,
        serviceType: doc.serviceType as string,
        description: doc.description as string,
        scheduledAt: new Date(doc.scheduledAt as Date),
        serviceAddress: doc.serviceAddress as Record<string, string>,
        serviceCharge: doc.serviceCharge as number,
        bookingStatus: doc.bookingStatus as string,
        checkoutGroupId: doc.checkoutGroupId as string | undefined,
        createdAt: now,
        updatedAt: now,
      };
      bookingsStore.push(record);
      return record;
    }) as unknown as typeof BookingModel.create;

    BookingModel.find = ((filter: Record<string, unknown> = {}) => {
      const items = bookingsStore.filter((b) => {
        if (filter.customerId && String(b.customerId) !== String(filter.customerId)) return false;
        if (filter.plumberId && String(b.plumberId) !== String(filter.plumberId)) return false;
        if (filter.checkoutGroupId && b.checkoutGroupId !== filter.checkoutGroupId) return false;
        if (typeof filter.bookingStatus === 'string' && b.bookingStatus !== filter.bookingStatus) {
          return false;
        }
        if (
          typeof filter.bookingStatus === 'object' &&
          filter.bookingStatus !== null &&
          '$ne' in filter.bookingStatus &&
          b.bookingStatus === (filter.bookingStatus as { $ne: string }).$ne
        ) {
          return false;
        }
        return true;
      });
      return makeChain(items);
    }) as typeof BookingModel.find;

    BookingModel.countDocuments = (async (filter: Record<string, unknown> = {}) => {
      return bookingsStore.filter((b) => {
        if (filter.customerId && String(b.customerId) !== String(filter.customerId)) return false;
        if (filter.plumberId && String(b.plumberId) !== String(filter.plumberId)) return false;
        if (filter.checkoutGroupId && b.checkoutGroupId !== filter.checkoutGroupId) return false;
        return true;
      }).length;
    }) as unknown as typeof BookingModel.countDocuments;

    BookingModel.findById = ((id: string) => {
      return makeChain(bookingsStore.find((b) => String(b._id) === String(id)) ?? null);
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

    ProductModel.findById = ((id: string) => {
      return makeChain(productsStore.find((p) => String(p._id) === String(id)) ?? null);
    }) as typeof ProductModel.findById;

    ProductModel.findOneAndUpdate = (async (
      filter: { _id: string; stockQuantity?: { $gte?: number } },
      update: { $inc?: { stockQuantity?: number } },
    ) => {
      const target = productsStore.find((p) => String(p._id) === String(filter._id));
      if (!target || target.stockQuantity < (filter.stockQuantity?.$gte ?? 0)) return null;
      target.stockQuantity += update.$inc?.stockQuantity ?? 0;
      return target;
    }) as unknown as typeof ProductModel.findOneAndUpdate;

    ProductModel.findByIdAndUpdate = (async (
      id: string,
      update: { $inc?: { stockQuantity?: number } },
    ) => {
      const target = productsStore.find((p) => String(p._id) === String(id));
      if (!target) return null;
      target.stockQuantity += update.$inc?.stockQuantity ?? 0;
      return target;
    }) as unknown as typeof ProductModel.findByIdAndUpdate;

    OrderModel.create = (async (doc: Record<string, unknown>) => {
      const now = new Date();
      const record: FakeOrder = {
        _id: new mongoose.Types.ObjectId(),
        customerId: new mongoose.Types.ObjectId(String(doc.customerId)),
        items: doc.items as FakeOrder['items'],
        totalAmount: doc.totalAmount as number,
        shippingAddress: doc.shippingAddress as Record<string, string>,
        paymentMethod: doc.paymentMethod as string,
        paymentStatus: doc.paymentStatus as string,
        orderStatus: doc.orderStatus as string,
        checkoutGroupId: doc.checkoutGroupId as string | undefined,
        createdAt: now,
        updatedAt: now,
      };
      ordersStore.push(record);
      return record;
    }) as unknown as typeof OrderModel.create;

    OrderModel.find = ((filter: Record<string, unknown> = {}) => {
      const items = ordersStore.filter((o) =>
        filter.checkoutGroupId ? o.checkoutGroupId === filter.checkoutGroupId : true,
      );
      return makeChain(items);
    }) as typeof OrderModel.find;

    OrderModel.countDocuments = (async (filter: Record<string, unknown> = {}) => {
      return ordersStore.filter((o) =>
        filter.checkoutGroupId ? o.checkoutGroupId === filter.checkoutGroupId : true,
      ).length;
    }) as unknown as typeof OrderModel.countDocuments;

    customerACookie = `accessToken=${signAccessToken({ userId: String(customerAId), role: 'customer' })}`;
    customerBCookie = `accessToken=${signAccessToken({ userId: String(customerBId), role: 'customer' })}`;
    adminCookie = `accessToken=${signAccessToken({ userId: String(adminId), role: 'admin' })}`;
    plumber1Cookie = `accessToken=${signAccessToken({ userId: String(plumberUser1), role: 'plumber' })}`;
    plumber2Cookie = `accessToken=${signAccessToken({ userId: String(plumberUser2), role: 'plumber' })}`;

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
    UserModel.findById = origUserFindById;
    UserModel.find = origUserFind;
    PlumberModel.find = origPlumberFind;
    PlumberModel.findById = origPlumberFindById;
    PlumberModel.findOne = origPlumberFindOne;
    BookingModel.create = origBookingCreate;
    BookingModel.find = origBookingFind;
    BookingModel.countDocuments = origBookingCountDocuments;
    BookingModel.findById = origBookingFindById;
    BookingModel.findByIdAndUpdate = origBookingFindByIdAndUpdate;
    OrderModel.create = origOrderCreate;
    OrderModel.find = origOrderFind;
    OrderModel.countDocuments = origOrderCountDocuments;
    ProductModel.findById = origProductFindById;
    ProductModel.findOneAndUpdate = origProductFindOneAndUpdate;
    ProductModel.findByIdAndUpdate = origProductFindByIdAndUpdate;

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('rejects unauthenticated bookings, past dates, unverified plumbers, and unavailable plumbers', async () => {
    const unauth = await fetch(`${baseUrl}/api/v1/bookings`, { method: 'POST' });
    assert.equal(unauth.status, 401);

    const pastRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        serviceType: 'leakRepair',
        description: 'Past schedule attempt',
        scheduledAt: pastDateIso,
        serviceAddress: address,
      }),
    });
    assert.equal(pastRes.status, 400);

    const unverifiedRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        plumberId: String(unverifiedPlumber),
        serviceType: 'leakRepair',
        description: 'Try unverified plumber',
        scheduledAt: futureDateIso,
        serviceAddress: address,
      }),
    });
    assert.equal(unverifiedRes.status, 400);

    const unavailableRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        plumberId: String(unavailablePlumber),
        serviceType: 'leakRepair',
        description: 'Try unavailable plumber',
        scheduledAt: futureDateIso,
        serviceAddress: address,
      }),
    });
    assert.equal(unavailableRes.status, 409);

    // Plumbers cannot create bookings (including booking themselves).
    const selfBookRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: plumber1Cookie },
      body: JSON.stringify({
        plumberId: String(verifiedPlumber1),
        serviceType: 'leakRepair',
        description: 'Plumber trying to book self',
        scheduledAt: futureDateIso,
        serviceAddress: address,
      }),
    });
    assert.equal(selfBookRes.status, 403);
  });

  it('supports unassigned booking creation, admin assignment, reassignment, and ownership enforcement', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        serviceType: 'bathroomFitting',
        description: 'Full basin mixer installation requested',
        scheduledAt: futureDateIso,
        serviceAddress: address,
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = (await createRes.json()) as {
      data: { id: string; plumberId: string | null; bookingStatus: string; serviceCharge: number };
    };
    assert.equal(createdBody.data.plumberId, null);
    assert.equal(createdBody.data.bookingStatus, 'pending');
    unassignedBookingId = createdBody.data.id;

    // Customer cannot assign plumber.
    const customerAssign = await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({ plumberId: String(verifiedPlumber1) }),
    });
    assert.equal(customerAssign.status, 403);

    // Admin assigns plumber 1 with explicit payout & customer project price.
    const assign1 = await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        plumberId: String(verifiedPlumber1),
        serviceCharge: 1500,
        plumberPayout: 900,
      }),
    });
    assert.equal(assign1.status, 200);
    const assign1Body = (await assign1.json()) as {
      data: {
        plumberId: string;
        bookingStatus: string;
        serviceCharge: number;
        plumberPayout: number;
      };
    };
    assert.equal(assign1Body.data.plumberId, String(verifiedPlumber1));
    assert.equal(assign1Body.data.bookingStatus, 'assigned');
    assert.equal(assign1Body.data.serviceCharge, 1500);
    assert.equal(assign1Body.data.plumberPayout, 900);

    // STRICT PRIVACY CHECK: Plumber 1 sees ONLY `plumberPayout` (900), NEVER `serviceCharge` (1500)!
    const plumberView = await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}`, {
      headers: { Cookie: plumber1Cookie },
    });
    assert.equal(plumberView.status, 200);
    const plumberViewBody = (await plumberView.json()) as {
      data: Record<string, unknown>;
    };
    assert.equal(plumberViewBody.data.plumberPayout, 900);
    assert.equal('serviceCharge' in plumberViewBody.data, false);

    // STRICT PRIVACY CHECK: Customer sees `serviceCharge` (1500) + approved plumber phone, NEVER `plumberPayout`!
    const customerView = await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}`, {
      headers: { Cookie: customerACookie },
    });
    assert.equal(customerView.status, 200);
    const customerViewBody = (await customerView.json()) as {
      data: Record<string, unknown>;
    };
    assert.equal(customerViewBody.data.serviceCharge, 1500);
    assert.equal(customerViewBody.data.plumberPhone, '+919876543221');
    assert.equal('plumberPayout' in customerViewBody.data, false);

    // Admin reassigns to plumber 2 with updated payout.
    const reassign = await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ plumberId: String(verifiedPlumber2), plumberPayout: 1000 }),
    });
    assert.equal(reassign.status, 200);
    const reassignBody = (await reassign.json()) as {
      data: { plumberId: string; serviceCharge: number; plumberPayout: number };
    };
    assert.equal(reassignBody.data.plumberId, String(verifiedPlumber2));
    assert.equal(reassignBody.data.serviceCharge, 1500);
    assert.equal(reassignBody.data.plumberPayout, 1000);

    // Plumber 1 and unrelated Customer B are denied access.
    assert.equal(
      (
        await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}`, {
          headers: { Cookie: plumber1Cookie },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}`, {
          headers: { Cookie: customerBCookie },
        })
      ).status,
      403,
    );

    // Plumber 2 accepts, starts, and completes the booking.
    for (const status of ['confirmed', 'inProgress', 'completed']) {
      const res = await fetch(`${baseUrl}/api/v1/bookings/${unassignedBookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: plumber2Cookie },
        body: JSON.stringify({ bookingStatus: status }),
      });
      assert.equal(res.status, 200);
    }
  });

  it('links separate order and booking documents via checkoutGroupId', async () => {
    const groupId = 'chk_unified_test_001';

    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [{ productId: String(productId), quantity: 1 }],
        shippingAddress: address,
        paymentMethod: 'cashOnDelivery',
        checkoutGroupId: groupId,
      }),
    });
    assert.equal(orderRes.status, 201);

    const bookingRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        plumberId: String(verifiedPlumber1),
        serviceType: 'waterHeaterService',
        description: 'Install newly purchased Instant Geyser',
        scheduledAt: futureDateIso,
        serviceAddress: address,
        checkoutGroupId: groupId,
      }),
    });
    assert.equal(bookingRes.status, 201);

    const linkedOrders = await fetch(`${baseUrl}/api/v1/orders?checkoutGroupId=${groupId}`, {
      headers: { Cookie: adminCookie },
    });
    const linkedBookings = await fetch(`${baseUrl}/api/v1/bookings?checkoutGroupId=${groupId}`, {
      headers: { Cookie: adminCookie },
    });

    const ordersBody = (await linkedOrders.json()) as {
      data: { items: Array<{ id: string; checkoutGroupId?: string }> };
    };
    const bookingsBody = (await linkedBookings.json()) as {
      data: { items: Array<{ id: string; checkoutGroupId?: string; serviceCharge: number }> };
    };

    assert.equal(ordersBody.data.items.length, 1);
    assert.equal(bookingsBody.data.items.length, 1);
    assert.notEqual(ordersBody.data.items[0]?.id, bookingsBody.data.items[0]?.id);
    assert.equal(bookingsBody.data.items[0]?.serviceCharge, 600);

    // Before Admin approves & shares, plumber must NOT see the pending booking,
    // and customer must NOT see the plumber's phone number yet.
    const pendingBookingId = bookingsBody.data.items[0]?.id ?? '';
    const plumberPendingView = await fetch(`${baseUrl}/api/v1/bookings/${pendingBookingId}`, {
      headers: { Cookie: plumber1Cookie },
    });
    assert.equal(plumberPendingView.status, 403);

    const customerPendingView = await fetch(`${baseUrl}/api/v1/bookings/${pendingBookingId}`, {
      headers: { Cookie: customerACookie },
    });
    assert.equal(customerPendingView.status, 200);
    const customerPendingBody = (await customerPendingView.json()) as {
      data: Record<string, unknown>;
    };
    assert.equal('plumberPhone' in customerPendingBody.data, false);
  });
});
