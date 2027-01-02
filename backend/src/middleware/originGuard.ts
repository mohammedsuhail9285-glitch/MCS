import { NextFunction, Request, Response } from "express";
import { ApiError } from "./errorHandler";
import { corsOrigins, env } from "../config/env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Origin-based CSRF protection for cookie-authenticated state changes.
 * Combined with SameSite=Lax cookies and JSON-only request bodies this blocks
 * cross-site form/script attacks. Requests without an Origin header (curl,
 * server-to-server with bearer tokens, tests) are allowed.
 */
export function originGuard(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.originalUrl.startsWith("/api/payments/webhook")) return next();

  const origin = req.headers.origin;
  if (!origin) return next();

  const allowed = new Set([...corsOrigins, env.FRONTEND_URL]);
  if (!allowed.has(origin)) {
    return next(ApiError.forbidden("Request origin is not allowed"));
  }
  return next();
}
