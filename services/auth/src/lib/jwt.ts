import crypto from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";

export type TokenIdentity = { userId: string; email: string };
type TokenClaims = TokenIdentity & { type: "access" | "refresh"; tokenId?: string };

const common = { issuer: "hls-auth", audience: "hls-platform", algorithm: "HS256" as const };

export function signAccessToken(identity: TokenIdentity) {
  return jwt.sign({ ...identity, type: "access" }, env.JWT_ACCESS_SECRET, {
    ...common, expiresIn: "15m",
  });
}

export function signRefreshToken(identity: TokenIdentity) {
  const tokenId = crypto.randomUUID();
  const token = jwt.sign({ ...identity, type: "refresh" }, env.JWT_REFRESH_SECRET, {
    ...common, jwtid: tokenId, expiresIn: "7d",
  });
  return { token, tokenId };
}

function verify(token: string, secret: string, type: TokenClaims["type"]) {
  const claims = jwt.verify(token, secret, {
    issuer: common.issuer, audience: common.audience, algorithms: ["HS256"],
  }) as JwtPayload & Partial<TokenClaims>;
  if (claims.type !== type || typeof claims.userId !== "string" || typeof claims.email !== "string") {
    throw new Error("Invalid token claims");
  }
  return claims as JwtPayload & TokenClaims;
}

export const verifyAccessToken = (token: string) => verify(token, env.JWT_ACCESS_SECRET, "access");
export function verifyRefreshToken(token: string) {
  const claims = verify(token, env.JWT_REFRESH_SECRET, "refresh");
  if (typeof claims.jti !== "string") throw new Error("Missing refresh token ID");
  return { ...claims, tokenId: claims.jti };
}
