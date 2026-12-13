import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import * as service from "./address.service";

export const list = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.listAddresses(req.user.sub), "Addresses fetched");
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return created(res, await service.createAddress(req.user.sub, req.body), "Address added");
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.updateAddress(req.user.sub, req.params.id, req.body), "Address updated");
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  await service.deleteAddress(req.user.sub, req.params.id);
  return success(res, null, "Address deleted");
});

export const setDefault = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  return success(res, await service.setDefaultAddress(req.user.sub, req.params.id), "Default address updated");
});
