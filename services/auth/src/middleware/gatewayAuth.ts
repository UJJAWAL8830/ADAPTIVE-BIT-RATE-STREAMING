import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { sendFailure } from "@hls/shared/http";
import { env } from "../config/env.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Verifies that requests arrive from the API gateway with the shared internal key
 * and enforces the allowed origin for state-changing requests.
 */
export function gatewayAuth(req: Request, res: Response, next: NextFunction) {
  const supplied = req.header("x-internal-key") || "";
  const expected = Buffer.from(env.INTERNAL_API_KEY);
  const actual = Buffer.from(supplied);

  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
    return sendFailure(res, 403, "Gateway access required");
  }

  const origin = req.header("origin");
  if (origin && origin !== env.APP_ORIGIN && !SAFE_METHODS.has(req.method)) {
    return sendFailure(res, 403, "Origin not allowed");
  }

  next();
}
