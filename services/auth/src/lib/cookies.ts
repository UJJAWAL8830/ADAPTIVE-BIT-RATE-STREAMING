import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

const secure = env.COOKIE_SECURE === "true";
const baseCookie: CookieOptions = {
  httpOnly: true,
  secure,
  sameSite: secure ? "none" : "lax",
};

const accessCookie: CookieOptions = { ...baseCookie, path: "/", maxAge: 15 * 60 * 1000 };
const refreshCookie: CookieOptions = { ...baseCookie, path: "/auth", maxAge: 7 * 24 * 60 * 60 * 1000 };
const oauthCookie: CookieOptions = { ...baseCookie, sameSite: "lax", path: "/auth/google", maxAge: 10 * 60 * 1000 };

export function setAuthCookies(res: Response, tokens: { accessToken: string; refreshToken: string }) {
  res.cookie("access_token", tokens.accessToken, accessCookie);
  res.cookie("refresh_token", tokens.refreshToken, refreshCookie);
}

export function clearAuthCookies(res: Response) {
  res.clearCookie("access_token", { ...baseCookie, path: "/" });
  res.clearCookie("refresh_token", { ...baseCookie, path: "/auth" });
}

export function setOAuthStateCookie(res: Response, state: string) {
  res.cookie("oauth_state", state, oauthCookie);
}

export function clearOAuthStateCookie(res: Response) {
  res.clearCookie("oauth_state", { ...baseCookie, sameSite: "lax", path: "/auth/google" });
}
