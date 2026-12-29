import express from "express";
import { deleteImages, imageVersion, serveImage, uploadImages } from "../lib/projectImages.js";
import { isUniqueViolation } from "../lib/setup/database.js";
import authenticator from "../middlewares/authentication.js";
import uploader, { removeUploads } from "../middlewares/uploader.js";
import {
  createProject,
  deleteProject,
  findFeaturedProjects,
  findProjectById,
  findProjects,
  Project,
  updateProject,
} from "../models/project.js";

const router = express.Router();

type ProjectFiles = Partial<Record<"beforeImage" | "afterImage" | "galleryImages", Express.Multer.File[]>>;

const projectFields = uploader.fields([
  { name: "beforeImage", maxCount: 1 },
  { name: "afterImage", maxCount: 1 },
  { name: "galleryImages", maxCount: 50 },
]);

const projectToClient = (project: Project) => {
  const base = `/api/projects/${encodeURIComponent(project.id)}`;
  return {
    id: project.id,
    title: project.title,
    description: project.description,
    category: project.category,
    features: project.features,
    location: project.location,
    price: project.price,
    availability: project.availability,
    featured: project.featured,
    beforeImage: project.before_image ? `${base}/before-image?v=${imageVersion(project.before_image)}` : undefined,
    afterImage: project.after_image ? `${base}/after-image?v=${imageVersion(project.after_image)}` : undefined,
    gallery: project.gallery.map((key, idx) => `${base}/gallery/${idx}?v=${imageVersion(key)}`),
  };
};

router.post("/featured-projects", async (_req, res) => {
  const projects = await findFeaturedProjects();
  res.json(projects.map(projectToClient));
});

router.get("/projects/:id/before-image", async (req, res) => {
  const project = await findProjectById(req.params.id);
  await serveImage(project?.before_image, req, res);
});

router.get("/projects/:id/after-image", async (req, res) => {
  const project = await findProjectById(req.params.id);
  await serveImage(project?.after_image, req, res);
});

router.get("/projects/:id/gallery/:index", async (req, res) => {
  const project = await findProjectById(req.params.id);
  const index = /^\d+$/.test(req.params.index) ? Number(req.params.index) : -1;
  await serveImage(project?.gallery[index], req, res);
});

router.post("/projects", async (req, res) => {
  const { category } = req.body || {};
  const projects = await findProjects(category && category !== "All" ? category : undefined);
  res.json(projects.map(projectToClient));
});

router.post("/project-detail", async (req, res) => {
  const { id } = req.body || {};
  if (!id) {
    res.status(400).json({ error: "Missing project id" });
    return;
  }
  const project = await findProjectById(id);
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json(projectToClient(project));
});

router.post("/projects/create", authenticator, projectFields, async (req, res) => {
  const files = (req.files as ProjectFiles | undefined) ?? {};
  const allFiles = Object.values(files).flat();
  try {
    const { id, title, description, category, features, location, price, availability, featured } = req.body;
    const pair = files.beforeImage && files.afterImage ? [...files.beforeImage, ...files.afterImage] : [];
    const galleryFiles = files.galleryImages ?? [];

    if (!files.beforeImage !== !files.afterImage) {
      res.status(400).json({ error: "Both before and after images must be provided together, or neither." });
      return;
    }
    if (!id || !title || !description || !category || !features || !location || !price || !availability
      || featured === undefined || galleryFiles.length === 0) {
      res.status(400).json({ error: "Missing required project fields" });
      return;
    }

    const keys = await uploadImages([...pair, ...galleryFiles]);

    try {
      const project = await createProject({
        id,
        title,
        description,
        category,
        before_image: pair.length ? keys[0]! : null,
        after_image: pair.length ? keys[1]! : null,
        gallery: keys.slice(pair.length),
        features: Array.isArray(features) ? features : [features],
        location,
        price,
        availability,
        featured: featured === "true" || featured === true,
      });
      res.status(201).json(projectToClient(project));
    } catch (error) {
      await deleteImages(keys);
      if (isUniqueViolation(error)) {
        res.status(409).json({ error: "Project id already exists" });
        return;
      }
      throw error;
    }
  } finally {
    await removeUploads(allFiles);
  }
});

router.put("/projects/:id", authenticator, projectFields, async (req, res) => {
  const files = (req.files as ProjectFiles | undefined) ?? {};
  const allFiles = Object.values(files).flat();
  try {
    const pair = files.beforeImage && files.afterImage ? [...files.beforeImage, ...files.afterImage] : [];
    const galleryFiles = files.galleryImages ?? [];

    if (!files.beforeImage !== !files.afterImage) {
      res.status(400).json({ error: "Both before and after images must be provided together, or neither." });
      return;
    }

    const existing = await findProjectById(req.params.id as string);
    if (!existing) {
      res.status(404).json({ error: "Project not found" });
      return;
    }

    const { id, title, description, category, features, location, price, availability, featured } = req.body;
    const changes: Partial<Project> = {
      id: id || undefined,
      title,
      description,
      category,
      location,
      price,
      availability,
      features: features === undefined ? undefined : Array.isArray(features) ? features : [features],
      featured: featured === undefined ? undefined : featured === "true" || featured === true,
    };

    const uploaded = await uploadImages([...pair, ...galleryFiles]);
    const replaced: string[] = [];
    if (pair.length) {
      [changes.before_image, changes.after_image] = uploaded;
      replaced.push(...[existing.before_image, existing.after_image].filter((key): key is string => key !== null));
    }
    if (galleryFiles.length > 0) {
      changes.gallery = uploaded.slice(pair.length);
      replaced.push(...existing.gallery);
    }

    let updated: Project | null;
    try {
      updated = await updateProject(existing.id, changes);
    } catch (error) {
      await deleteImages(uploaded);
      if (isUniqueViolation(error)) {
        res.status(409).json({ error: "Project id already exists" });
        return;
      }
      throw error;
    }
    if (!updated) {
      await deleteImages(uploaded);
      res.status(404).json({ error: "Project not found" });
      return;
    }
    await deleteImages(replaced);
    res.json(projectToClient(updated));
  } finally {
    await removeUploads(allFiles);
  }
});

router.delete("/projects/:id", authenticator, async (req, res) => {
  const deleted = await deleteProject(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  await deleteImages(
    [deleted.before_image, deleted.after_image, ...deleted.gallery].filter((key): key is string => key !== null)
  );
  res.json({ success: true });
});

export default router;
