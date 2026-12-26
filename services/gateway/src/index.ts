import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { createProxyMiddleware } from "http-proxy-middleware";
import { createLogger } from "@hls/shared/logger";
import { createErrorHandler, sendFailure, sendSuccess } from "@hls/shared/http";
import { env } from "./config/env.js";

const logger = createLogger("api-gateway");
const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: env.APP_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use((req, _res, next) => {
  delete req.headers["x-internal-key"];
  delete req.headers["x-user-id"];
  delete req.headers["x-user-email"];
  next();
});

app.get("/health", (_req, res) =>
  sendSuccess(res, { status: "ok", service: "api-gateway" }),
);

app.use("/api", (req, res, next) => {
  const origin = req.header("origin");
  if (
    origin &&
    origin !== env.APP_ORIGIN &&
    !["GET", "HEAD", "OPTIONS"].includes(req.method)
  ) {
    return sendFailure(res, 403, "Origin not allowed");
  }
  const token =
    req.header("authorization")?.match(/^Bearer (.+)$/i)?.[1] ||
    req.cookies?.access_token;
  if (!token) return sendFailure(res, 401, "Access token required");
  try {
    const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      issuer: "hls-auth",
      audience: "hls-platform",
    }) as JwtPayload & { userId?: string; email?: string; type?: string };
    if (
      claims.type !== "access" ||
      typeof claims.userId !== "string" ||
      typeof claims.email !== "string"
    ) {
      return sendFailure(res, 401, "Invalid access token");
    }
    req.headers["x-user-id"] = claims.userId;
    req.headers["x-user-email"] = claims.email;
    next();
  } catch {
    return sendFailure(res, 401, "Invalid or expired access token");
  }
});

app.use(
  createProxyMiddleware({
    pathFilter: "/auth",
    target: env.AUTH_SERVICE_URL,
    changeOrigin: true,
    on: {
      proxyReq: (proxyReq) =>
        proxyReq.setHeader("x-internal-key", env.INTERNAL_API_KEY),
    },
  }),
);
app.use(
  createProxyMiddleware({
    pathFilter: "/api",
    target: env.UPLOAD_SERVICE_URL,
    changeOrigin: true,
    on: {
      proxyReq: (proxyReq, req) => {
        proxyReq.setHeader("x-internal-key", env.INTERNAL_API_KEY);
        if (req.headers["x-user-id"])
          proxyReq.setHeader("x-user-id", req.headers["x-user-id"]);
        if (req.headers["x-user-email"])
          proxyReq.setHeader("x-user-email", req.headers["x-user-email"]);
      },
    },
  }),
);
app.use((_req, res) => sendFailure(res, 404, "Route not found"));
app.use(createErrorHandler(logger));

app.listen(env.PORT, () =>
  logger.info({ port: env.PORT }, "API gateway started"),
);
