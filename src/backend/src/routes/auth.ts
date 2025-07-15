import express from "express";
import passport from "passport";
import { User } from "../models/user.js";

const router = express.Router();

router.post("/auth/status", (req, res) => {
  if (req.isAuthenticated() && req.user) {
    const user = req.user as User;
    res.json({ authenticated: true, user: { id: user.id, email: user.email, role: user.role } });
  } else {
    res.json({ authenticated: false });
  }
});

router.post("/auth/login", (req, res, next) => {
  passport.authenticate("local", (err: unknown, user: User | false) => {
    if (err) return next(err);
    if (!user) return res.status(401).json({ success: false, error: "Invalid credentials" });
    req.logIn(user, (err) => {
      if (err) return next(err);
      return res.json({ success: true, user: { id: user.id, email: user.email, role: user.role } });
    });
  })(req, res, next);
});

router.post("/auth/logout", (req, res) => {
  req.logout(() => {
    res.json({ success: true });
  });
});

router.get("/auth/google", passport.authenticate("google", { scope: ["email", "profile"] }));
router.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/login" }),
  (_req, res) => {
    res.redirect("/");
  }
);

export default router;
