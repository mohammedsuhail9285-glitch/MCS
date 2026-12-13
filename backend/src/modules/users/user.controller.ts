import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import { prisma } from "../../config/prisma";
import { sanitizeUser } from "../auth/auth.service";

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
  if (!user) throw ApiError.notFound("User not found");
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });
  return success(res, { user: sanitizeUser(user), addresses }, "Profile fetched");
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await prisma.user.update({
    where: { id: req.user.sub },
    data: {
      ...(req.body.name !== undefined ? { name: req.body.name } : {}),
      ...(req.body.phone !== undefined ? { phone: req.body.phone || null } : {}),
    },
  });
  return success(res, { user: sanitizeUser(user) }, "Profile updated");
});
