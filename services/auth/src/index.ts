import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createLogger } from "@hls/shared/logger";
import { createErrorHandler, sendSuccess } from "@hls/shared/http";
import { env } from "./config/env.js";
import { passport } from "./config/passport.js";
import { pool } from "./db/index.js";
import { redis } from "./lib/redis.js";
import { gatewayAuth } from "./middleware/gatewayAuth.js";
import authRoutes from "./routes/auth.routes.js";

const logger = createLogger("auth-service");
const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: env.APP_ORIGIN, credentials: true }));
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());
app.use(passport.initialize());

app.get("/health", (_req, res) => sendSuccess(res, { status: "ok", service: "auth-service" }));
app.use("/auth", gatewayAuth, authRoutes);
app.use(createErrorHandler(logger));

async function start() {
  await pool.query("SELECT 1");
  await redis.connect();
  const server = app.listen(env.PORT, () => logger.info({ port: env.PORT }, "Auth service started"));
  const shutdown = async () => {
    server.close();
    await Promise.allSettled([redis.quit(), pool.end()]);
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch(error => {
  logger.fatal({ err: error }, "Auth service failed to start");
  process.exitCode = 1;
});
