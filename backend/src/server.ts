import { env } from "./config/env.js";
import app from "./app.js";

const server = app.listen(env.PORT, () => {
  console.log(
    `AttendEase API server running on http://localhost:${env.PORT} (${env.NODE_ENV})`
  );
});

const shutdown = (signal: string) => {
  console.log(`Received ${signal}. Shutting down server gracefully...`);
  server.close(() => {
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
