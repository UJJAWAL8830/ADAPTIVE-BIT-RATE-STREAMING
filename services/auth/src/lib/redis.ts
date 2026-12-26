import crypto from "node:crypto";
import { createClient } from "redis";
import { env } from "../config/env.js";
import { createLogger } from "@hls/shared/logger";

const logger = createLogger("auth-service");
export const redis = createClient({ url: env.REDIS_URL });
redis.on("error", error => logger.error({ err: error }, "Redis error"));

const refreshKey = (userId: string, tokenId: string) => `refresh:${userId}:${tokenId}`;
const digest = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

export async function storeRefreshToken(userId: string, tokenId: string, token: string) {
  await redis.set(refreshKey(userId, tokenId), digest(token), { EX: 7 * 24 * 60 * 60 });
}

export async function consumeRefreshToken(userId: string, tokenId: string, token: string) {
  const result = await redis.eval(
    "if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end",
    { keys: [refreshKey(userId, tokenId)], arguments: [digest(token)] },
  );
  return result === 1;
}

export async function revokeRefreshToken(userId: string, tokenId: string) {
  await redis.del(refreshKey(userId, tokenId));
}

export type OAuthState = { flow: "login" } | { flow: "link"; userId: string };
export async function createOAuthState(state: OAuthState) {
  const nonce = crypto.randomBytes(32).toString("hex");
  await redis.set(`oauth-state:${nonce}`, JSON.stringify(state), { EX: 10 * 60 });
  return nonce;
}

export async function consumeOAuthState(nonce: string): Promise<OAuthState | null> {
  if (!/^[a-f0-9]{64}$/.test(nonce)) return null;
  const value = await redis.getDel(`oauth-state:${nonce}`);
  return value ? JSON.parse(value) as OAuthState : null;
}
