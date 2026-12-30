import { Role, User } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { ApiError } from "../../middleware/errorHandler";
import { hashPassword, verifyPassword } from "../../utils/password";
import {
  generateRefreshToken,
  hashToken,
  refreshExpiry,
  signAccessToken,
  AccessPayload,
} from "../../utils/tokens";
import { emailTemplates, sendMail } from "../../integrations/email/email.service";
import crypto from "crypto";

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  emailVerified: boolean;
  createdAt: Date;
}

export function sanitizeUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

export function accessPayload(user: User): AccessPayload {
  return { sub: user.id, email: user.email, name: user.name, role: user.role };
}

export async function createSession(user: User, meta: { userAgent?: string; ip?: string }) {
  const accessToken = signAccessToken(accessPayload(user));
  const refreshToken = generateRefreshToken();
  const expiresAt = refreshExpiry();

  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt,
      userAgent: meta.userAgent?.slice(0, 250),
      ip: meta.ip,
    },
  });

  return { accessToken, refreshToken, refreshExpiresAt: expiresAt };
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  meta?: { userAgent?: string; ip?: string };
}) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw ApiError.conflict("An account with this email already exists");
  }

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      phone: input.phone || null,
      role: Role.CUSTOMER,
      cart: { create: {} },
      wishlist: { create: {} },
    },
  });

  const session = await createSession(user, input.meta ?? {});
  void sendMail({
    to: user.email,
    subject: "Welcome to Maharaja Cycle Stores",
    html: emailTemplates.welcome(user.name),
  });
  return { user: sanitizeUser(user), ...session };
}

export async function loginUser(input: {
  email: string;
  password: string;
  meta?: { userAgent?: string; ip?: string };
}) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    throw ApiError.unauthorized("Incorrect email or password");
  }
  if (!user.isActive) {
    throw ApiError.forbidden("This account has been disabled. Please contact support.");
  }
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const session = await createSession(user, input.meta ?? {});
  return { user: sanitizeUser(user), ...session };
}

export async function rotateRefreshToken(rawToken: string, meta: { userAgent?: string; ip?: string }) {
  const tokenHash = hashToken(rawToken);
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw ApiError.unauthorized("Your session has expired. Please sign in again.");
  }
  if (!stored.user.isActive) {
    throw ApiError.forbidden("This account has been disabled.");
  }

  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  const session = await createSession(stored.user, meta);
  return { user: sanitizeUser(stored.user), ...session };
}

export async function revokeRefreshToken(rawToken?: string) {
  if (!rawToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    return { delivered: true, resetUrl: null as string | null };
  }

  const rawToken = crypto.randomBytes(40).toString("hex");
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  const resetUrl = `${env.FRONTEND_URL}/account/reset-password?token=${rawToken}`;
  await sendMail({
    to: user.email,
    subject: "Reset your Maharaja Cycle Stores password",
    html: emailTemplates.resetPassword(user.name, resetUrl),
  });

  return {
    delivered: true,
    resetUrl: env.NODE_ENV === "production" ? null : resetUrl,
  };
}

export async function resetPassword(token: string, password: string) {
  const stored = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!stored || stored.usedAt || stored.expiresAt < new Date()) {
    throw ApiError.badRequest("This password reset link is invalid or has expired");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: stored.userId },
      data: { passwordHash: await hashPassword(password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: stored.id },
      data: { usedAt: new Date() },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return true;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound("User not found");
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw ApiError.badRequest("Current password is incorrect");
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(newPassword) },
    }),
    prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
  return true;
}

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound("User not found");
  return sanitizeUser(user);
}
