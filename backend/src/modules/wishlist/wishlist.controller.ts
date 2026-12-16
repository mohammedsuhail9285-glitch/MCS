import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./wishlist.service";

export const get = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.getWishlist(req.user.sub), "Wishlist fetched");
});

export const add = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.addToWishlist(req.user.sub, req.body.productId), "Saved to wishlist");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.removeFromWishlist(req.user.sub, req.params.productId), "Removed from wishlist");
});

export const move = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const cart = await service.moveToCart(
    req.user.sub,
    req.params.productId,
    req.body.variantId,
    req.body.quantity,
  );
  return success(res, cart, "Moved to cart");
});

export const countHandler = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, { count: await service.count(req.user.sub) }, "Wishlist count");
});
