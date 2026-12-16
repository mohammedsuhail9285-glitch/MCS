import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./cart.service";

export const get = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.getCart(req.user.sub), "Cart fetched");
});

export const add = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const cart = await service.addToCart(req.user.sub, req.body.variantId, req.body.quantity);
  return success(res, cart, "Added to cart");
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const cart = await service.updateCartItem(req.user.sub, req.params.itemId, req.body.quantity);
  return success(res, cart, "Cart updated");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const cart = await service.removeCartItem(req.user.sub, req.params.itemId);
  return success(res, cart, "Item removed from cart");
});

export const clear = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.clearCart(req.user.sub), "Cart cleared");
});
