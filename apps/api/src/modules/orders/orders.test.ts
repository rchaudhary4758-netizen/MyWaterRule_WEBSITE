import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';

import mongoose from 'mongoose';

import type { createApp as CreateAppFn } from '../../app.js';
import type { OrderModel as OrderModelRef } from '../../models/order.model.js';
import type { ProductModel as ProductModelRef } from '../../models/product.model.js';
import type { UserModel as UserModelRef } from '../../models/user.model.js';
import type { signAccessToken as SignAccessTokenFn } from '../../utils/jwt.js';

process.env.NODE_ENV = 'test';
process.env.PORT = '4024';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/my_waterRule_orders_test';
process.env.CLIENT_URL = 'http://localhost:3000';
process.env.JWT_ACCESS_SECRET = 'orders-unit-test-jwt-secret-key-not-prod';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';

interface FakeProduct {
  _id: mongoose.Types.ObjectId;
  productName: string;
  price: number;
  stockQuantity: number;
  isActive: boolean;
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
  shippingAddress: {
    recipientName: string;
    phoneNumber: string;
    streetLine1: string;
    streetLine2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  checkoutGroupId?: string;
  createdAt: Date;
  updatedAt: Date;
}

describe('Orders, Stock Validation, Snapshots & Cancellation', () => {
  const customerAId = new mongoose.Types.ObjectId();
  const customerBId = new mongoose.Types.ObjectId();
  const adminId = new mongoose.Types.ObjectId();

  const valveId = new mongoose.Types.ObjectId();
  const pipeId = new mongoose.Types.ObjectId();
  const inactiveId = new mongoose.Types.ObjectId();

  const productsStore: FakeProduct[] = [];
  const ordersStore: FakeOrder[] = [];

  const shippingAddress = {
    recipientName: 'Asha Patel',
    phoneNumber: '+919876543210',
    streetLine1: '42 Marine Drive',
    streetLine2: 'Apt 3B',
    city: 'Mumbai',
    state: 'MH',
    postalCode: '400001',
    country: 'IN',
  };

  let server: Server;
  let baseUrl = '';
  let customerACookie = '';
  let customerBCookie = '';
  let adminCookie = '';
  let placedOrderId = '';

  let createApp: typeof CreateAppFn;
  let UserModel: typeof UserModelRef;
  let ProductModel: typeof ProductModelRef;
  let OrderModel: typeof OrderModelRef;
  let signAccessToken: typeof SignAccessTokenFn;

  let origUserFindById: typeof UserModel.findById;
  let origProductFindById: typeof ProductModel.findById;
  let origProductFindOneAndUpdate: typeof ProductModel.findOneAndUpdate;
  let origProductFindByIdAndUpdate: typeof ProductModel.findByIdAndUpdate;
  let origOrderCreate: typeof OrderModel.create;
  let origOrderFind: typeof OrderModel.find;
  let origOrderCountDocuments: typeof OrderModel.countDocuments;
  let origOrderFindById: typeof OrderModel.findById;
  let origOrderFindOneAndUpdate: typeof OrderModel.findOneAndUpdate;
  let origOrderFindByIdAndUpdate: typeof OrderModel.findByIdAndUpdate;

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
    ({ ProductModel } = await import('../../models/product.model.js'));
    ({ OrderModel } = await import('../../models/order.model.js'));
    ({ signAccessToken } = await import('../../utils/jwt.js'));

    productsStore.push(
      { _id: valveId, productName: 'Brass Valve', price: 250, stockQuantity: 10, isActive: true },
      { _id: pipeId, productName: 'CPVC Pipe 3m', price: 400, stockQuantity: 2, isActive: true },
      { _id: inactiveId, productName: 'Old Tap', price: 150, stockQuantity: 5, isActive: false },
    );

    origUserFindById = UserModel.findById.bind(UserModel);
    origProductFindById = ProductModel.findById.bind(ProductModel);
    origProductFindOneAndUpdate = ProductModel.findOneAndUpdate.bind(ProductModel);
    origProductFindByIdAndUpdate = ProductModel.findByIdAndUpdate.bind(ProductModel);
    origOrderCreate = OrderModel.create.bind(OrderModel);
    origOrderFind = OrderModel.find.bind(OrderModel);
    origOrderCountDocuments = OrderModel.countDocuments.bind(OrderModel);
    origOrderFindById = OrderModel.findById.bind(OrderModel);
    origOrderFindOneAndUpdate = OrderModel.findOneAndUpdate.bind(OrderModel);
    origOrderFindByIdAndUpdate = OrderModel.findByIdAndUpdate.bind(OrderModel);

    UserModel.findById = ((id: string) => {
      if (String(id) === String(customerAId)) {
        return makeChain({ _id: customerAId, role: 'customer', isActive: true });
      }
      if (String(id) === String(customerBId)) {
        return makeChain({ _id: customerBId, role: 'customer', isActive: true });
      }
      if (String(id) === String(adminId)) {
        return makeChain({ _id: adminId, role: 'admin', isActive: true });
      }
      return makeChain(null);
    }) as typeof UserModel.findById;

    ProductModel.findById = ((id: string) => {
      const match = productsStore.find((p) => String(p._id) === String(id)) ?? null;
      return makeChain(match);
    }) as typeof ProductModel.findById;

    ProductModel.findOneAndUpdate = (async (
      filter: { _id: string; isActive?: boolean; stockQuantity?: { $gte?: number } },
      update: { $inc?: { stockQuantity?: number } },
    ) => {
      const target = productsStore.find((p) => String(p._id) === String(filter._id));
      if (!target) return null;
      if (filter.isActive !== undefined && target.isActive !== filter.isActive) return null;
      const required = filter.stockQuantity?.$gte ?? 0;
      if (target.stockQuantity < required) return null;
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
      const order: FakeOrder = {
        _id: new mongoose.Types.ObjectId(),
        customerId: new mongoose.Types.ObjectId(String(doc.customerId)),
        items: doc.items as FakeOrder['items'],
        totalAmount: doc.totalAmount as number,
        shippingAddress: doc.shippingAddress as FakeOrder['shippingAddress'],
        paymentMethod: doc.paymentMethod as string,
        paymentStatus: doc.paymentStatus as string,
        orderStatus: doc.orderStatus as string,
        checkoutGroupId: doc.checkoutGroupId as string | undefined,
        createdAt: now,
        updatedAt: now,
      };
      ordersStore.push(order);
      return order;
    }) as unknown as typeof OrderModel.create;

    OrderModel.find = ((filter: Record<string, unknown> = {}) => {
      const items = ordersStore.filter((o) =>
        filter.customerId ? String(o.customerId) === String(filter.customerId) : true,
      );
      return makeChain(items);
    }) as typeof OrderModel.find;

    OrderModel.countDocuments = (async (filter: Record<string, unknown> = {}) => {
      return ordersStore.filter((o) =>
        filter.customerId ? String(o.customerId) === String(filter.customerId) : true,
      ).length;
    }) as unknown as typeof OrderModel.countDocuments;

    OrderModel.findById = ((id: string) => {
      const match = ordersStore.find((o) => String(o._id) === String(id)) ?? null;
      return makeChain(match);
    }) as typeof OrderModel.findById;

    OrderModel.findOneAndUpdate = (async (
      filter: { _id: string; orderStatus?: { $in?: string[] } },
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = ordersStore.find((o) => String(o._id) === String(filter._id));
      if (!target) return null;
      if (filter.orderStatus?.$in && !filter.orderStatus.$in.includes(target.orderStatus)) {
        return null;
      }
      Object.assign(target, update.$set ?? {}, { updatedAt: new Date() });
      return target;
    }) as unknown as typeof OrderModel.findOneAndUpdate;

    OrderModel.findByIdAndUpdate = (async (
      id: string,
      update: { $set?: Record<string, unknown> },
    ) => {
      const target = ordersStore.find((o) => String(o._id) === String(id));
      if (!target) return null;
      Object.assign(target, update.$set ?? {}, { updatedAt: new Date() });
      return target;
    }) as unknown as typeof OrderModel.findByIdAndUpdate;

    customerACookie = `accessToken=${signAccessToken({ userId: String(customerAId), role: 'customer' })}`;
    customerBCookie = `accessToken=${signAccessToken({ userId: String(customerBId), role: 'customer' })}`;
    adminCookie = `accessToken=${signAccessToken({ userId: String(adminId), role: 'admin' })}`;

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
    ProductModel.findById = origProductFindById;
    ProductModel.findOneAndUpdate = origProductFindOneAndUpdate;
    ProductModel.findByIdAndUpdate = origProductFindByIdAndUpdate;
    OrderModel.create = origOrderCreate;
    OrderModel.find = origOrderFind;
    OrderModel.countDocuments = origOrderCountDocuments;
    OrderModel.findById = origOrderFindById;
    OrderModel.findOneAndUpdate = origOrderFindOneAndUpdate;
    OrderModel.findByIdAndUpdate = origOrderFindByIdAndUpdate;

    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it('rejects unauthenticated requests, online payment in Phase 1, and frontend totalAmount injection', async () => {
    const unauth = await fetch(`${baseUrl}/api/v1/orders`, { method: 'POST' });
    assert.equal(unauth.status, 401);

    const onlineRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [{ productId: String(valveId), quantity: 1 }],
        shippingAddress,
        paymentMethod: 'upi',
      }),
    });
    assert.equal(onlineRes.status, 400);

