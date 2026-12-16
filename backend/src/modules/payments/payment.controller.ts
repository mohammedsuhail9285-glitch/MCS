import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./payment.service";

export const config = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, service.paymentConfig(), "Payment configuration");
});

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const data = await service.createOnlinePaymentOrder(req.user.sub, req.body.orderId);
  return success(res, data, "Payment order created");
});

export const verify = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const order = await service.verifyPayment(req.user.sub, {
    orderId: req.body.orderId,
    razorpayOrderId: req.body.razorpay_order_id,
    razorpayPaymentId: req.body.razorpay_payment_id,
    signature: req.body.razorpay_signature,
  });
  return success(res, order, "Payment verified and order confirmed");
});

export const webhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers["x-razorpay-signature"];
  if (typeof signature !== "string") throw ApiError.unauthorized("Missing webhook signature");
  const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));
  const result = await service.handleWebhook(raw, signature);
  return res.status(200).json({ success: true, message: "Webhook processed", data: result });
});
