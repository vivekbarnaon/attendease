import { context, trace } from "@opentelemetry/api";
import pino from "pino";
import { env } from "./env.js";

const level =
  env.NODE_ENV === "test"
    ? "silent"
    : env.NODE_ENV === "production"
      ? "info"
      : "debug";

/**
 * Shared structured JSON logger for stdout/stderr (Docker & k3s/k9s friendly).
 */
export const logger = pino({
  level,
  base: {
    service: "attendease-backend",
    env: env.NODE_ENV,
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
    ],
    censor: "[REDACTED]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  mixin() {
    const spanContext = trace.getSpan(context.active())?.spanContext();
    if (!spanContext) {
      return {};
    }
    return {
      trace_id: spanContext.traceId,
      span_id: spanContext.spanId,
    };
  },
});
