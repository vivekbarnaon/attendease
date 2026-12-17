import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";
import zlib from "node:zlib";
import express from "express";

process.env.NODE_ENV = "test";

const { default: app } = await import("../src/app.js");
const { compressionMiddleware } = await import(
  "../src/middleware/compression.middleware.js"
);

interface HttpResponse {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: Buffer;
}

function requestRaw(
  server: http.Server,
  path: string,
  headers: Record<string, string> = {}
): Promise<HttpResponse> {
  const { port } = server.address() as AddressInfo;

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method: "GET",
        headers,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );

    req.on("error", reject);
    req.end();
  });
}

describe("HTTP response compression middleware", () => {
  let appServer: http.Server;
  let edgeServer: http.Server;

  before(async () => {
    await new Promise<void>((resolve) => {
      appServer = app.listen(0, "127.0.0.1", resolve);
    });

    const edgeApp = express();
    edgeApp.use(compressionMiddleware);

    edgeApp.get("/large-json", (_req, res) => {
      res.json({
        success: true,
        items: Array.from({ length: 40 }, (_, i) => ({
          id: i + 1,
          name: `Employee ${i + 1}`,
          department: "Engineering",
          status: "PRESENT",
        })),
      });
    });

    edgeApp.get("/sse", (_req, res) => {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache");
      res.write(`data: ${"x".repeat(1500)}\n\n`);
      res.end();
    });

    edgeApp.get("/binary", (_req, res) => {
      res.setHeader("Content-Type", "image/png");
      res.send(Buffer.alloc(2048, 0x89));
    });

    await new Promise<void>((resolve) => {
      edgeServer = edgeApp.listen(0, "127.0.0.1", resolve);
    });
  });

  after(async () => {
    await Promise.all([
      new Promise<void>((resolve, reject) =>
        appServer.close((err) => (err ? reject(err) : resolve()))
      ),
      new Promise<void>((resolve, reject) =>
        edgeServer.close((err) => (err ? reject(err) : resolve()))
      ),
    ]);
  });

  it("compresses >= 1 KB JSON responses with gzip when requested", async () => {
    const res = await requestRaw(edgeServer, "/large-json", {
      "Accept-Encoding": "gzip",
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-encoding"], "gzip");
    assert.match(String(res.headers["vary"] ?? ""), /Accept-Encoding/i);

    const decompressed = zlib.gunzipSync(res.body);
    const parsed = JSON.parse(decompressed.toString("utf8")) as {
      success: boolean;
      items: unknown[];
    };

    assert.equal(parsed.success, true);
    assert.equal(parsed.items.length, 40);
    assert.ok(res.body.length < decompressed.length);
  });

  it("compresses >= 1 KB JSON responses with brotli when requested", async () => {
    const res = await requestRaw(edgeServer, "/large-json", {
      "Accept-Encoding": "br",
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-encoding"], "br");
    assert.match(String(res.headers["vary"] ?? ""), /Accept-Encoding/i);

    const decompressed = zlib.brotliDecompressSync(res.body);
    const parsed = JSON.parse(decompressed.toString("utf8")) as {
      success: boolean;
      items: unknown[];
    };

    assert.equal(parsed.success, true);
    assert.equal(parsed.items.length, 40);
    assert.ok(res.body.length < decompressed.length);
  });

  it("serves valid uncompressed JSON when Accept-Encoding is omitted", async () => {
    const res = await requestRaw(edgeServer, "/large-json");

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-encoding"], undefined);

    const parsed = JSON.parse(res.body.toString("utf8")) as {
      success: boolean;
      items: unknown[];
    };
    assert.equal(parsed.success, true);
    assert.equal(parsed.items.length, 40);
  });

  it("does not compress small responses below the 1 KB threshold", async () => {
    const res = await requestRaw(appServer, "/api/health", {
      "Accept-Encoding": "gzip, br",
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["content-encoding"], undefined);

    const parsed = JSON.parse(res.body.toString("utf8")) as {
      success: boolean;
      message: string;
    };
    assert.equal(parsed.success, true);
    assert.equal(parsed.message, "AttendEase API is running");
  });

  it("compresses large JSON error responses on the Express app and preserves valid JSON", async () => {
    const longPath = `/api/nonexistent-${"a".repeat(1300)}`;
    const res = await requestRaw(appServer, longPath, {
      "Accept-Encoding": "gzip",
    });

    assert.equal(res.statusCode, 404);
    assert.equal(res.headers["content-encoding"], "gzip");

    const parsed = JSON.parse(
      zlib.gunzipSync(res.body).toString("utf8")
    ) as { success: boolean; message: string };
    assert.equal(parsed.success, false);
    assert.ok(parsed.message.startsWith("Route not found: GET"));
  });

  it("preserves existing auth error responses without breaking middleware order", async () => {
    const res = await requestRaw(appServer, "/api/admin/overview", {
      "Accept-Encoding": "gzip, br",
    });

    assert.equal(res.statusCode, 401);
    assert.equal(res.headers["content-encoding"], undefined);

    const parsed = JSON.parse(res.body.toString("utf8")) as {
      success: boolean;
    };
    assert.equal(parsed.success, false);
  });

  it("skips compression for SSE streams, binary formats, and x-no-compression", async () => {
    const sseRes = await requestRaw(edgeServer, "/sse", {
      "Accept-Encoding": "gzip, br",
    });
    assert.equal(sseRes.statusCode, 200);
    assert.equal(sseRes.headers["content-encoding"], undefined);
    assert.ok(sseRes.body.toString("utf8").startsWith("data: "));

    const binRes = await requestRaw(edgeServer, "/binary", {
      "Accept-Encoding": "gzip, br",
    });
    assert.equal(binRes.statusCode, 200);
    assert.equal(binRes.headers["content-encoding"], undefined);
    assert.equal(binRes.body.length, 2048);

    const optOutRes = await requestRaw(edgeServer, "/large-json", {
      "Accept-Encoding": "gzip, br",
      "x-no-compression": "1",
    });
    assert.equal(optOutRes.statusCode, 200);
    assert.equal(optOutRes.headers["content-encoding"], undefined);
  });
});
