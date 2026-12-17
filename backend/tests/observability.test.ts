import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, it } from "node:test";

process.env.NODE_ENV = "test";
delete process.env.OTEL_EXPORTER_OTLP_ENDPOINT;

const { default: app } = await import("../src/app.js");
const { initTelemetry } = await import("../src/observability/telemetry.js");

describe("Observability (/metrics & OpenTelemetry safety)", () => {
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

  it("is a safe no-op when OTEL_EXPORTER_OTLP_ENDPOINT is unset", () => {
    assert.equal(initTelemetry(), false);
  });

  it("exposes Prometheus metrics internally at GET /metrics", async () => {
    const { port } = server.address() as AddressInfo;

    // Trigger one API request first so HTTP RED metrics are populated
    await fetch(`http://127.0.0.1:${port}/api/health`);

    const res = await fetch(`http://127.0.0.1:${port}/metrics`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");

    const body = await res.text();
    assert.match(body, /attendease_http_requests_total/);
    assert.match(body, /attendease_http_request_duration_seconds/);
    assert.match(body, /attendease_nodejs_eventloop_lag/);
  });

  it("blocks /metrics with 404 when accessed through Cloudflare headers", async () => {
    const { port } = server.address() as AddressInfo;

    const res = await fetch(`http://127.0.0.1:${port}/metrics`, {
      headers: { "cf-ray": "test-ray-id" },
    });
    assert.equal(res.status, 404);
  });
});
