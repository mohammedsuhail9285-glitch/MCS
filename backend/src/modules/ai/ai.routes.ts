import { Router } from "express";
import { z } from "zod";
import { validate } from "../../middleware/validate";
import { formLimiter } from "../../middleware/rateLimit";
import * as controller from "./ai.controller";

const router = Router();

const rideDnaSchema = z.object({
  heightCm: z.number().min(125).max(215),
  inseamCm: z.number().min(50).max(110).optional(),
  terrain: z.enum(["city-monsoon", "tarmac-endurance", "mountain-trail", "weekend-fitness", "electric-commute"]),
  posture: z.enum(["aero", "balanced", "upright"]),
  weeklyKm: z.number().min(5).max(1000),
  budgetMax: z.number().min(5000).max(500000),
  riderGoal: z.string().max(240).optional(),
});

const conciergeSchema = z.object({
  message: z.string().trim().min(2).max(400),
  productSlug: z.string().trim().min(1).max(160).optional(),
});

const cartAdvisorSchema = z.object({
  productIds: z.array(z.string().min(1)).max(30),
});

router.post("/ride-dna", formLimiter, validate({ body: rideDnaSchema }), controller.rideDna);
router.post("/concierge", formLimiter, validate({ body: conciergeSchema }), controller.concierge);
router.get("/product-insights/:slug", controller.productInsights);
router.post("/cart-advisor", formLimiter, validate({ body: cartAdvisorSchema }), controller.cartAdvisor);

export default router;
