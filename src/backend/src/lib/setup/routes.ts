import { Express, NextFunction, Request, Response } from "express";
import multer from "multer";
import { UnsupportedFileError } from "../../middlewares/uploader.js";
import auth from "../../routes/auth.js";
import categories from "../../routes/categories.js";
import contact from "../../routes/contact.js";
import projects from "../../routes/projects.js";

const configure = (app: Express) => {
  app.get("/healthz", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/api/contact", contact);
  app.use("/api", projects);
  app.use("/api", categories);
  app.use("/api", auth);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    if (error instanceof multer.MulterError || error instanceof UnsupportedFileError) {
      res.status(400).json({ error: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  });
};

export default { configure };
