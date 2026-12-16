import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import { getCart } from "../cart/cart.service";
import * as service from "./coupon.service";

export const validate = asyncHandler(async (req: Request, res: Response) => {
  let subtotal = req.body.subtotal ?? 0;
  if (req.user) {
    const cart = await getCart(req.user.sub);
    subtotal = cart.subtotal;
  }
  if (!subtotal) throw ApiError.badRequest("Add an item to your cart before applying a coupon");
  const result = await service.validateCoupon({
    code: req.body.code,
    subtotal,
    userId: req.user?.sub,
  });
  return success(res, result, result.message);
});

export const list = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, await service.listCoupons(), "Coupons fetched");
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  return created(res, await service.createCoupon(req.body), "Coupon created");
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.updateCoupon(req.params.id, req.body), "Coupon updated");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteCoupon(req.params.id);
  return success(res, null, "Coupon deleted");
});
