import { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { logger } from "../logger";

const MUTATING = new Set(["POST", "PATCH", "PUT", "DELETE"]);

/**
 * Records sensitive administrative mutations once the response succeeds.
 * Body content is intentionally not stored to avoid persisting secrets.
 */
export function auditAdmin(req: Request, res: Response, next: NextFunction) {
  if (MUTATING.has(req.method)) {
    res.on("finish", () => {
      if (res.statusCode >= 400) return;
      const entity = req.originalUrl.split("?")[0].replace("/api/admin/", "").split("/")[0] || "admin";
      prisma.auditLog
        .create({
          data: {
            userId: req.user?.sub,
            action: `${req.method} ${req.originalUrl.split("?")[0]}`,
            entity,
            entityId: req.params.id || req.params.variantId || req.params.productId || null,
            ip: req.ip,
            metadata: { query: req.query as object },
          },
        })
        .catch((err) => logger.warn({ err }, "Failed to write audit log"));
    });
  }
  next();
}
