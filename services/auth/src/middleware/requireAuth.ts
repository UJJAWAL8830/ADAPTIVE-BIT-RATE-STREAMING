import type { NextFunction, Request, Response } from "express";
import { HttpError } from "@hls/shared/http";
import { verifyAccessToken } from "../lib/jwt.js";

export interface AuthenticatedRequest extends Request {
  userId?: string;
}

export function extractAccessToken(req: Request): string | undefined {
  const bearer = req.header("authorization")?.match(/^Bearer (.+)$/i)?.[1];
  return bearer || (req.cookies?.access_token as string | undefined);
}

/**
 * Extracts and verifies the JWT access token, attaching `req.userId`.
 */
export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = extractAccessToken(req);
  if (!token) {
    return next(new HttpError(401, "Access token required"));
  }
  try {
    req.userId = verifyAccessToken(token).userId;
    return next();
  } catch {
    return next(new HttpError(401, "Invalid or expired access token"));
  }
}
