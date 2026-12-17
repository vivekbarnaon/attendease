import type { NextFunction, Request, Response } from "express";
import client from "prom-client";

export const metricsRegistry = new client.Registry();

metricsRegistry.setDefaultLabels({
  service: "attendease-backend",
});

client.collectDefaultMetrics({
  register: metricsRegistry,
  prefix: "attendease_",
});

export const httpRequestsTotal = new client.Counter({
  name: "attendease_http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"] as const,
  registers: [metricsRegistry],
});

export const httpRequestDurationSeconds = new client.Histogram({
  name: "attendease_http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "status_code"] as const,
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [metricsRegistry],
});

export const httpRequestsInFlight = new client.Gauge({
  name: "attendease_http_requests_in_flight",
  help: "Current number of in-flight HTTP requests",
  registers: [metricsRegistry],
});

export const cacheOperationsTotal = new client.Counter({
  name: "attendease_cache_operations_total",
  help: "In-memory TTL cache operations",
  labelNames: ["cache", "result"] as const,
  registers: [metricsRegistry],
});

function resolveRouteLabel(req: Request): string {
  const routePath =
    typeof req.route?.path === "string" ? req.route.path : undefined;
  if (routePath) {
    return `${req.baseUrl}${routePath}` || "/";
  }
  if (req.path === "/api/health" || req.originalUrl === "/api/health") {
    return "/api/health";
  }
  return "unmatched";
}

export function metricsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.path === "/metrics") {
    next();
    return;
  }

  const endTimer = httpRequestDurationSeconds.startTimer();
  httpRequestsInFlight.inc();

  res.on("finish", () => {
    httpRequestsInFlight.dec();
    const labels = {
      method: req.method,
      route: resolveRouteLabel(req),
      status_code: String(res.statusCode),
    };
    httpRequestsTotal.inc(labels);
    endTimer(labels);
  });

  next();
}

export async function metricsHandler(
  req: Request,
  res: Response
): Promise<void> {
  // Never expose internal Prometheus metrics through Cloudflare Tunnel
  if (req.headers["cf-ray"] || req.headers["cf-connecting-ip"]) {
    res.status(404).json({
      success: false,
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    });
    return;
  }

  res.setHeader("Content-Type", metricsRegistry.contentType);
  res.setHeader("Cache-Control", "no-store");
  res.status(200).send(await metricsRegistry.metrics());
}
