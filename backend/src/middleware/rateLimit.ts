import rateLimit from "express-rate-limit";
import { env } from "../config/env";

const skip = () => env.NODE_ENV === "test";

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
    errors: [],
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many authentication attempts. Please wait and try again.",
    errors: [],
  },
});

export const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 90,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "You are doing that too often. Please slow down.",
    errors: [],
  },
});

export const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    message: "Too many submissions. Please wait a few minutes and try again.",
    errors: [],
  },
});
