import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  reviewCreateSchema,
  reviewModerateSchema,
  reviewUpdateSchema,
} from "../../validators/review.validators";
import * as controller from "./review.controller";

export const publicRouter = Router();
publicRouter.get("/product/:productId", controller.listForProduct);

export const userRouter = Router();
userRouter.use(authenticate);
userRouter.post("/", validate({ body: reviewCreateSchema }), controller.create);
userRouter.patch("/:id", validate({ body: reviewUpdateSchema }), controller.update);
userRouter.delete("/:id", controller.remove);

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);
adminRouter.get("/", controller.adminList);
adminRouter.patch("/:id/moderate", validate({ body: reviewModerateSchema }), controller.moderate);
adminRouter.delete("/:id", controller.adminRemove);
