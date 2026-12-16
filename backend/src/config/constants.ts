import { env, isProd } from "./env";

export const ACCESS_COOKIE = "cadence_access";
export const REFRESH_COOKIE = "cadence_refresh";

export const cookieBase = {
  httpOnly: true,
  secure: isProd ? true : env.COOKIE_SECURE,
  sameSite: "lax" as const,
  path: "/",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
};

export const SHIPPING = {
  freeThreshold: 1499,
  standardFee: 499,
  expressFee: 999,
  expressDays: 2,
  standardDays: 5,
};

export const TAX_RATE = 0;

export const LOW_STOCK_DEFAULT = 3;

export const ORDER_STATUS_FLOW: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export const DEFAULT_STORE_SETTINGS = {
  storeName: "Cadence Cycles",
  supportEmail: "hello@cadencecycles.example",
  supportPhone: "+91 00000 00000",
  address: "Placeholder address — update in Admin → Settings",
  city: "Pune",
  state: "Maharashtra",
  postalCode: "411001",
  country: "India",
  currency: "INR",
  announcement: "Riding With India Since 2006 · Free shipping over ₹1,499 · 30-day easy returns",
  instagram: "https://instagram.com",
  facebook: "https://facebook.com",
  youtube: "https://youtube.com",
};

export const MAX_PAGE_SIZE = 60;
export const DEFAULT_PAGE_SIZE = 12;
