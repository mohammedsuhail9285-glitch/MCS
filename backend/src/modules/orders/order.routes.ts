import { Router } from "express";
import { authenticate, requireAdmin } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import {
  adminOrderQuerySchema,
  cancelOrderSchema,
  createOrderSchema,
  updateOrderStatusSchema,
  updateTrackingSchema,
} from "../../validators/order.validators";
import * as controller from "./order.controller";

export const userRouter = Router();
userRouter.use(authenticate);
userRouter.get("/", controller.list);
userRouter.get("/checkout-summary", controller.checkoutSummary);
userRouter.post("/", validate({ body: createOrderSchema }), controller.create);
userRouter.get("/:id", controller.detail);
userRouter.post("/:id/cancel", validate({ body: cancelOrderSchema }), controller.cancel);

export const adminRouter = Router();
adminRouter.use(authenticate, requireAdmin);
adminRouter.get("/", validate({ query: adminOrderQuerySchema }), controller.adminList);
adminRouter.get("/:id", controller.adminDetail);
adminRouter.patch("/:id/status", validate({ body: updateOrderStatusSchema }), controller.adminUpdateStatus);
adminRouter.patch("/:id/tracking", validate({ body: updateTrackingSchema }), controller.adminUpdateTracking);
adminRouter.post("/:id/refund", controller.adminRefund);
