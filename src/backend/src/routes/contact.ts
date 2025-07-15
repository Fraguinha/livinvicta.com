import { Router } from "express";
import { createContact } from "../models/contact.js";

const router = Router();

router.post("/", async (req, res) => {
  const { firstName, lastName, email, phone, message } = req.body || {};
  if (!firstName || !lastName || !email || !message) {
    res.status(400).json({ error: "Missing required fields." });
    return;
  }
  const contact = await createContact({ firstName, lastName, email, phone, message });
  res.status(200).json({ success: true, contact });
});

export default router;
