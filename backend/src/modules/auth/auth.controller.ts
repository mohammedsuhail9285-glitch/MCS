import { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { created, success } from "../../utils/apiResponse";
import { ApiError } from "../../middleware/errorHandler";
import { ACCESS_COOKIE, REFRESH_COOKIE, cookieBase } from "../../config/constants";
import { env } from "../../config/env";
import * as authService from "./auth.service";

const refreshMaxAge = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

function setAuthCookies(res: Response, accessToken: string, refreshToken: string) {
  res.cookie(ACCESS_COOKIE, accessToken, { ...cookieBase, maxAge: 15 * 60 * 1000 });
  res.cookie(REFRESH_COOKIE, refreshToken, { ...cookieBase, maxAge: refreshMaxAge });
}

function clearAuthCookies(res: Response) {
  res.clearCookie(ACCESS_COOKIE, cookieBase);
  res.clearCookie(REFRESH_COOKIE, cookieBase);
}

function meta(req: Request) {
  return { userAgent: req.headers["user-agent"], ip: req.ip };
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerUser({ ...req.body, meta: meta(req) });
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return created(
    res,
    { user: result.user },
    "Account created. Welcome to Maharaja Cycle Stores!",
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.loginUser({ ...req.body, meta: meta(req) });
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return success(res, { user: result.user }, "Signed in successfully");
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw ApiError.unauthorized("No refresh token provided");
  const result = await authService.rotateRefreshToken(token, meta(req));
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return success(res, { user: result.user }, "Session refreshed");
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.revokeRefreshToken(req.cookies?.[REFRESH_COOKIE]);
  clearAuthCookies(res);
  return success(res, null, "Signed out");
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  const user = await authService.getMe(req.user.sub);
  return success(res, { user }, "Profile fetched");
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.requestPasswordReset(req.body.email);
  return success(
    res,
    result,
    "If an account exists for that email, a reset link has been sent.",
  );
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  clearAuthCookies(res);
  return success(res, null, "Password updated. You can now sign in.");
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();
  await authService.changePassword(req.user.sub, req.body.currentPassword, req.body.newPassword);
  clearAuthCookies(res);
  return success(res, null, "Password changed. Please sign in again.");
});
