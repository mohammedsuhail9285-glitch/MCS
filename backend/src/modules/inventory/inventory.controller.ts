import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./inventory.service";

export const list = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listInventory({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 20,
    search: req.query.search as string | undefined,
    lowStock: req.query.lowStock === "true",
    outOfStock: req.query.outOfStock === "true",
  });
  return success(res, items, "Inventory fetched", 200, meta);
});

export const adjust = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const result = await service.adjustStock(
    req.params.variantId,
    req.body.change,
    req.body.reason,
    req.body.note,
    req.user.sub,
  );
  return success(res, result, "Stock updated");
});

export const movements = asyncHandler(async (req: Request, res: Response) => {
  const { items, meta } = await service.listMovements({
    page: Number(req.query.page) || 1,
    limit: Number(req.query.limit) || 30,
    variantId: req.query.variantId as string | undefined,
  });
  return success(res, items, "Inventory movements fetched", 200, meta);
});
