import { Router } from "express";
import { validate } from "../../middleware/validate";
import { optionalAuth, authenticate, requireAdmin } from "../../middleware/auth";
import {
  couponCreateSchema,
  couponUpdateSchema,
  couponValidateSchema,
} from "../../validators/coupon.validators";
import * as controller from "./coupon.controller";

export const publicRouter = Router();
publicRouter.post("/validate", optionalAuth, validate({ body: couponValidateSchema }), controller.validate);

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);
adminRouter.get("/", controller.list);
adminRouter.post("/", validate({ body: couponCreateSchema }), controller.create);
adminRouter.patch("/:id", validate({ body: couponUpdateSchema }), controller.update);
adminRouter.delete("/:id", controller.remove);
