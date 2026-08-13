import { Router } from "express";
import { z } from "zod";
import { geocode } from "../lib/geocode.js";

const router = Router();

const querySchema = z.object({
  q: z.string().min(1),
});

router.get("/geocode", async (req, res) => {
  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "q query parameter is required" });
    return;
  }
  try {
    const results = await geocode(parsed.data.q);
    res.json({ results });
  } catch (err) {
    res.status(502).json({ error: err instanceof Error ? err.message : String(err) });
  }
});

export default router;
