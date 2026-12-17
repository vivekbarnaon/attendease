import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { getAllowedOrigins } from "./config/env.js";
import { AppError } from "./utils/AppError.js";
import apiRouter from "./routes/index.js";
import { csrfOriginCheck } from "./middleware/csrf.middleware.js";
import { cacheControlMiddleware } from "./middleware/cache.middleware.js";
import { compressionMiddleware } from "./middleware/compression.middleware.js";
import { requestLogger } from "./middleware/logger.middleware.js";
import {
  metricsHandler,
  metricsMiddleware,
} from "./observability/metrics.js";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware.js";

const app = express();

// Trust first proxy when deployed behind Render or another reverse proxy
app.set("trust proxy", 1);

app.use(requestLogger);
app.use(metricsMiddleware);

app.use(helmet());

const allowedOrigins = getAllowedOrigins();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError("Origin not allowed by CORS.", 403));
    },
    credentials: true,
  })
);

app.use(compressionMiddleware);
app.use(cacheControlMiddleware);

const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiRateLimiter);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.get("/metrics", metricsHandler);
app.use("/api", csrfOriginCheck);

app.use("/api", apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
