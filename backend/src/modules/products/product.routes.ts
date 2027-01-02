import { Router } from "express";
import { validate } from "../../middleware/validate";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { upload } from "../../middleware/upload";
import { writeLimiter, formLimiter } from "../../middleware/rateLimit";
import { z } from "zod";
import {
  adminProductQuerySchema,
  productCreateSchema,
  productQuerySchema,
  productUpdateSchema,
  suggestionQuerySchema,
} from "../../validators/product.validators";
import * as controller from "./product.controller";

const stockAlertSchema = z.object({
  productName: z.string().trim().min(1).max(150),
  productSlug: z.string().trim().min(1).max(150),
  variantLabel: z.string().trim().min(1).max(100),
  contact: z
    .string()
    .trim()
    .min(5)
    .max(120)
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[+]?[0-9\s-]{7,15}$/.test(val),
      "Enter a valid email address or phone number",
    ),
});

export const publicRouter = Router();
publicRouter.get("/", validate({ query: productQuerySchema }), controller.list);
publicRouter.get("/facets", controller.facets);
publicRouter.get("/suggestions", validate({ query: suggestionQuerySchema }), controller.suggestions);
publicRouter.post("/stock-alert", formLimiter, validate({ body: stockAlertSchema }), controller.stockAlert);
publicRouter.get("/:slug", controller.detail);

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);
adminRouter.get("/", validate({ query: adminProductQuerySchema }), controller.adminList);
adminRouter.post("/", writeLimiter, validate({ body: productCreateSchema }), controller.create);
adminRouter.post("/upload", upload.array("images", 8), controller.uploadImages);
adminRouter.get("/:id", controller.adminDetail);
adminRouter.patch("/:id", validate({ body: productUpdateSchema }), controller.update);
adminRouter.delete("/:id", controller.remove);
