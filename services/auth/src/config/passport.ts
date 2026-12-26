import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Strategy as GoogleStrategy, type Profile } from "passport-google-oauth20";
import { authService } from "../services/auth.service.js";
import { env } from "./env.js";

export type GoogleIdentity = { googleId: string; email: string; name: string };

passport.use(new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
  try {
    done(null, await authService.verifyLocal(email, password) || false);
  } catch (error) {
    done(error);
  }
}));

export const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
if (googleEnabled) {
  passport.use(new GoogleStrategy({
    clientID: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    callbackURL: env.GOOGLE_CALLBACK_URL,
  }, (_accessToken, _refreshToken, profile: Profile, done) => {
    const raw = profile._json as { email_verified?: boolean } | undefined;
    const email = profile.emails?.[0]?.value;
    if (!email || raw?.email_verified !== true) {
      return done(null, false, { message: "Verified Google email required" });
    }
    return done(null, {
      googleId: profile.id,
      email: email.toLowerCase(),
      name: profile.displayName || email.split("@")[0],
    } satisfies GoogleIdentity);
  }));
}

export { passport };