    const spoofTotalRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [{ productId: String(valveId), quantity: 1 }],
        shippingAddress,
        paymentMethod: 'cashOnDelivery',
        totalAmount: 1,
      }),
    });
    assert.equal(spoofTotalRes.status, 400);
  });

  it('rejects inactive products and rolls back stock atomically on insufficient stock', async () => {
    const inactiveRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [{ productId: String(inactiveId), quantity: 1 }],
        shippingAddress,
        paymentMethod: 'cashOnDelivery',
      }),
    });
    assert.equal(inactiveRes.status, 400);

    // Valve has 10 (deducts 2), Pipe only has 2 (requests 5 -> fails & must restore valve back to 10!)
    const oversellRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [
          { productId: String(valveId), quantity: 2 },
          { productId: String(pipeId), quantity: 5 },
        ],
        shippingAddress,
        paymentMethod: 'cashOnDelivery',
      }),
    });
    assert.equal(oversellRes.status, 409);
    const valve = productsStore.find((p) => String(p._id) === String(valveId));
    assert.equal(valve?.stockQuantity, 10, 'Valve stock must be rolled back after pipe oversell');
  });

  it('creates a COD order with backend-calculated totals, snapshots price, and deducts stock', async () => {
    const res = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [
          { productId: String(valveId), quantity: 3 },
          { productId: String(pipeId), quantity: 1 },
        ],
        shippingAddress,
        paymentMethod: 'cashOnDelivery',
      }),
    });

    assert.equal(res.status, 201);
    const body = (await res.json()) as {
      data: {
        id: string;
        totalAmount: number;
        paymentMethod: string;
        paymentStatus: string;
        orderStatus: string;
        items: Array<{ productName: string; unitPrice: number; subtotal: number }>;
      };
    };
    assert.equal(body.data.totalAmount, 3 * 250 + 1 * 400);
    assert.equal(body.data.paymentMethod, 'cashOnDelivery');
    assert.equal(body.data.paymentStatus, 'pending');
    assert.equal(body.data.orderStatus, 'pending');
    assert.equal(body.data.items[0]?.productName, 'Brass Valve');
    assert.equal(body.data.items[0]?.unitPrice, 250);
    placedOrderId = body.data.id;

    // Simulate catalog price change after order placement: snapshot must remain 250.
    const valve = productsStore.find((p) => String(p._id) === String(valveId));
    assert.ok(valve);
    assert.equal(valve.stockQuantity, 7);
    valve.price = 999;

    const detailRes = await fetch(`${baseUrl}/api/v1/orders/${placedOrderId}`, {
      headers: { Cookie: customerACookie },
    });
    const detailBody = (await detailRes.json()) as {
      data: { items: Array<{ unitPrice: number }>; totalAmount: number };
    };
    assert.equal(detailBody.data.items[0]?.unitPrice, 250);
    assert.equal(detailBody.data.totalAmount, 1150);
  });

  it('prevents cross-customer access and restores stock exactly once on cancellation', async () => {
    const otherView = await fetch(`${baseUrl}/api/v1/orders/${placedOrderId}`, {
      headers: { Cookie: customerBCookie },
    });
    assert.equal(otherView.status, 403);

    const otherCancel = await fetch(`${baseUrl}/api/v1/orders/${placedOrderId}/cancel`, {
      method: 'POST',
      headers: { Cookie: customerBCookie },
    });
    assert.equal(otherCancel.status, 403);

    const cancelRes = await fetch(`${baseUrl}/api/v1/orders/${placedOrderId}/cancel`, {
      method: 'POST',
      headers: { Cookie: customerACookie },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(productsStore.find((p) => String(p._id) === String(valveId))?.stockQuantity, 10);
    assert.equal(productsStore.find((p) => String(p._id) === String(pipeId))?.stockQuantity, 2);

    // Second cancel must fail and NOT double-restore stock.
    const secondCancel = await fetch(`${baseUrl}/api/v1/orders/${placedOrderId}/cancel`, {
      method: 'POST',
      headers: { Cookie: customerACookie },
    });
    assert.equal(secondCancel.status, 400);
    assert.equal(productsStore.find((p) => String(p._id) === String(valveId))?.stockQuantity, 10);
  });

  it('allows admin status workflow and blocks cancelling delivered orders', async () => {
    const createRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: customerACookie },
      body: JSON.stringify({
        items: [{ productId: String(pipeId), quantity: 1 }],
        shippingAddress,
        paymentMethod: 'cashOnDelivery',
      }),
    });
    const orderId = ((await createRes.json()) as { data: { id: string } }).data.id;

    for (const nextStatus of ['confirmed', 'processing', 'shipped', 'delivered']) {
      const res = await fetch(`${baseUrl}/api/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      assert.equal(res.status, 200);
    }

    const cancelDelivered = await fetch(`${baseUrl}/api/v1/orders/${orderId}/cancel`, {
      method: 'POST',
      headers: { Cookie: adminCookie },
    });
    assert.equal(cancelDelivered.status, 400);
  });
});
