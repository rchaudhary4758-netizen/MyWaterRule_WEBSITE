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
process.env.PORT = '4022';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/my_waterRule_products_test';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'products-unit-test-jwt-secret-key-not-prod';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';

interface FakeProductRecord {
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

describe('Admin Product Management & RBAC Workflow', () => {
  const productsStore: FakeProductRecord[] = [];
  const adminUserId = new mongoose.Types.ObjectId();
  const customerUserId = new mongoose.Types.ObjectId();

  let server: Server;
  let baseUrl = '';
  let adminCookie = '';
  let customerCookie = '';
  let createdProductId = '';

  let createApp: typeof CreateAppFn;
  let UserModel: typeof UserModelRef;
  let ProductModel: typeof ProductModelRef;
  let OrderModel: typeof OrderModelRef;
  let PlumberModel: typeof PlumberModelRef;
  let BookingModel: typeof BookingModelRef;
  let signAccessToken: typeof SignAccessTokenFn;

  let originalUserFindById: typeof UserModel.findById;
  let originalProductFind: typeof ProductModel.find;
  let originalProductFindOne: typeof ProductModel.findOne;
  let originalProductFindById: typeof ProductModel.findById;
  let originalProductCreate: typeof ProductModel.create;
  let originalProductFindByIdAndUpdate: typeof ProductModel.findByIdAndUpdate;
  let originalProductFindByIdAndDelete: typeof ProductModel.findByIdAndDelete;
  let originalProductCountDocuments: typeof ProductModel.countDocuments;
  let originalProductAggregate: typeof ProductModel.aggregate;
  let originalOrderCountDocuments: typeof OrderModel.countDocuments;
  let originalOrderAggregate: typeof OrderModel.aggregate;
  let originalOrderFind: typeof OrderModel.find;
  let originalBookingCountDocuments: typeof BookingModel.countDocuments;
  let originalBookingAggregate: typeof BookingModel.aggregate;
  let originalBookingFind: typeof BookingModel.find;
  let originalUserCountDocuments: typeof UserModel.countDocuments;
  let originalPlumberFind: typeof PlumberModel.find;

  function matchesFilter(item: FakeProductRecord, filter: Record<string, unknown>): boolean {
    if (filter.isActive !== undefined && item.isActive !== filter.isActive) return false;
    if (filter.category && item.category !== filter.category) return false;
    if (filter.slug && item.slug !== filter.slug) return false;
    return true;
  }

  function makeQueryChain<T>(items: T) {
    return {
      sort: () => makeQueryChain(items),
      skip: () => makeQueryChain(items),
      limit: async () => items,
      select: async () => items,
      then: (resolve: (v: T) => unknown, reject: (r: unknown) => unknown) =>
        Promise.resolve(items).then(resolve, reject),
    };
  }

  before(async () => {
    ({ createApp } = await import('../../app.js'));
    ({ UserModel } = await import('../../models/user.model.js'));
    ({ ProductModel } = await import('../../models/product.model.js'));
    ({ OrderModel } = await import('../../models/order.model.js'));
    ({ PlumberModel } = await import('../../models/plumber.model.js'));
    ({ BookingModel } = await import('../../models/booking.model.js'));
    ({ signAccessToken } = await import('../../utils/jwt.js'));

    originalUserFindById = UserModel.findById.bind(UserModel);
    originalProductFind = ProductModel.find.bind(ProductModel);
    originalProductFindOne = ProductModel.findOne.bind(ProductModel);
    originalProductFindById = ProductModel.findById.bind(ProductModel);
    originalProductCreate = ProductModel.create.bind(ProductModel);
    originalProductFindByIdAndUpdate = ProductModel.findByIdAndUpdate.bind(ProductModel);
    originalProductFindByIdAndDelete = ProductModel.findByIdAndDelete.bind(ProductModel);
    originalProductCountDocuments = ProductModel.countDocuments.bind(ProductModel);
    originalProductAggregate = ProductModel.aggregate.bind(ProductModel);
    originalOrderCountDocuments = OrderModel.countDocuments.bind(OrderModel);
    originalOrderAggregate = OrderModel.aggregate.bind(OrderModel);
    originalOrderFind = OrderModel.find.bind(OrderModel);
    originalBookingCountDocuments = BookingModel.countDocuments.bind(BookingModel);
    originalBookingAggregate = BookingModel.aggregate.bind(BookingModel);
    originalBookingFind = BookingModel.find.bind(BookingModel);
    originalUserCountDocuments = UserModel.countDocuments.bind(UserModel);
    originalPlumberFind = PlumberModel.find.bind(PlumberModel);

    UserModel.findById = ((id: string) => {
      if (String(id) === String(adminUserId)) {
        return makeQueryChain({ _id: adminUserId, role: 'admin', isActive: true });
      }
      if (String(id) === String(customerUserId)) {
        return makeQueryChain({ _id: customerUserId, role: 'customer', isActive: true });
      }
      return makeQueryChain(null);
    }) as typeof UserModel.findById;

    ProductModel.find = ((filter: Record<string, unknown> = {}) => {
      const filtered = productsStore.filter((item) => matchesFilter(item, filter));
      return makeQueryChain(filtered);
    }) as typeof ProductModel.find;

    ProductModel.findOne = ((filter: Record<string, unknown>) => {
      const match =
        productsStore.find((item) => {
          if (filter.slug && item.slug !== filter.slug) return false;
          if (
            filter._id &&
            typeof filter._id === 'object' &&
            '$ne' in filter._id &&
            String(item._id) === String((filter._id as { $ne: string }).$ne)
          ) {
            return false;
          }
          return true;
        }) ?? null;
      return makeQueryChain(match);
    }) as typeof ProductModel.findOne;

    ProductModel.findById = ((id: string) => {
      const match = productsStore.find((item) => String(item._id) === String(id)) ?? null;
      return makeQueryChain(match);
    }) as typeof ProductModel.findById;

    ProductModel.create = (async (doc: Record<string, unknown>) => {
      const now = new Date();
      const created: FakeProductRecord = {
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
        createdAt: now,
        updatedAt: now,
      };
      productsStore.push(created);
      return created;
    }) as unknown as typeof ProductModel.create;

    ProductModel.findByIdAndUpdate = (async (
      id: string,
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = productsStore.find((item) => String(item._id) === String(id));
      if (!target) return null;
      Object.assign(target, update.$set ?? {}, { updatedAt: new Date() });
      return target;
    }) as unknown as typeof ProductModel.findByIdAndUpdate;

    ProductModel.findByIdAndDelete = (async (id: string) => {
      const index = productsStore.findIndex((item) => String(item._id) === String(id));
      if (index === -1) return null;
      const [removed] = productsStore.splice(index, 1);
      return removed ?? null;
    }) as unknown as typeof ProductModel.findByIdAndDelete;

    ProductModel.countDocuments = (async (filter: Record<string, unknown> = {}) => {
      return productsStore.filter((item) => matchesFilter(item, filter)).length;
    }) as unknown as typeof ProductModel.countDocuments;

    ProductModel.aggregate = (async () => {
      const totalInventory = productsStore.reduce((sum, item) => sum + item.stockQuantity, 0);
      return [{ _id: null, totalInventory }];
    }) as unknown as typeof ProductModel.aggregate;

    OrderModel.countDocuments = (async () => 0) as unknown as typeof OrderModel.countDocuments;
    OrderModel.aggregate = (async () => []) as unknown as typeof OrderModel.aggregate;
    OrderModel.find = (() => makeQueryChain([])) as typeof OrderModel.find;
    BookingModel.countDocuments = (async () => 0) as unknown as typeof BookingModel.countDocuments;
    BookingModel.aggregate = (async () => []) as unknown as typeof BookingModel.aggregate;
    BookingModel.find = (() => makeQueryChain([])) as typeof BookingModel.find;
    UserModel.countDocuments = (async () => 0) as unknown as typeof UserModel.countDocuments;
    PlumberModel.find = (() => makeQueryChain([])) as typeof PlumberModel.find;

    adminCookie = `accessToken=${signAccessToken({ userId: String(adminUserId), role: 'admin' })}`;
    customerCookie = `accessToken=${signAccessToken({ userId: String(customerUserId), role: 'customer' })}`;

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
    ProductModel.find = originalProductFind;
    ProductModel.findOne = originalProductFindOne;
    ProductModel.findById = originalProductFindById;
    ProductModel.create = originalProductCreate;
    ProductModel.findByIdAndUpdate = originalProductFindByIdAndUpdate;
    ProductModel.findByIdAndDelete = originalProductFindByIdAndDelete;
    ProductModel.countDocuments = originalProductCountDocuments;
    ProductModel.aggregate = originalProductAggregate;
    OrderModel.countDocuments = originalOrderCountDocuments;
    OrderModel.aggregate = originalOrderAggregate;
    OrderModel.find = originalOrderFind;
    BookingModel.countDocuments = originalBookingCountDocuments;
    BookingModel.aggregate = originalBookingAggregate;
    BookingModel.find = originalBookingFind;
    UserModel.countDocuments = originalUserCountDocuments;
    PlumberModel.find = originalPlumberFind;

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('blocks unauthenticated and non-admin requests to admin product operations', async () => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productName: 'Test Valve' }),
    });
    assert.equal(unauthRes.status, 401);

    const customerCreateRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerCookie },
      body: JSON.stringify({
        productName: 'Test Valve',
        description: 'Blocked',
        category: 'valves',
        brand: 'AquaPro',
        price: 100,
      }),
    });
    assert.equal(customerCreateRes.status, 403);

    const customerAdminListRes = await fetch(`${baseUrl}/api/v1/products/admin`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(customerAdminListRes.status, 403);

    const customerSummaryRes = await fetch(`${baseUrl}/api/v1/products/admin/summary`, {
      headers: { Cookie: customerCookie },
    });
    assert.equal(customerSummaryRes.status, 403);
  });

  it('returns empty dashboard metrics when the database is empty', async () => {
    const res = await fetch(`${baseUrl}/api/v1/products/admin/summary`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      data: {
        totalProducts: number;
        totalInventory: number;
        totalOrders: number;
        pendingBookings: number;
        recentActivity: unknown[];
      };
    };
    assert.equal(body.data.totalProducts, 0);
    assert.equal(body.data.totalInventory, 0);
    assert.equal(body.data.totalOrders, 0);
    assert.equal(body.data.pendingBookings, 0);
    assert.equal(body.data.recentActivity.length, 0);
  });

  it('creates a product as admin with auto-generated slug and rejects invalid payloads', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        productName: 'Bad Price Pipe',
        description: 'Invalid negative price',
        category: 'pipes',
        brand: 'FlowMax',
        price: -50,
      }),
    });
    assert.equal(invalidRes.status, 400);

    const createRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        productName: 'Heavy Brass Ball Valve',
        description: 'Corrosion-resistant full-port brass ball valve for high-pressure lines.',
        category: 'valves',
        brand: 'AquaPro',
        price: 450,
        stockQuantity: 25,
        images: ['https://example.com/brass-valve.jpg'],
        isActive: true,
      }),
    });

    assert.equal(createRes.status, 201);
    const body = (await createRes.json()) as {
      success: boolean;
      data: { id: string; slug: string; stockQuantity: number; isActive: boolean };
    };
    assert.equal(body.success, true);
    assert.equal(body.data.slug, 'heavy-brass-ball-valve');
    assert.equal(body.data.stockQuantity, 25);
    assert.equal(body.data.isActive, true);
    createdProductId = body.data.id;

    // Duplicate slug should fail cleanly with 409 Conflict.
    const dupRes = await fetch(`${baseUrl}/api/v1/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        productName: 'Heavy Brass Ball Valve',
        description: 'Duplicate entry attempt.',
        category: 'valves',
        brand: 'AquaPro',
        price: 499,
      }),
    });
    assert.equal(dupRes.status, 409);
  });

  it('updates inventory, toggles active status, hides inactive products from public catalog, and reports summary', async () => {
    const updateRes = await fetch(`${baseUrl}/api/v1/products/${createdProductId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({
        stockQuantity: 42,
        isActive: false,
      }),
    });
    assert.equal(updateRes.status, 200);
    const updatedBody = (await updateRes.json()) as {
      data: { stockQuantity: number; isActive: boolean };
    };
    assert.equal(updatedBody.data.stockQuantity, 42);
    assert.equal(updatedBody.data.isActive, false);

    // Public catalog hides inactive products.
    const publicRes = await fetch(`${baseUrl}/api/v1/products`);
    assert.equal(publicRes.status, 200);
    const publicBody = (await publicRes.json()) as { data: { items: unknown[] } };
    assert.equal(publicBody.data.items.length, 0);

    // Admin catalog still sees inactive products.
    const adminListRes = await fetch(`${baseUrl}/api/v1/products/admin`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminListRes.status, 200);
    const adminListBody = (await adminListRes.json()) as { data: { items: unknown[] } };
    assert.equal(adminListBody.data.items.length, 1);

    // Summary reflects live inventory.
    const summaryRes = await fetch(`${baseUrl}/api/v1/products/admin/summary`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(summaryRes.status, 200);
    const summaryBody = (await summaryRes.json()) as {
      data: {
        totalProducts: number;
        activeProducts: number;
        totalInventory: number;
        recentActivity: unknown[];
      };
    };
    assert.equal(summaryBody.data.totalProducts, 1);
    assert.equal(summaryBody.data.activeProducts, 0);
    assert.equal(summaryBody.data.totalInventory, 42);
    assert.equal(summaryBody.data.recentActivity.length, 1);

    // Clean delete.
    const deleteRes = await fetch(`${baseUrl}/api/v1/products/${createdProductId}`, {
      method: 'DELETE',
      headers: { Cookie: adminCookie },
    });
    assert.equal(deleteRes.status, 200);
  });
});
