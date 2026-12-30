import { env, isProd } from "./env";
import { STORE_CONFIG } from "./store";

export const ACCESS_COOKIE = "maharaja_access";
export const REFRESH_COOKIE = "maharaja_refresh";

export const cookieBase = {
  httpOnly: true,
  secure: isProd ? true : env.COOKIE_SECURE,
  sameSite: "lax" as const,
  path: "/",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
};

export const SHIPPING = {
  freeThreshold: STORE_CONFIG.commerce.freeAccessoryShippingThreshold,
  standardFee: STORE_CONFIG.commerce.standardShippingFee,
  expressFee: STORE_CONFIG.commerce.expressShippingFee,
  expressDays: 2,
  standardDays: 5,
};

export const COD_MAX_ORDER_VALUE = STORE_CONFIG.commerce.codMaxOrderValue;
export const BOOKING_ADVANCE_PERCENT = STORE_CONFIG.commerce.bookingAdvancePercent;

export const LOW_STOCK_DEFAULT = 3;

export const ORDER_STATUS_FLOW: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "READY_FOR_PICKUP", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "READY_FOR_PICKUP", "CANCELLED"],
  PROCESSING: ["SHIPPED", "READY_FOR_PICKUP", "CANCELLED"],
  READY_FOR_PICKUP: ["DELIVERED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export const DEFAULT_STORE_SETTINGS = {
  storeName: STORE_CONFIG.storeName,
  tagline: STORE_CONFIG.tagline,
  supportEmail: STORE_CONFIG.email,
  supportPhone: STORE_CONFIG.phone,
  whatsappNumber: STORE_CONFIG.whatsappNumber,
  address: STORE_CONFIG.addressLine,
  city: STORE_CONFIG.city,
  state: STORE_CONFIG.state,
  stateCode: STORE_CONFIG.stateCode,
  postalCode: STORE_CONFIG.pincode,
  country: STORE_CONFIG.country,
  gstin: STORE_CONFIG.gstin,
  currency: STORE_CONFIG.commerce.currency,
  codMaxOrderValue: String(STORE_CONFIG.commerce.codMaxOrderValue),
  freeShippingThreshold: String(STORE_CONFIG.commerce.freeAccessoryShippingThreshold),
  bookingAdvancePercent: String(STORE_CONFIG.commerce.bookingAdvancePercent),
  announcement: STORE_CONFIG.topBarPromises.join(" · "),
  instagram: STORE_CONFIG.social.instagram,
  facebook: STORE_CONFIG.social.facebook,
  youtube: STORE_CONFIG.social.youtube,
};

export const MAX_PAGE_SIZE = 60;
export const DEFAULT_PAGE_SIZE = 12;
