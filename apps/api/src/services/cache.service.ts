/**
 * Loosely coupled cache interface.
 *
 * Phase 1 uses `InMemoryCacheProvider` (zero external infra needed).
 * To scale horizontally across multiple instances, implement this exact
 * interface with Redis (`ioredis`) and swap the exported instance below —
 * callers across services never need to change.
 */
export interface CacheStats {
  entries: number;
  hits: number;
  misses: number;
}

export interface CacheProvider {
  get<TValue>(key: string): TValue | null;
  set<TValue>(key: string, value: TValue, ttlSeconds?: number): void;
  getOrSet<TValue>(key: string, ttlSeconds: number, loader: () => Promise<TValue>): Promise<TValue>;
  delete(key: string): void;
  deleteByPrefix(prefix: string): number;
  clear(): void;
  getStats(): CacheStats;
}

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

const DEFAULT_TTL_SECONDS = 60;
const MAX_CACHE_ENTRIES = 500;

export class InMemoryCacheProvider implements CacheProvider {
  private readonly store = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private hits = 0;
  private misses = 0;

  get<TValue>(key: string): TValue | null {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses += 1;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses += 1;
      return null;
    }

    this.hits += 1;
    return entry.value as TValue;
  }

  set<TValue>(key: string, value: TValue, ttlSeconds = DEFAULT_TTL_SECONDS): void {
    if (ttlSeconds <= 0) {
      this.store.delete(key);
      return;
    }

    // Simple bounded-memory guard: evict oldest entry when capacity is reached.
    if (this.store.size >= MAX_CACHE_ENTRIES && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  /**
   * Prevents cache stampedes by coalescing concurrent cold-cache requests for the same key.
   */
  async getOrSet<TValue>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<TValue>,
  ): Promise<TValue> {
    const cached = this.get<TValue>(key);
    if (cached !== null) {
      return cached;
    }

    const pending = this.inFlight.get(key) as Promise<TValue> | undefined;
    if (pending) {
      return pending;
    }

    const promise = loader()
      .then((value) => {
        this.set(key, value, ttlSeconds);
        return value;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  delete(key: string): void {
    this.store.delete(key);
    this.inFlight.delete(key);
  }

  deleteByPrefix(prefix: string): number {
    let deletedCount = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        deletedCount += 1;
      }
    }
    for (const key of this.inFlight.keys()) {
      if (key.startsWith(prefix)) {
        this.inFlight.delete(key);
      }
    }
    return deletedCount;
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
    this.hits = 0;
    this.misses = 0;
  }

  getStats(): CacheStats {
    return {
      entries: this.store.size,
      hits: this.hits,
      misses: this.misses,
    };
  }
}

export const cacheService: CacheProvider = new InMemoryCacheProvider();

export const CACHE_KEYS = {
  PUBLIC_PRODUCTS_PREFIX: 'products:public:',
  ADMIN_DASHBOARD_SUMMARY: 'products:admin:summary',
  PUBLIC_PLUMBERS_PREFIX: 'plumbers:public:',
} as const;
