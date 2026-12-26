import bcrypt from "bcrypt";
import { HttpError } from "@hls/shared/http";
import { userRepository } from "../repositories/user.repository.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../lib/jwt.js";
import { consumeRefreshToken, revokeRefreshToken, storeRefreshToken } from "../lib/redis.js";
import type { User } from "../db/schema.js";

const publicUser = (user: User) => ({ id: user.id, email: user.email, name: user.name });

async function issueTokens(user: User) {
  const identity = { userId: user.id, email: user.email };
  const accessToken = signAccessToken(identity);
  const { token: refreshToken, tokenId } = signRefreshToken(identity);
  await storeRefreshToken(user.id, tokenId, refreshToken);
  return { user: publicUser(user), accessToken, refreshToken };
}

export const authService = {
  async register(input: { email: string; name: string; password: string }) {
    if (await userRepository.findByEmail(input.email)) throw new HttpError(409, "Email already registered");
    const passwordHash = await bcrypt.hash(input.password, 12);
    try {
      const user = await userRepository.createLocalUser({ ...input, passwordHash });
      return issueTokens(user);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "23505") {
        throw new HttpError(409, "Email already registered");
      }
      throw error;
    }
  },

  async verifyLocal(email: string, password: string) {
    const user = await userRepository.findByEmail(email);
    if (!user?.passwordHash || !await bcrypt.compare(password, user.passwordHash)) return null;
    return user;
  },

  issueTokens,

  async refresh(token: string) {
    let claims;
    try { claims = verifyRefreshToken(token); }
    catch { throw new HttpError(401, "Invalid refresh token"); }
    const consumed = await consumeRefreshToken(claims.userId, claims.tokenId, token);
    if (!consumed) throw new HttpError(401, "Refresh token expired or revoked");
    const user = await userRepository.findById(claims.userId);
    if (!user) throw new HttpError(401, "User no longer exists");
    return issueTokens(user);
  },

  async logout(token?: string) {
    if (!token) return;
    let claims;
    try { claims = verifyRefreshToken(token); }
    catch { return; }
    await revokeRefreshToken(claims.userId, claims.tokenId);
  },

  async setPassword(userId: string, password: string) {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await userRepository.setPasswordHash(userId, passwordHash);
    if (!user) throw new HttpError(409, "Password already set or user missing");
    return publicUser(user);
  },

  async googleSignIn(identity: { googleId: string; email: string; name: string }) {
    try {
      const result = await userRepository.upsertOAuthUser({
        provider: "google", providerAccountId: identity.googleId,
        email: identity.email, name: identity.name,
      });
      if (result.kind === "link_required") {
        throw new HttpError(409, "This email already has an account. Sign in and link Google explicitly.");
      }
      return issueTokens(result.user);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "23505") {
        const linked = await userRepository.findByProviderAccount("google", identity.googleId);
        if (linked) return issueTokens(linked);
        throw new HttpError(409, "This email already has an account. Sign in and link Google explicitly.");
      }
      throw error;
    }
  },

  async linkGoogle(userId: string, googleId: string) {
    const linked = await userRepository.linkOAuthAccount(userId, "google", googleId);
    if (!linked) throw new HttpError(409, "Google account is already linked elsewhere");
  },
};
