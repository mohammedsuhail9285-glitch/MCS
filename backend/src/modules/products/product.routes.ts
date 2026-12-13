import { Router } from "express";
import { validate } from "../../middleware/validate";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { upload } from "../../middleware/upload";
import { writeLimiter } from "../../middleware/rateLimit";
import {
  adminProductQuerySchema,
  productCreateSchema,
  productQuerySchema,
  productUpdateSchema,
  suggestionQuerySchema,
} from "../../validators/product.validators";
import * as controller from "./product.controller";

export const publicRouter = Router();
publicRouter.get("/", validate({ query: productQuerySchema }), controller.list);
publicRouter.get("/facets", controller.facets);
publicRouter.get("/suggestions", validate({ query: suggestionQuerySchema }), controller.suggestions);
publicRouter.get("/:slug", controller.detail);

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);
adminRouter.get("/", validate({ query: adminProductQuerySchema }), controller.adminList);
adminRouter.post("/", writeLimiter, validate({ body: productCreateSchema }), controller.create);
adminRouter.post("/upload", upload.array("images", 8), controller.uploadImages);
adminRouter.get("/:id", controller.adminDetail);
adminRouter.patch("/:id", validate({ body: productUpdateSchema }), controller.update);
adminRouter.delete("/:id", controller.remove);
