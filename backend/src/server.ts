import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import app from "./app.js";

const server = app.listen(env.PORT, () => {
  logger.info(
    { port: env.PORT, env: env.NODE_ENV },
    `AttendEase API server running on http://localhost:${env.PORT}`
  );
});

const shutdown = (signal: string) => {
  logger.info({ signal }, "Shutting down server gracefully...");
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
