import { serverConfig } from '../config.js';
import type { Freshness } from '../../src/shared/types.js';

interface CacheEntry<T> {
  value: T;
  fetchedAt: string;
  createdAtMs: number;
  expiresAtMs: number;
}

class MemoryTtlCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly maxEntries = 500;

  get<T>(key: string): {
    value: T;
    fetchedAt: string;
    cacheAgeSeconds: number;
    freshness: Freshness;
  } | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now > entry.expiresAtMs) {
      this.store.delete(key);
      return null;
    }

    const ageMs = Math.max(0, now - entry.createdAtMs);
    const cacheAgeSeconds = Math.floor(ageMs / 1000);
    const freshness: Freshness =
      ageMs < serverConfig.freshUnderMs
        ? 'fresh'
        : ageMs <= serverConfig.staleAfterMs
          ? 'cached'
          : 'stale';

    return {
      value: entry.value as T,
      fetchedAt: entry.fetchedAt,
      cacheAgeSeconds,
      freshness,
    };
  }

  set<T>(key: string, value: T, ttlMs: number, fetchedAt = new Date().toISOString()): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }
    const now = Date.now();
    this.store.set(key, {
      value,
      fetchedAt,
      createdAtMs: now,
      expiresAtMs: now + ttlMs,
    });
  }
}

export const responseCache = new MemoryTtlCache();
