import { Response } from "express";

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  [key: string]: unknown;
}

export function success(
  res: Response,
  data: unknown = null,
  message = "Request successful",
  statusCode = 200,
  meta?: ApiMeta,
) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    ...(meta ? { meta } : {}),
  });
}

export function created(res: Response, data: unknown, message = "Created successfully") {
  return success(res, data, message, 201);
}
