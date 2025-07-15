import { NextFunction, Request, Response } from "express";
import { User } from "../models/user.js";

const authenticator = (req: Request, res: Response, next: NextFunction) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ authenticated: false });
    return;
  }
  if ((req.user as User).role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
};

export default authenticator;
