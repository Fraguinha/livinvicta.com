import express from "express";
import { isUniqueViolation } from "../lib/setup/database.js";
import authenticator from "../middlewares/authentication.js";
import { createCategory, deleteCategory, findCategoryNames, renameCategory } from "../models/category.js";

const router = express.Router();

router.post("/categories", async (_req, res) => {
  res.json(await findCategoryNames());
});

router.post("/categories/create", authenticator, async (req, res) => {
  const { name } = req.body || {};
  if (!name) {
    res.status(400).json({ error: "Category name required" });
    return;
  }
  if (!(await createCategory(name))) {
    res.status(409).json({ error: "Category already exists" });
    return;
  }
  res.status(201).json({ success: true, name });
});

router.post("/categories/update", authenticator, async (req, res) => {
  const { oldName, newName } = req.body || {};
  if (!oldName || !newName) {
    res.status(400).json({ error: "Both old and new category names required" });
    return;
  }
  if (oldName === newName) {
    res.status(400).json({ error: "New name must be different" });
    return;
  }
  try {
    if (!(await renameCategory(oldName, newName))) {
      res.status(404).json({ error: "Category not found" });
      return;
    }
  } catch (error) {
    if (isUniqueViolation(error)) {
      res.status(409).json({ error: "Category with new name already exists" });
      return;
    }
    throw error;
  }
  res.status(200).json({ success: true, name: newName });
});

router.post("/categories/delete", authenticator, async (req, res) => {
  const { name } = req.body || {};
  if (!name) {
    res.status(400).json({ error: "Category name required" });
    return;
  }
  if (!(await deleteCategory(name))) {
    res.status(404).json({ error: "Category not found" });
    return;
  }
  res.status(200).json({ success: true });
});

export default router;
