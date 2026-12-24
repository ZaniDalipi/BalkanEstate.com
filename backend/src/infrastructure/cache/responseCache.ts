/**
 * Where cached API answers are kept, and how a change makes the server forget
 * them. In memory for one instance; Redis when REDIS_URL is set. The request
 * side (what is cached, for whom, for how long) is middleware/cache.ts.
 */
import { apiLogger } from '../logging/logger';

// ── Cache Store Interface ─────────────────────────────────────────

interface CacheEntry {
  data: any;
  timestamp: number;
  etag: string;
}

interface ICacheStore {
  get(key: string): Promise<CacheEntry | undefined>;
  set(key: string, entry: CacheEntry, ttlMs: number): Promise<void>;
  delete(key: string): Promise<void>;
  deleteByPattern(pattern: string): Promise<number>;
  clear(): Promise<number>;
  size(): Promise<number>;
  keys(): Promise<string[]>;
}

// ── In-Memory Store ───────────────────────────────────────────────

const MAX_CACHE_SIZE = 1000;

class MemoryCacheStore implements ICacheStore {
  private cache = new Map<string, CacheEntry>();

  async get(key: string) {
    return this.cache.get(key);
  }

  async set(key: string, entry: CacheEntry, _ttlMs: number) {
    this.cache.set(key, entry);
    // Evict oldest if over limit
    if (this.cache.size > MAX_CACHE_SIZE) {
      const entries = Array.from(this.cache.entries());
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
      const toRemove = entries.slice(0, this.cache.size - MAX_CACHE_SIZE);
      toRemove.forEach(([k]) => this.cache.delete(k));
    }
  }

  async delete(key: string) {
    this.cache.delete(key);
  }

  async deleteByPattern(pattern: string) {
    const keysToDelete: string[] = [];
    this.cache.forEach((_, key) => {
      if (key.includes(pattern)) keysToDelete.push(key);
    });
    keysToDelete.forEach(k => this.cache.delete(k));
    return keysToDelete.length;
  }

  async clear() {
    const s = this.cache.size;
    this.cache.clear();
    return s;
  }

  async size() {
    return this.cache.size;
  }

  async keys() {
    return Array.from(this.cache.keys());
  }
}

// ── Redis Store ───────────────────────────────────────────────────

class RedisCacheStore implements ICacheStore {
  private client: any; // ioredis instance
  private prefix = 'api_cache:';

  constructor(redisUrl: string) {
    // Dynamic import so ioredis is only required when REDIS_URL is set
    try {
      const Redis = require('ioredis');
      this.client = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        enableReadyCheck: true,
      });
      this.client.connect().catch((err: Error) => {
        apiLogger.error('Redis connection failed, falling back may be needed:', err.message);
      });
      this.client.on('error', (err: Error) => {
        apiLogger.error('Redis error:', err.message);
      });
      apiLogger.info('Redis cache store initialized');
    } catch {
      throw new Error('ioredis package not installed. Run: npm install ioredis');
    }
  }

  async get(key: string): Promise<CacheEntry | undefined> {
    try {
      const raw = await this.client.get(this.prefix + key);
      return raw ? JSON.parse(raw) : undefined;
    } catch {
      return undefined;
    }
  }

  async set(key: string, entry: CacheEntry, ttlMs: number): Promise<void> {
    try {
      const ttlSeconds = Math.max(1, Math.ceil(ttlMs / 1000));
      await this.client.setex(this.prefix + key, ttlSeconds, JSON.stringify(entry));
    } catch {
      // Silently fail — cache is best-effort
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.del(this.prefix + key);
    } catch {
      // Silently fail
    }
  }

  async deleteByPattern(pattern: string): Promise<number> {
    try {
      let cursor = '0';
      let deleted = 0;
      do {
        const [nextCursor, keys] = await this.client.scan(cursor, 'MATCH', `${this.prefix}*${pattern}*`, 'COUNT', 100);
        cursor = nextCursor;
        if (keys.length > 0) {
          await this.client.del(...keys);
          deleted += keys.length;
        }
      } while (cursor !== '0');
      return deleted;
    } catch {
      return 0;
    }
  }

  async clear(): Promise<number> {
    return this.deleteByPattern('');
  }

  async size(): Promise<number> {
    try {
      let cursor = '0';
      let count = 0;
      do {
        const [nextCursor, keys] = await this.client.scan(cursor, 'MATCH', `${this.prefix}*`, 'COUNT', 100);
        cursor = nextCursor;
        count += keys.length;
      } while (cursor !== '0');
      return count;
    } catch {
      return 0;
    }
  }

  async keys(): Promise<string[]> {
    try {
      let cursor = '0';
      const allKeys: string[] = [];
      do {
        const [nextCursor, keys] = await this.client.scan(cursor, 'MATCH', `${this.prefix}*`, 'COUNT', 100);
        cursor = nextCursor;
        allKeys.push(...keys.map((k: string) => k.replace(this.prefix, '')));
      } while (cursor !== '0');
      return allKeys;
    } catch {
      return [];
    }
  }
}

// ── Initialize Store ──────────────────────────────────────────────

export let cacheStore: ICacheStore;

if (process.env.REDIS_URL) {
  try {
    cacheStore = new RedisCacheStore(process.env.REDIS_URL);
    apiLogger.info('Using Redis cache store');
  } catch (err: any) {
    apiLogger.warn(`Redis init failed (${err.message}), falling back to in-memory cache`);
    cacheStore = new MemoryCacheStore();
  }
} else {
  cacheStore = new MemoryCacheStore();
}

export const invalidateCache = async (pathPattern: string): Promise<void> => {
  const deleted = await cacheStore.deleteByPattern(pathPattern);
  apiLogger.info(`Cache invalidated for pattern: ${pathPattern} (${deleted} entries)`);
};

export const clearCache = async (): Promise<void> => {
  const size = await cacheStore.clear();
  apiLogger.info(`Cache cleared (${size} entries)`);
};

export const getCacheStats = async (): Promise<{ size: number; entries: string[] }> => {
  return {
    size: await cacheStore.size(),
    entries: await cacheStore.keys(),
  };
};
