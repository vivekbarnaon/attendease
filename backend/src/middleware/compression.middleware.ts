import zlib from "node:zlib";
import compression from "compression";
import type { Request, Response } from "express";

const ALREADY_COMPRESSED_PREFIXES = [
  "image/",
  "video/",
  "audio/",
  "font/",
];

const ALREADY_COMPRESSED_TYPES = new Set([
  "application/zip",
  "application/gzip",
  "application/x-gzip",
  "application/x-brotli",
  "application/pdf",
  "application/octet-stream",
]);

function isAlreadyCompressedOrStreaming(contentType: string): boolean {
  const normalized = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!normalized) {
    return false;
  }

  if (normalized === "text/event-stream") {
    return true;
  }

  if (ALREADY_COMPRESSED_TYPES.has(normalized)) {
    return true;
  }

  return ALREADY_COMPRESSED_PREFIXES.some((prefix) =>
    normalized.startsWith(prefix)
  );
}

/**
 * Custom compression filter that skips SSE streams, opt-out requests,
 * and already-compressed binary media formats.
 */
export function shouldCompressResponse(req: Request, res: Response): boolean {
  if (req.headers["x-no-compression"]) {
    return false;
  }

  const contentType = String(res.getHeader("Content-Type") ?? "");
  if (isAlreadyCompressedOrStreaming(contentType)) {
    return false;
  }

  return compression.filter(req, res);
}

/**
 * Production HTTP response compression middleware (Gzip + Brotli).
 *
 * - threshold: 1024 bytes (1 KB) to avoid compressing tiny payloads
 * - level: 6 (balanced gzip CPU vs. ratio)
 * - brotli quality: 4 (fast dynamic JSON compression without CPU spikes)
 */
export const compressionMiddleware = compression({
  threshold: 1024,
  level: 6,
  brotli: {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
    },
  },
  filter: shouldCompressResponse,
});
