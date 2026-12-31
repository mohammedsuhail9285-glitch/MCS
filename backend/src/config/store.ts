import { env } from "./env";

export const STORE_CONFIG = {
  storeName: "Maharaja Cycle Stores",
  shortName: "Maharaja",
  tagline: "Ride Further. Ride Better.",
  establishedYear: 1995,
  addressLine:
    "No. 94/3, Maharaja Complex, Bioscope Road (RR Theatre Road / Udumalai Road), Near City Bakery",
  city: "Pollachi",
  state: "Tamil Nadu",
  stateCode: "33",
  pincode: "642001",
  country: "India",
  plusCode: "M256+37H, RR Theatre Rd, Pollachi",
  phone: "+91 99423 44299",
  phoneDisplay: "099423 44299",
  // TODO: Confirm whether 919942344299 is the WhatsApp number before setting WHATSAPP_NUMBER.
  whatsappNumber: (env.WHATSAPP_NUMBER || "").trim(),
  email: (env.SUPPORT_EMAIL || "").trim(),
  openingHours: {
    monSat: "8:30 AM – 10:30 PM",
    sun: "8:30 AM – 1:30 PM",
  },
  // TODO: Verify against the active GST registration certificate before live launch.
  gstin: (env.STORE_GSTIN || "33AADPH1991A1ZA").trim(),
  social: {
    instagram: (env.INSTAGRAM_URL || "").trim(),
    facebook: (env.FACEBOOK_URL || "").trim(),
    youtube: (env.YOUTUBE_URL || "").trim(),
  },
  mapsDirectionsQuery:
    "Maharaja Cycle Stores, 94/3 Maharaja Complex, Bioscope Road, Pollachi 642001",
  topBarPromises: [
    "Free Ready-to-Ride Pickup in Pollachi",
    "Free Accessory Shipping Above ₹1,499",
    "UPI, Cards & No-Cost EMI",
    "GST Tax Invoice Available",
    "Expert Repair & Assembly",
  ],
  proudlyIndianBrands: ["Hero Cycles", "Hercules", "Montra", "Firefox"],
  commerce: {
    currency: "INR",
    codMaxOrderValue: env.COD_MAX_ORDER_VALUE,
    freeAccessoryShippingThreshold: env.FREE_SHIPPING_THRESHOLD,
    standardShippingFee: 499,
    expressShippingFee: 999,
    bookingAdvancePercent: env.BOOKING_ADVANCE_PERCENT,
    defaultHsnBicycle: "87120010",
    defaultGstRate: 5,
  },
} as const;
