import { Router } from "express";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import * as controller from "./payment.controller";

const createOrderSchema = z.object({ orderId: z.string().min(1) });
const verifySchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export const publicRouter = Router();
publicRouter.get("/config", controller.config);

export const userRouter = Router();
userRouter.use(authenticate);
userRouter.post("/razorpay/order", validate({ body: createOrderSchema }), controller.createOrder);
userRouter.post("/razorpay/verify", validate({ body: verifySchema }), controller.verify);

export const webhookRouter = Router();
webhookRouter.post("/razorpay", controller.webhook);
