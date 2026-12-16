import crypto from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { pinoHttp } from "pino-http";
import { logger } from "../config/logger.js";

/**
 * HTTP request/response logging middleware powered by pino-http.
 */
export const requestLogger = pinoHttp({
  logger,
  genReqId(req: IncomingMessage, res: ServerResponse) {
    const existing = req.headers["x-request-id"];
    const id =
      typeof existing === "string" && existing.trim().length > 0
        ? existing.trim()
        : crypto.randomUUID();
    res.setHeader("x-request-id", id);
    return id;
  },
  customLogLevel(req: IncomingMessage, res: ServerResponse, err?: Error) {
    if (req.url === "/api/health" && res.statusCode < 400 && !err) {
      return "silent";
    }
    if (res.statusCode >= 500 || err) {
      return "error";
    }
    if (res.statusCode >= 400) {
      return "warn";
    }
    return "info";
  },
  customSuccessMessage(req: IncomingMessage, res: ServerResponse) {
    return `${req.method ?? "REQ"} ${req.url ?? "/"} -> ${res.statusCode}`;
  },
  customErrorMessage(req: IncomingMessage, res: ServerResponse, err: Error) {
    return `${req.method ?? "REQ"} ${req.url ?? "/"} -> ${res.statusCode} (${err.message})`;
  },
});
