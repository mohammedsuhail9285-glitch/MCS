import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import * as service from "./category.service";

export const list = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, await service.listCategories(), "Categories fetched");
});

export const adminList = asyncHandler(async (_req: Request, res: Response) => {
  return success(res, await service.listCategories({ includeInactive: true }), "Categories fetched");
});

export const detail = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.getCategoryBySlug(req.params.slug), "Category fetched");
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  return created(res, await service.createCategory(req.body), "Category created");
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  return success(res, await service.updateCategory(req.params.id, req.body), "Category updated");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await service.deleteCategory(req.params.id);
  return success(res, null, "Category deleted");
});
