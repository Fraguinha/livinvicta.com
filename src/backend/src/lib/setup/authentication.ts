import bcrypt from "bcryptjs";
import pgSession from "connect-pg-simple";
import { Express } from "express";
import session from "express-session";
import passport from "passport";
import GoogleStrategy from "passport-google-oauth20";
import LocalStrategy from "passport-local";
import pg from "pg";
import { findOrCreateGoogleUser, findUserByEmail, findUserById, User } from "../../models/user.js";

const configure = (app: Express, secret: string, databaseUrl: string) => {
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  const PgStore = pgSession(session);

  app.use(
    session({
      secret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        maxAge: 24 * 60 * 60 * 1000,
      },
      store: new PgStore({
        pool: new pg.Pool({ connectionString: databaseUrl }),
        tableName: "session",
        createTableIfMissing: false,
      }),
    })
  );

  passport.use(
    new LocalStrategy.Strategy(
      { usernameField: "email" },
      async (email, password, done) => {
        try {
          const user = await findUserByEmail(email);
          if (!user?.password) {
            return done(null, false);
          }
          const isMatch = await bcrypt.compare(password, user.password);
          return done(null, isMatch ? user : false);
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  passport.use(
    new GoogleStrategy.Strategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        callbackURL: "https://livinvicta.com/api/auth/google/callback",
      },
      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(null, false);
          }
          const user = await findOrCreateGoogleUser(profile.id, email);
          return done(null, user ?? false);
        } catch (err) {
          return done(err as Error);
        }
      }
    )
  );

  passport.serializeUser((user, done) => {
    done(null, (user as User).id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await findUserById(id);
      done(null, user || false);
    } catch (err) {
      done(err);
    }
  });

  app.use(passport.initialize());
  app.use(passport.session());
};

export default { configure };
