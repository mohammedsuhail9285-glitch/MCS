import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./review.service";

export const listForProduct = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.listProductReviews(req.params.productId), "Reviews fetched");
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return created(res, await service.createReview(req.user.sub, req.body), "Review submitted");
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.updateReview(req.user.sub, req.params.id, req.body), "Review updated");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  await service.deleteReview(req.user.sub, req.params.id);
  return success(res, null, "Review deleted");
});

export const adminList = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listAllReviews({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    status: req.query.status as string | undefined,
    search: req.query.search as string | undefined,
  });
  return success(res, items, "Reviews fetched", 200, meta);
});

export const moderate = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.moderateReview(req.params.id, req.body.isApproved), "Review updated");
});

export const adminRemove = asyncHandler(async (req: Request, res: Response) => {
  await service.adminDeleteReview(req.params.id);
  return success(res, null, "Review deleted");
});
