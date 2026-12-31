export interface StoreConfig {
  storeName: string;
  shortName: string;
  tagline: string;
  establishedYear: number;
  addressLine: string;
  city: string;
  state: string;
  stateCode: string;
  pincode: string;
  country: string;
  plusCode: string;
  phone: string;
  phoneDisplay: string;
  /**
   * TODO: Confirm whether 919942344299 is the active WhatsApp Business number
   * and set NEXT_PUBLIC_WHATSAPP_NUMBER=919942344299 in frontend/.env.local if so.
   */
  whatsappNumber: string;
  /**
   * Optional support email; set NEXT_PUBLIC_SUPPORT_EMAIL in env when ready.
   * Mailto links are hidden gracefully when blank.
   */
  email: string;
  openingHours: {
    monSat: string;
    sun: string;
  };
  /**
   * TODO: Verify GSTIN against the active GST registration certificate before live launch.
   */
  gstin: string;
  social: {
    instagram: string;
    facebook: string;
    youtube: string;
  };
  mapsDirectionsQuery: string;
  mapsDirectionsUrl: string;
  topBarPromises: readonly string[];
  proudlyIndianBrands: readonly string[];
  stockedBrands: readonly string[];
  commerce: {
    currency: string;
    currencySymbol: string;
    codMaxOrderValue: number;
    freeAccessoryShippingThreshold: number;
    standardShippingFee: number;
    expressShippingFee: number;
    bookingAdvancePercent: number;
    defaultHsnBicycle: string;
    defaultGstRate: number;
  };
}

const mapsQuery =
  "Maharaja Cycle Stores, 94/3 Maharaja Complex, Bioscope Road, Pollachi 642001";

export const STORE_CONFIG: StoreConfig = {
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
  // TODO: Confirm whether 919942344299 is the WhatsApp number before setting NEXT_PUBLIC_WHATSAPP_NUMBER.
  whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").trim(),
  email: (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "").trim(),
  openingHours: {
    monSat: "8:30 AM – 10:30 PM",
    sun: "8:30 AM – 1:30 PM",
  },
  // TODO: Verify against the active GST registration certificate before live launch.
  gstin: (process.env.NEXT_PUBLIC_STORE_GSTIN || "33AADPH1991A1ZA").trim(),
  social: {
    instagram: (process.env.NEXT_PUBLIC_INSTAGRAM_URL || "").trim(),
    facebook: (process.env.NEXT_PUBLIC_FACEBOOK_URL || "").trim(),
    youtube: (process.env.NEXT_PUBLIC_YOUTUBE_URL || "").trim(),
  },
  mapsDirectionsQuery: mapsQuery,
  mapsDirectionsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`,
  topBarPromises: [
    "Free Ready-to-Ride Pickup in Pollachi",
    "Free Accessory Shipping Above ₹1,499",
    "UPI, Cards & No-Cost EMI",
    "GST Tax Invoice Available",
    "Expert Repair & Assembly",
  ],
  proudlyIndianBrands: ["Hero Cycles", "Hercules", "Montra", "Firefox"],
  stockedBrands: [
    "Hero Cycles",
    "Hercules",
    "Montra",
    "Firefox",
    "Phoenix",
    "Giant",
    "Trek",
    "Shimano",
    "Giro",
    "Kryptonite",
  ],
  commerce: {
    currency: "INR",
    currencySymbol: "₹",
    codMaxOrderValue: 10000,
    freeAccessoryShippingThreshold: 1499,
    standardShippingFee: 499,
    expressShippingFee: 999,
    bookingAdvancePercent: 20,
    defaultHsnBicycle: "87120010",
    defaultGstRate: 5,
  },
};

export function getWhatsAppHref(message?: string): string | null {
  const digits = STORE_CONFIG.whatsappNumber.replace(/\D/g, "");
  if (!digits) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${text}`;
}

export function getTelHref(): string {
  return `tel:${STORE_CONFIG.phone.replace(/\s+/g, "")}`;
}
