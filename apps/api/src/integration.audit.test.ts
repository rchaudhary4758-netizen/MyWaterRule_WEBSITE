import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';

import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import type { createApp as CreateAppFn } from './app.js';
import type { BookingModel as BookingModelRef } from './models/booking.model.js';
import type { OrderModel as OrderModelRef } from './models/order.model.js';
import type { PlumberModel as PlumberModelRef } from './models/plumber.model.js';
import type { ProductModel as ProductModelRef } from './models/product.model.js';
import type { UserModel as UserModelRef } from './models/user.model.js';

process.env.NODE_ENV = 'test';
process.env.PORT = '4026';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/my_waterRule_audit';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'integration-audit-jwt-secret-key-not-prod';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';

interface StoreUser {
  _id: mongoose.Types.ObjectId;
  fullName: string;
  email: string;
  phoneNumber: string;
  passwordHash: string;
  role: 'customer' | 'admin' | 'plumber';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StoreProduct {
  _id: mongoose.Types.ObjectId;
  productName: string;
  slug: string;
  description: string;
  category: string;
  brand: string;
  price: number;
  stockQuantity: number;
  images: string[];
  averageRating: number;
  totalReviews: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface StorePlumber {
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
}

interface StoreOrder {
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

interface StoreBooking {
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

describe('End-to-End Integration Audit (Workflows & Security)', () => {
  const users: StoreUser[] = [];
  const products: StoreProduct[] = [];
  const plumbers: StorePlumber[] = [];
  const orders: StoreOrder[] = [];
  const bookings: StoreBooking[] = [];

  const address = {
    recipientName: 'Audit Customer',
    phoneNumber: '+919876543210',
    streetLine1: '100 Test Road',
    streetLine2: '',
    city: 'Mumbai',
    state: 'MH',
    postalCode: '400001',
    country: 'IN',
  };
  const futureIso = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

  let server: Server;
  let baseUrl = '';
  let adminCookie = '';
  let customerCookie = '';
  let otherCustomerCookie = '';
  let plumberCookie = '';
  let otherPlumberCookie = '';
  let createdProductId = '';
  let createdOrderId = '';
  let createdBookingId = '';
  let verifiedPlumberId = '';

  let createApp: typeof CreateAppFn;
  let UserModel: typeof UserModelRef;
  let ProductModel: typeof ProductModelRef;
  let PlumberModel: typeof PlumberModelRef;
  let OrderModel: typeof OrderModelRef;
  let BookingModel: typeof BookingModelRef;

  const originals: Array<() => void> = [];

  function chain<T>(val: T) {
    return {
      select: async () => val,
      sort: () => chain(val),
      skip: () => chain(val),
      limit: async () => val,
      then: (res: (v: T) => unknown, rej: (e: unknown) => unknown) =>
        Promise.resolve(val).then(res, rej),
    };
  }

  function extractCookie(res: Response): string {
    const raw = res.headers.get('set-cookie');
    assert.ok(raw, 'Expected Set-Cookie header');
    const [pair] = raw.split(';');
    assert.ok(pair);
    return pair;
  }

  before(async () => {
    ({ createApp } = await import('./app.js'));
    ({ UserModel } = await import('./models/user.model.js'));
    ({ ProductModel } = await import('./models/product.model.js'));
    ({ PlumberModel } = await import('./models/plumber.model.js'));
    ({ OrderModel } = await import('./models/order.model.js'));
    ({ BookingModel } = await import('./models/booking.model.js'));

    const hash = await bcrypt.hash('AuditPass123!', 10);
    const now = new Date();

    const adminUser: StoreUser = {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Admin One',
      email: 'admin@audit.test',
      phoneNumber: '+919000000001',
      passwordHash: hash,
      role: 'admin',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const customerUser: StoreUser = {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Customer One',
      email: 'customer@audit.test',
      phoneNumber: '+919000000002',
      passwordHash: hash,
      role: 'customer',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const otherCustomer: StoreUser = {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Customer Two',
      email: 'other@audit.test',
      phoneNumber: '+919000000003',
      passwordHash: hash,
      role: 'customer',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const plumberUser1: StoreUser = {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Plumber One',
      email: 'plumber1@audit.test',
      phoneNumber: '+919000000004',
      passwordHash: hash,
      role: 'plumber',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const plumberUser2: StoreUser = {
      _id: new mongoose.Types.ObjectId(),
      fullName: 'Plumber Two',
      email: 'plumber2@audit.test',
      phoneNumber: '+919000000005',
      passwordHash: hash,
      role: 'plumber',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    users.push(adminUser, customerUser, otherCustomer, plumberUser1, plumberUser2);

    const p1Id = new mongoose.Types.ObjectId();
    verifiedPlumberId = String(p1Id);
    plumbers.push(
      {
        _id: p1Id,
        userId: plumberUser1._id,
        experienceYears: 6,
        specializations: ['leakRepair', 'pipeInstallation'],
        bio: 'Verified specialist',
        serviceAreas: ['Mumbai'],
        hourlyRate: 500,
        averageRating: 4.8,
        totalReviews: 10,
        isAvailable: true,
        isVerified: true,
      },
      {
        _id: new mongoose.Types.ObjectId(),
        userId: plumberUser2._id,
        experienceYears: 3,
        specializations: ['drainCleaning'],
        bio: 'Unverified draft profile',
        serviceAreas: ['Pune'],
        hourlyRate: 400,
        averageRating: 0,
        totalReviews: 0,
        isAvailable: true,
        isVerified: false,
      },
    );

    const save = <T extends object, K extends keyof T>(obj: T, key: K) => {
      const orig = obj[key];
      originals.push(() => {
        obj[key] = orig;
      });
    };

    save(UserModel, 'findOne');
    save(UserModel, 'findById');
    save(UserModel, 'find');
    save(UserModel, 'countDocuments');
    save(ProductModel, 'find');
    save(ProductModel, 'findOne');
    save(ProductModel, 'findById');
    save(ProductModel, 'create');
    save(ProductModel, 'findOneAndUpdate');
    save(ProductModel, 'findByIdAndUpdate');
    save(ProductModel, 'countDocuments');
    save(ProductModel, 'aggregate');
    save(PlumberModel, 'find');
    save(PlumberModel, 'findOne');
    save(PlumberModel, 'findById');
    save(PlumberModel, 'countDocuments');
    save(OrderModel, 'create');
    save(OrderModel, 'find');
    save(OrderModel, 'findById');
    save(OrderModel, 'countDocuments');
    save(BookingModel, 'create');
    save(BookingModel, 'find');
    save(BookingModel, 'findById');
    save(BookingModel, 'findByIdAndUpdate');
    save(BookingModel, 'countDocuments');

    UserModel.findOne = ((q: Record<string, unknown>) =>
      chain(users.find((u) => u.email === q.email) ?? null)) as typeof UserModel.findOne;
    UserModel.findById = ((id: string) =>
      chain(users.find((u) => String(u._id) === String(id)) ?? null)) as typeof UserModel.findById;
    UserModel.find = ((q: Record<string, unknown> = {}) => {
      const idIn = (q._id as { $in?: unknown[] } | undefined)?.$in?.map(String);
      return chain(idIn ? users.filter((u) => idIn.includes(String(u._id))) : users);
    }) as typeof UserModel.find;
    UserModel.countDocuments = (async () =>
      users.length) as unknown as typeof UserModel.countDocuments;

    ProductModel.find = ((q: Record<string, unknown> = {}) =>
      chain(
        products.filter((p) => (q.isActive !== undefined ? p.isActive === q.isActive : true)),
      )) as typeof ProductModel.find;
    ProductModel.findOne = ((q: Record<string, unknown>) =>
      chain(products.find((p) => p.slug === q.slug) ?? null)) as typeof ProductModel.findOne;
    ProductModel.findById = ((id: string) =>
      chain(
        products.find((p) => String(p._id) === String(id)) ?? null,
      )) as typeof ProductModel.findById;
    ProductModel.create = (async (doc: Record<string, unknown>) => {
      const rec: StoreProduct = {
        _id: new mongoose.Types.ObjectId(),
        productName: doc.productName as string,
        slug: doc.slug as string,
        description: doc.description as string,
        category: doc.category as string,
        brand: doc.brand as string,
        price: doc.price as number,
        stockQuantity: doc.stockQuantity as number,
        images: (doc.images as string[]) ?? [],
        averageRating: 0,
        totalReviews: 0,
        isActive: doc.isActive as boolean,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      products.push(rec);
      return rec;
    }) as unknown as typeof ProductModel.create;
    ProductModel.findOneAndUpdate = (async (
      f: { _id: string; isActive?: boolean; stockQuantity?: { $gte?: number } },
      u: { $inc?: { stockQuantity?: number } },
    ) => {
      const p = products.find((item) => String(item._id) === String(f._id));
      if (!p || (f.isActive !== undefined && p.isActive !== f.isActive)) return null;
      if (p.stockQuantity < (f.stockQuantity?.$gte ?? 0)) return null;
      p.stockQuantity += u.$inc?.stockQuantity ?? 0;
      return p;
    }) as unknown as typeof ProductModel.findOneAndUpdate;
    ProductModel.findByIdAndUpdate = (async (
      id: string,
      u: { $inc?: { stockQuantity?: number } },
    ) => {
      const p = products.find((item) => String(item._id) === String(id));
      if (!p) return null;
      p.stockQuantity += u.$inc?.stockQuantity ?? 0;
      return p;
    }) as unknown as typeof ProductModel.findByIdAndUpdate;
    ProductModel.countDocuments = (async (q: Record<string, unknown> = {}) =>
      products.filter((p) => (q.isActive !== undefined ? p.isActive === q.isActive : true))
        .length) as unknown as typeof ProductModel.countDocuments;
    ProductModel.aggregate = (async () => [
      { _id: null, totalInventory: products.reduce((s, p) => s + p.stockQuantity, 0) },
    ]) as unknown as typeof ProductModel.aggregate;

    PlumberModel.find = ((q: Record<string, unknown> = {}) =>
      chain(
        plumbers.filter((p) => (q.isVerified !== undefined ? p.isVerified === q.isVerified : true)),
      )) as typeof PlumberModel.find;
    PlumberModel.findOne = ((q: Record<string, unknown>) =>
      chain(
        plumbers.find((p) => String(p.userId) === String(q.userId)) ?? null,
      )) as typeof PlumberModel.findOne;
    PlumberModel.findById = ((id: string) =>
      chain(
        plumbers.find((p) => String(p._id) === String(id)) ?? null,
      )) as typeof PlumberModel.findById;
    PlumberModel.countDocuments = (async (q: Record<string, unknown> = {}) =>
      plumbers.filter((p) => (q.isVerified !== undefined ? p.isVerified === q.isVerified : true))
        .length) as unknown as typeof PlumberModel.countDocuments;

    OrderModel.create = (async (doc: Record<string, unknown>) => {
      const rec: StoreOrder = {
        _id: new mongoose.Types.ObjectId(),
        customerId: new mongoose.Types.ObjectId(String(doc.customerId)),
        items: doc.items as StoreOrder['items'],
        totalAmount: doc.totalAmount as number,
        shippingAddress: doc.shippingAddress as Record<string, string>,
        paymentMethod: doc.paymentMethod as string,
        paymentStatus: doc.paymentStatus as string,
        orderStatus: doc.orderStatus as string,
        checkoutGroupId: doc.checkoutGroupId as string | undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      orders.push(rec);
      return rec;
    }) as unknown as typeof OrderModel.create;
    OrderModel.find = ((q: Record<string, unknown> = {}) =>
      chain(
        orders.filter((o) => (q.customerId ? String(o.customerId) === String(q.customerId) : true)),
      )) as typeof OrderModel.find;
    OrderModel.findById = ((id: string) =>
      chain(
        orders.find((o) => String(o._id) === String(id)) ?? null,
      )) as typeof OrderModel.findById;
    OrderModel.countDocuments = (async () =>
      orders.length) as unknown as typeof OrderModel.countDocuments;

    BookingModel.create = (async (doc: Record<string, unknown>) => {
      const rec: StoreBooking = {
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
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      bookings.push(rec);
      return rec;
    }) as unknown as typeof BookingModel.create;
    BookingModel.find = ((q: Record<string, unknown> = {}) =>
      chain(
        bookings.filter((b) => {
          if (q.customerId && String(b.customerId) !== String(q.customerId)) return false;
          if (q.plumberId && String(b.plumberId) !== String(q.plumberId)) return false;
          return true;
        }),
      )) as typeof BookingModel.find;
    BookingModel.findById = ((id: string) =>
      chain(
        bookings.find((b) => String(b._id) === String(id)) ?? null,
      )) as typeof BookingModel.findById;
    BookingModel.findByIdAndUpdate = (async (id: string, u: { $set?: Record<string, unknown> }) => {
      const b = bookings.find((item) => String(item._id) === String(id));
      if (!b) return null;
      Object.assign(b, u.$set ?? {}, { updatedAt: new Date() });
      return b;
    }) as unknown as typeof BookingModel.findByIdAndUpdate;
    BookingModel.countDocuments = (async () =>
      bookings.length) as unknown as typeof BookingModel.countDocuments;

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        assert.ok(addr && typeof addr === 'object');
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    const login = async (email: string) => {
      const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'AuditPass123!' }),
      });
      assert.equal(res.status, 200);
      return extractCookie(res);
    };

    adminCookie = await login('admin@audit.test');
    customerCookie = await login('customer@audit.test');
    otherCustomerCookie = await login('other@audit.test');
    plumberCookie = await login('plumber1@audit.test');
    otherPlumberCookie = await login('plumber2@audit.test');
  });

  after(async () => {
    for (const restore of originals.reverse()) restore();
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it('runs complete public -> admin product -> customer order -> booking -> plumber workflow', async () => {
    // 1. Public visitor browses empty catalog.
    const emptyCatalog = await fetch(`${baseUrl}/api/v1/products`);
    assert.equal(emptyCatalog.status, 200);
    assert.equal(
      ((await emptyCatalog.json()) as { data: { items: unknown[] } }).data.items.length,
      0,
    );

    // 5. Admin creates a product.
    const createProductRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        productName: 'Audit Brass Gate Valve',
        description: 'High pressure gate valve',
        category: 'valves',
        brand: 'AquaAudit',
        price: 800,
        stockQuantity: 10,
      }),
    });
    assert.equal(createProductRes.status, 201);
    createdProductId = ((await createProductRes.json()) as { data: { id: string } }).data.id;

    // 6. New product appears in public customer store.
    const catalogRes = await fetch(`${baseUrl}/api/v1/products`);
    const catalogBody = (await catalogRes.json()) as { data: { items: Array<{ id: string }> } };
    assert.equal(catalogBody.data.items.length, 1);
    assert.equal(catalogBody.data.items[0]?.id, createdProductId);

    // 4. Customer creates order (COD, backend calculates total = 2 * 800 = 1600).
    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        items: [{ productId: createdProductId, quantity: 2 }],
        shippingAddress: address,
        paymentMethod: 'cashOnDelivery',
      }),
    });
    assert.equal(orderRes.status, 201);
    const orderBody = (await orderRes.json()) as { data: { id: string; totalAmount: number } };
    assert.equal(orderBody.data.totalAmount, 1600);
    createdOrderId = orderBody.data.id;

    // 7. Customer browses plumbers — ONLY verified plumbers returned!
    const plumbersRes = await fetch(`${baseUrl}/api/v1/plumbers`);
    const plumbersBody = (await plumbersRes.json()) as {
      data: { items: Array<{ id: string; isVerified: boolean }> };
    };
    assert.equal(plumbersBody.data.items.length, 1);
    assert.equal(plumbersBody.data.items[0]?.isVerified, true);

    // 8. Customer creates unassigned booking request.
    const bookingRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        serviceType: 'pipeInstallation',
        description: 'Install newly purchased gate valve',
        scheduledAt: futureIso,
        serviceAddress: address,
      }),
    });
    assert.equal(bookingRes.status, 201);
    createdBookingId = ((await bookingRes.json()) as { data: { id: string } }).data.id;

    // Defect #3 regression check: admin CANNOT mark unassigned booking as `assigned` without a plumber!
    const prematureStatus = await fetch(`${baseUrl}/api/v1/bookings/${createdBookingId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ bookingStatus: 'assigned' }),
    });
    assert.equal(prematureStatus.status, 400);

    // 9. Admin assigns verified plumber.
    const assignRes = await fetch(`${baseUrl}/api/v1/bookings/${createdBookingId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ plumberId: verifiedPlumberId }),
    });
    assert.equal(assignRes.status, 200);

    // 10 & 11. Plumber accepts and updates status to inProgress -> completed.
    for (const status of ['confirmed', 'inProgress', 'completed']) {
      const res = await fetch(`${baseUrl}/api/v1/bookings/${createdBookingId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: plumberCookie },
        body: JSON.stringify({ bookingStatus: status }),
      });
      assert.equal(res.status, 200);
    }

    // 12. Customer views completed booking progress.
    const viewBooking = await fetch(`${baseUrl}/api/v1/bookings/${createdBookingId}`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(viewBooking.status, 200);
    assert.equal(
      ((await viewBooking.json()) as { data: { bookingStatus: string } }).data.bookingStatus,
      'completed',
    );
  });

  it('enforces all role, ownership, unauthenticated, and payload-tampering security checks', async () => {
    // Customer and plumber cannot access admin endpoints.
    assert.equal(
      (
        await fetch(`${baseUrl}/api/v1/products/admin/summary`, {
          headers: { Cookie: customerCookie },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/api/v1/products/admin/summary`, {
          headers: { Cookie: plumberCookie },
        })
      ).status,
      403,
    );

    // Customer cannot access another customer's order.
    assert.equal(
      (
        await fetch(`${baseUrl}/api/v1/orders/${createdOrderId}`, {
          headers: { Cookie: otherCustomerCookie },
        })
      ).status,
      403,
    );

    // Plumber cannot access another plumber's booking.
    assert.equal(
      (
        await fetch(`${baseUrl}/api/v1/bookings/${createdBookingId}`, {
          headers: { Cookie: otherPlumberCookie },
        })
      ).status,
      403,
    );

    // Unauthenticated requests cannot access protected API endpoints.
    for (const url of [
      '/api/v1/auth/me',
      '/api/v1/users',
      '/api/v1/orders',
      '/api/v1/bookings',
      '/api/v1/products/admin',
      '/api/v1/plumbers/me/dashboard',
    ]) {
      assert.equal((await fetch(`${baseUrl}${url}`)).status, 401, `Expected 401 for ${url}`);
    }

    // Users cannot manipulate role or price via payloads.
    const roleTamper = await fetch(`${baseUrl}/api/v1/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Hacker',
        email: 'hacker@audit.test',
        phoneNumber: '+919999999999',
        password: 'Password123!',
        role: 'admin',
      }),
    });
    assert.equal(roleTamper.status, 400);

    const priceTamper = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        items: [{ productId: createdProductId, quantity: 1, unitPrice: 1 }],
        shippingAddress: address,
        paymentMethod: 'cashOnDelivery',
      }),
    });
    assert.equal(priceTamper.status, 400);

    // Consistent error response envelope.
    const notFound = await fetch(`${baseUrl}/api/v1/products/not-an-object-id`);
    assert.equal(notFound.status, 400);
    const nfBody = (await notFound.json()) as { success: boolean; error: { code: string } };
    assert.equal(nfBody.success, false);
    assert.equal(typeof nfBody.error.code, 'string');
  });
});
