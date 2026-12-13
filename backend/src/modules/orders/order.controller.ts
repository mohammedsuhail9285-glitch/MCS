import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./order.service";
import { computeShipping } from "../shipping/shipping.service";
import { getCart } from "../cart/cart.service";

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const order = await service.createOrder(req.user.sub, req.body);
  return created(res, order, "Order placed successfully");
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const { items, meta } = await service.listOrdersForUser(
    req.user.sub,
    Number(req.query.page) || 1,
    Number(req.query.limit) || 10,
  );
  return success(res, items, "Orders fetched", 200, meta);
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.getOrderForUser(req.user.sub, req.params.id), "Order fetched");
});

export const cancel = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const order = await service.cancelOrder(req.user.sub, req.params.id, req.body.reason);
  return success(res, order, "Order cancelled");
});

export const checkoutSummary = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const cart = await getCart(req.user.sub);
  const method = req.query.deliveryMethod === "express" ? "express" : "standard";
  const shipping = computeShipping(cart.subtotal, method);
  return success(res, { cart, shipping }, "Checkout summary");
});

export const adminList = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listAllOrders({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    status: req.query.status as string | undefined,
    paymentStatus: req.query.paymentStatus as string | undefined,
    search: req.query.search as string | undefined,
    from: req.query.from as unknown as Date | undefined,
    to: req.query.to as unknown as Date | undefined,
  });
  return success(res, items, "Orders fetched", 200, meta);
});

export const adminDetail = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.getOrderForAdmin(req.params.id), "Order fetched");
});

export const adminUpdateStatus = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const order = await service.updateOrderStatus(
    req.user.sub,
    req.params.id,
    req.body.status,
    req.body.message,
  );
  return success(res, order, "Order status updated");
});

export const adminUpdateTracking = asyncHandler(async (req: Request, res: Response) => {
  const order = await service.updateTracking(req.params.id, req.body);
  return success(res, order, "Tracking updated");
});

export const adminRefund = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const order = await service.refundOrder(req.user.sub, req.params.id);
  return success(res, order, "Order refunded");
});
