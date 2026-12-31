import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { InMemoryCacheProvider } from './cache.service.js';
import { type EmailMessage, type EmailProvider, EmailService } from './email.service.js';

describe('CacheService (InMemoryCacheProvider)', () => {
  it('stores, retrieves, tracks hits/misses, and invalidates by prefix', () => {
    const cache = new InMemoryCacheProvider();

    assert.equal(cache.get('products:public:p1'), null);
    cache.set('products:public:p1', { count: 1 }, 60);
    cache.set('products:public:p2', { count: 2 }, 60);
    cache.set('plumbers:public:p1', { count: 3 }, 60);

    assert.deepEqual(cache.get('products:public:p1'), { count: 1 });
    const removed = cache.deleteByPrefix('products:');
    assert.equal(removed, 2);
    assert.equal(cache.get('products:public:p1'), null);
    assert.deepEqual(cache.get('plumbers:public:p1'), { count: 3 });

    const stats = cache.getStats();
    assert.equal(stats.hits, 2);
    assert.equal(stats.misses, 2);
    assert.equal(stats.entries, 1);
  });

  it('expires entries after TTL elapses', async () => {
    const cache = new InMemoryCacheProvider();
    cache.set('short', 'value', 0.02);
    assert.equal(cache.get('short'), 'value');

    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(cache.get('short'), null);
  });
});

describe('EmailService', () => {
  it('formats handover email with plumber payout only and sends via injected provider', async () => {
    const sent: EmailMessage[] = [];
    const fakeProvider: EmailProvider = {
      isEnabled: () => true,
      send: async (message) => {
        sent.push(message);
        return true;
      },
    };

    const service = new EmailService(fakeProvider);
    const ok = await service.sendBookingHandoverEmail(
      'plumber@example.com',
      'Ravi Kumar',
      '65f1234567890abcdef12345',
      'leakRepair',
      900,
    );

    assert.equal(ok, true);
    assert.equal(sent.length, 1);
    assert.match(sent[0]?.text ?? '', /900\.00/);
    assert.match(sent[0]?.subject ?? '', /New job handed over/);
  });

  it('degrades gracefully when email provider is disabled', async () => {
    const disabledProvider: EmailProvider = {
      isEnabled: () => false,
      send: async () => false,
    };

    const service = new EmailService(disabledProvider);
    assert.equal(service.isEnabled(), false);
    assert.equal(await service.sendLoginAlertEmail('user@example.com', 'Asha'), false);
  });
});
