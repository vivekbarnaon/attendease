import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import type { Request } from "express";

process.env.NODE_ENV = "test";

const { default: app } = await import("../src/app.js");
const { resolveCacheControlHeader } = await import(
  "../src/middleware/cache.middleware.js"
);
const { TtlCache } = await import("../src/utils/memoryCache.js");

function makeMockReq(method: string, path: string): Request {
  return { method, path } as unknown as Request;
}

describe("Cache-Control policy & TtlCache", () => {
  let server: http.Server;

  before(async () => {
    await new Promise<void>((resolve) => {
      server = app.listen(0, "127.0.0.1", resolve);
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  it("assigns no-store to health, auth, notifications, today attendance, and mutations", () => {
    assert.equal(resolveCacheControlHeader(makeMockReq("GET", "/api/health")), "no-store");
    assert.equal(resolveCacheControlHeader(makeMockReq("GET", "/api/auth/me")), "no-store");
    assert.equal(resolveCacheControlHeader(makeMockReq("POST", "/api/auth/login")), "no-store");
    assert.equal(
      resolveCacheControlHeader(makeMockReq("GET", "/api/notifications/unread-count")),
      "no-store"
    );
    assert.equal(
      resolveCacheControlHeader(makeMockReq("GET", "/api/attendance/me/today")),
      "no-store"
    );
    assert.equal(
      resolveCacheControlHeader(makeMockReq("PATCH", "/api/attendance/policy")),
      "no-store"
    );
  });

  it("assigns private, max-age=300 to policy and leave types GET endpoints", () => {
    assert.equal(
      resolveCacheControlHeader(makeMockReq("GET", "/api/attendance/policy")),
      "private, max-age=300"
    );
    assert.equal(
      resolveCacheControlHeader(makeMockReq("GET", "/api/leave/types")),
      "private, max-age=300"
    );
  });

  it("assigns private, no-cache to other authenticated GET endpoints", () => {
    assert.equal(
      resolveCacheControlHeader(makeMockReq("GET", "/api/admin/overview")),
      "private, no-cache"
    );
    assert.equal(
      resolveCacheControlHeader(makeMockReq("GET", "/api/reports/attendance")),
      "private, no-cache"
    );
  });

  it("emits Cache-Control headers on live Express responses and supports 304 ETag", async () => {
    const { port } = server.address() as AddressInfo;

    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.headers.get("cache-control"), "no-store");

    const etag = healthRes.headers.get("etag");
    assert.ok(etag);

    const notModifiedRes = await new Promise<{ statusCode: number }>(
      (resolve, reject) => {
        const req = http.request(
          {
            hostname: "127.0.0.1",
            port,
            path: "/api/health",
            method: "GET",
            headers: { "If-None-Match": etag },
          },
          (res) => {
            res.resume();
            res.on("end", () => resolve({ statusCode: res.statusCode ?? 0 }));
          }
        );
        req.on("error", reject);
        req.end();
      }
    );
    assert.equal(notModifiedRes.statusCode, 304);

    const unauthRes = await fetch(`http://127.0.0.1:${port}/api/admin/overview`);
    assert.equal(unauthRes.status, 401);
    assert.equal(unauthRes.headers.get("cache-control"), "private, no-cache");
  });

  it("expires, evicts, and invalidates TtlCache entries properly", async () => {
    const cache = new TtlCache<string>(50, 2);
    cache.set("k1", "v1");
    cache.set("k2", "v2");
    assert.equal(cache.get("k1"), "v1");
    assert.equal(cache.get("k2"), "v2");

    // Exceeding maxEntries=2 evicts oldest key ("k1")
    cache.set("k3", "v3");
    assert.equal(cache.get("k1"), undefined);
    assert.equal(cache.get("k3"), "v3");

    // Explicit invalidation
    cache.delete("k2");
    assert.equal(cache.get("k2"), undefined);

    // TTL expiration
    await new Promise((r) => setTimeout(r, 65));
    assert.equal(cache.get("k3"), undefined);
  });
});
