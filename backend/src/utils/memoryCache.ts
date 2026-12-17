import { cacheOperationsTotal } from "../observability/metrics.js";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Bounded in-memory TTL cache for single-instance Node.js deployments.
 * Keeps memory usage predictable on resource-constrained hosts.
 */
export class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly defaultTtlMs: number;
  private readonly maxEntries: number;
  private readonly metricName?: string;

  constructor(defaultTtlMs: number, maxEntries = 500, metricName?: string) {
    this.defaultTtlMs = defaultTtlMs;
    this.maxEntries = maxEntries;
    this.metricName = metricName;
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      if (this.metricName) {
        cacheOperationsTotal.inc({ cache: this.metricName, result: "miss" });
      }
      return undefined;
    }

    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      if (this.metricName) {
        cacheOperationsTotal.inc({ cache: this.metricName, result: "miss" });
      }
      return undefined;
    }

    if (this.metricName) {
      cacheOperationsTotal.inc({ cache: this.metricName, result: "hit" });
    }
    return entry.value;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs): void {
    if (ttlMs <= 0) {
      this.store.delete(key);
      return;
    }

    // Evict oldest entry if at capacity and inserting a new key
    if (!this.store.has(key) && this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  delete(key: string): void {
    if (this.store.delete(key) && this.metricName) {
      cacheOperationsTotal.inc({
        cache: this.metricName,
        result: "invalidate",
      });
    }
  }

  deleteByPrefix(prefix: string): void {
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.delete(key);
      }
    }
  }

  clear(): void {
    if (this.store.size > 0 && this.metricName) {
      cacheOperationsTotal.inc({
        cache: this.metricName,
        result: "invalidate",
      });
    }
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}
