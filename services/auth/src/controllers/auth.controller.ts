import type { NextFunction, Request, Response } from "express";
import { sendFailure, sendSuccess } from "@hls/shared/http";
import { passport, googleEnabled, type GoogleIdentity } from "../config/passport.js";
import { env } from "../config/env.js";
import { authService } from "../services/auth.service.js";
import { createOAuthState, consumeOAuthState } from "../lib/redis.js";
import {
  clearAuthCookies,
  clearOAuthStateCookie,
  setAuthCookies,
  setOAuthStateCookie,
} from "../lib/cookies.js";
import type { AuthenticatedRequest } from "../middleware/requireAuth.js";
import { userRepository } from "../repositories/user.repository.js";
import { loginSchema, passwordSchema, registerSchema } from "../validators/auth.validator.js";
import type { User } from "../db/schema.js";

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) return sendFailure(res, 400, "Valid email, name, and password (8+ characters) required");
      const tokens = await authService.register(parsed.data);
      setAuthCookies(res, tokens);
      return sendSuccess(res, { user: tokens.user }, 201);
    } catch (error) { next(error); }
  },

  login(req: Request, res: Response, next: NextFunction) {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return sendFailure(res, 400, "Email and password required");
    passport.authenticate("local", { session: false }, async (error: unknown, user: unknown) => {
      try {
        if (error) throw error;
        if (!user) return sendFailure(res, 401, "Invalid credentials");
        const tokens = await authService.issueTokens(user as User);
        setAuthCookies(res, tokens);
        return sendSuccess(res, { user: tokens.user });
      } catch (caught) { next(caught); }
    })(req, res, next);
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refresh_token as string | undefined;
      if (!token) return sendFailure(res, 401, "Refresh token required");
      const tokens = await authService.refresh(token);
      setAuthCookies(res, tokens);
      return sendSuccess(res, { user: tokens.user });
    } catch (error) { clearAuthCookies(res); next(error); }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logout(req.cookies?.refresh_token as string | undefined);
      clearAuthCookies(res);
      return sendSuccess(res, { message: "Logged out" });
    } catch (error) { next(error); }
  },

  async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = await userRepository.findById(req.userId!);
      if (!user) return sendFailure(res, 401, "User no longer exists");
      return sendSuccess(res, { user: { id: user.id, email: user.email, name: user.name } });
    } catch (error) { next(error); }
  },

  async setPassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const parsed = passwordSchema.safeParse(req.body);
      if (!parsed.success) return sendFailure(res, 400, "Password must be 8 to 128 characters");
      const user = await authService.setPassword(req.userId!, parsed.data.password);
      return sendSuccess(res, { user });
    } catch (error) { next(error); }
  },

  async googleStart(req: Request, res: Response, next: NextFunction) {
    try {
      if (!googleEnabled) return sendFailure(res, 503, "Google sign-in is not configured");
      const state = await createOAuthState({ flow: "login" });
      setOAuthStateCookie(res, state);
      passport.authenticate("google", { scope: ["profile", "email"], state, session: false })(req, res, next);
    } catch (error) { next(error); }
  },

  async googleLinkStart(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!googleEnabled) return sendFailure(res, 503, "Google sign-in is not configured");
      const state = await createOAuthState({ flow: "link", userId: req.userId! });
      setOAuthStateCookie(res, state);
      passport.authenticate("google", { scope: ["profile", "email"], state, session: false })(req, res, next);
    } catch (error) { next(error); }
  },

  async googleCallback(req: Request, res: Response, next: NextFunction) {
    try {
      if (!googleEnabled) return sendFailure(res, 503, "Google sign-in is not configured");
      const nonce = String(req.query.state || "");
      if (!nonce || nonce !== req.cookies?.oauth_state) return sendFailure(res, 401, "Invalid Google state");
      clearOAuthStateCookie(res);
      const state = await consumeOAuthState(nonce);
      if (!state) return sendFailure(res, 401, "Invalid or expired Google state");
      passport.authenticate("google", { session: false }, async (error: unknown, identity: unknown) => {
        try {
          if (error) throw error;
          if (!identity) return sendFailure(res, 401, "Google sign-in failed");
          const google = identity as GoogleIdentity;
          if (state.flow === "link") {
            await authService.linkGoogle(state.userId, google.googleId);
            return res.redirect(env.APP_ORIGIN);
          }
          const tokens = await authService.googleSignIn(google);
          setAuthCookies(res, tokens);
          return res.redirect(env.APP_ORIGIN);
        } catch (caught) { next(caught); }
      })(req, res, next);
    } catch (error) { next(error); }
  },
};
