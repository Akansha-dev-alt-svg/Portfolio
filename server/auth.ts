import type { Express, NextFunction, Request, Response } from "express";
import session from "express-session";
import passport from "passport";
import connectPgSimple from "connect-pg-simple";
import { Issuer, Strategy } from "openid-client";
import { hasDatabase, pool } from "./db.js";
import { upsertUser } from "./storage.js";

export type SessionUser = {
  id: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  profileImageUrl?: string | null;
};

declare global {
  namespace Express {
    interface User extends SessionUser {}
  }
}

const sessionSecret = process.env.SESSION_SECRET;
const appUrl = process.env.APP_URL ?? "http://localhost:3000";
const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";
const callbackPath = process.env.OIDC_CALLBACK_PATH ?? "/api/login/callback";

if (!sessionSecret) {
  throw new Error("SESSION_SECRET is required.");
}

export function isOidcConfigured() {
  return Boolean(
    process.env.OIDC_ISSUER_URL &&
      process.env.OIDC_CLIENT_ID &&
      process.env.OIDC_CLIENT_SECRET,
  );
}

export function isDevAuthBypassEnabled() {
  return process.env.DEV_AUTH_BYPASS === "true";
}

export function isDevMemoryModeEnabled() {
  return process.env.DEV_MEMORY_MODE === "true";
}

export function getFrontendUrl() {
  return frontendUrl.replace(/\/$/, "");
}

export function getDevAuthUser(): SessionUser {
  return {
    id: process.env.DEV_AUTH_USER_ID ?? "local-admin",
    email: process.env.DEV_AUTH_EMAIL ?? "akansha@example.com",
    firstName: process.env.DEV_AUTH_FIRST_NAME ?? "Akansha",
    lastName: process.env.DEV_AUTH_LAST_NAME ?? "Shukla",
    profileImageUrl: null,
  };
}

export async function setupAuth(app: Express) {
  const secret = sessionSecret!;
  app.set("trust proxy", 1);

  const sessionOptions: session.SessionOptions = {
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  };

  if (hasDatabase && pool) {
    const PgStore = connectPgSimple(session);
    sessionOptions.store = new PgStore({
      pool,
      tableName: "session",
      createTableIfMissing: true,
    });
  } else {
    console.warn("DATABASE_URL is missing. Using in-memory session store for local development.");
  }

  app.use(
    session(sessionOptions),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.serializeUser((user, done) => {
    done(null, user);
  });

  passport.deserializeUser((user: Express.User, done) => {
    done(null, user);
  });

  if (!isOidcConfigured()) {
    console.warn("OIDC environment variables missing. Login routes will return configuration errors.");
    return;
  }

  const issuerUrl = process.env.OIDC_ISSUER_URL!;
  const clientId = process.env.OIDC_CLIENT_ID!;
  const clientSecret = process.env.OIDC_CLIENT_SECRET!;

  const issuer = await Issuer.discover(issuerUrl);
  const client = new issuer.Client({
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uris: [`${appUrl}${callbackPath}`],
    response_types: ["code"],
  });

  passport.use(
    "oidc",
    new Strategy(
      { client, params: { scope: "openid profile email" } },
      async (
        _tokenSet: unknown,
        userInfo: Record<string, unknown>,
        done: (error: unknown, user?: Express.User | false | null) => void,
      ) => {
        try {
          const user = await upsertUser({
            id: String(userInfo.sub),
            email: typeof userInfo.email === "string" ? userInfo.email : null,
            firstName:
              typeof userInfo.given_name === "string"
                ? userInfo.given_name
                : typeof userInfo.name === "string"
                  ? userInfo.name.split(" ")[0]
                  : null,
            lastName:
              typeof userInfo.family_name === "string"
                ? userInfo.family_name
                : typeof userInfo.name === "string"
                  ? userInfo.name.split(" ").slice(1).join(" ") || null
                  : null,
            profileImageUrl:
              typeof userInfo.picture === "string" ? userInfo.picture : null,
          });

          done(null, {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            profileImageUrl: user.profileImageUrl,
          });
        } catch (error) {
          done(error as Error);
        }
      },
    ),
  );
}

export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) {
    return next();
  }

  return res.status(401).json({ message: "Authentication required." });
}
