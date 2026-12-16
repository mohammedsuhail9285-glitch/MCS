import { NextFunction, Request, Response } from "express";
import { ApiError } from "../middleware/errorHandler";

export function asyncHandler<T extends Request>(
  fn: (req: T, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as T, res, next)).catch(next);
  };
}

export function requireFields<T extends object>(obj: T, fields: (keyof T)[]) {
  const missing = fields.filter((f) => obj[f] === undefined || obj[f] === null);
  if (missing.length) {
    throw ApiError.badRequest("Missing required fields", missing as unknown[]);
  }
}
