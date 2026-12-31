import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import * as service from "./ai.service";

export const rideDna = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.buildRideDna(req.body);
  return success(res, data, "Ride DNA profile computed");
});

export const concierge = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.askConcierge(req.body);
  return success(res, data, "AI Mechanic response generated");
});

export const productInsights = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.getProductInsights(req.params.slug);
  return success(res, data, "Product intelligence synthesized");
});

export const cartAdvisor = asyncHandler(async (req: Request, res: Response) => {
  const data = await service.getCartAdvisor(req.body.productIds);
  return success(res, data, "Cart recommendations generated");
});
