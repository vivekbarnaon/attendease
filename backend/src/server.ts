import { initTelemetry, shutdownTelemetry } from "./observability/telemetry.js";

// Initialize OpenTelemetry before importing Express/HTTP/pg modules
initTelemetry();

const [{ env }, { logger }, { default: app }] = await Promise.all([
  import("./config/env.js"),
  import("./config/logger.js"),
  import("./app.js"),
]);

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV },
    `AttendEase API server running on http://localhost:${env.PORT}`
  );
});

const shutdown = (signal: string) => {
  logger.info({ signal }, "Shutting down server gracefully...");
  server.close(() => {
    void shutdownTelemetry().finally(() => {
      process.exit(0);
    });
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
