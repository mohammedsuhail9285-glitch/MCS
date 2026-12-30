export type Role = "CUSTOMER" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  emailVerified: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount?: number;
}

export interface ProductImage {
  id: string;
  url: string;
  altText: string;
}

export interface Variant {
  id: string;
  size: string;
  color: string;
  colorHex: string | null;
  sku: string;
  priceAdjustment: number;
  price: number;
  stock: number;
  inStock: boolean;
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  shortDescription?: string | null;
  description?: string;
  brand: string;
  category: { id: string; name: string; slug: string } | null;
  price: number;
  priceFrom: number;
  compareAtPrice: number | null;
  discountPercent: number;
  sku: string;
  material: string | null;
  wheelSize: string | null;
  gearCount: number | null;
  brakeType: string | null;
  suspensionType: string | null;
  weight: number | null;
  hsnCode?: string;
  gstRate?: number;
  isActive: boolean;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestseller: boolean;
  tags: string[];
  images: ProductImage[];
  variants: Variant[];
  totalStock: number;
  inStock: boolean;
  rating: number;
  reviewCount: number;
  createdAt: string;
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  author: string;
}

export interface ReviewSummaryData {
  summary: {
    average: number;
    count: number;
    distribution: { star: number; count: number }[];
  };
  reviews: Review[];
}

export interface CartItem {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  stock: number;
  available: boolean;
  variant: {
    id: string;
    size: string;
    color: string;
    colorHex: string | null;
    sku: string;
    priceAdjustment: number;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    price: number;
    image: string | null;
    category: { name: string; slug: string } | null;
  };
}

export interface Cart {
  id: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  updatedAt: string;
}

export interface WishlistItem {
  id: string;
  addedAt: string;
  product: Product;
}

export interface Address {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_FOR_PICKUP"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentStatus =
  | "PENDING"
  | "AUTHORIZED"
  | "PAID"
  | "FAILED"
  | "REFUNDED"
  | "PARTIALLY_REFUNDED";

export interface OrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  name: string;
  slug: string | null;
  image: string | null;
  sku: string;
  variant: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  hsnCode?: string;
  gstRate?: number;
  taxableValue?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
}

export interface OrderEvent {
  id: string;
  status: OrderStatus;
  message: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  provider: "RAZORPAY" | "COD";
  providerOrderId: string | null;
  providerPaymentId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: string | null;
  failureReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AddressSnapshot {
  label?: string;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: "RAZORPAY" | "COD";
  subtotal: number;
  discount: number;
  shippingCharge: number;
  taxAmount: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  total: number;
  currency: string;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  isB2B?: boolean;
  buyerCompanyName?: string | null;
  buyerGstin?: string | null;
  isBookingAdvance?: boolean;
  advancePaid?: number;
  balanceDue?: number;
  couponCode: string | null;
  deliveryMethod: string;
  shippingAddress: AddressSnapshot;
  customerNote: string | null;
  trackingNumber: string | null;
  carrier: string | null;
  estimatedDeliveryAt: string | null;
  createdAt: string;
  updatedAt: string;
  confirmedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  items: OrderItem[];
  events: OrderEvent[];
  payments: Payment[];
  customer?: { id: string; name: string; email: string; phone: string | null };
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minimumOrderValue: number;
  maximumDiscount: number | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface ShippingQuote {
  method: "pickup" | "local_pollachi" | "standard" | "express";
  label: string;
  charge: number;
  estimatedDays: number;
  subtotal: number;
  freeThreshold?: number;
  codMaxOrderValue?: number;
}

export interface StoreSettings {
  storeName: string;
  tagline?: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber?: string;
  address: string;
  city: string;
  state: string;
  stateCode?: string;
  postalCode: string;
  country: string;
  gstin?: string;
  currency: string;
  codMaxOrderValue?: string;
  freeShippingThreshold?: string;
  bookingAdvancePercent?: string;
  announcement: string;
  instagram?: string;
  facebook?: string;
  youtube?: string;
}

export interface ServiceBooking {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  bikeBrand: string | null;
  bikeModel: string | null;
  serviceType: string;
  preferredDate: string;
  notes: string | null;
  status: "NEW" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
  errors?: { path?: string; message: string }[];
}

export interface PaymentConfig {
  onlineEnabled: boolean;
  demoMode?: boolean;
  codEnabled: boolean;
  codMaxOrderValue?: number;
  bookingAdvancePercent?: number;
  keyId: string | null;
  currency: string;
  provider: "razorpay";
}

export interface DashboardData {
  revenue: number;
  paidOrders: number;
  deliveredRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockCount: number;
  pendingOrders: number;
  pendingReviews: number;
  recentOrders: Order[];
  bestSellers: { product: Product; unitsSold: number; revenue: number }[];
  lowStock: {
    variantId: string;
    quantity: number;
    product: { id: string; name: string; slug: string };
    size: string;
    color: string;
    sku: string;
  }[];
  salesTrend: { date: string; orders: number; revenue: number }[];
}

export interface AnalyticsData {
  monthlySales: { month: string; orders: number; revenue: number }[];
  categoryBreakdown: { category: string; units: number; revenue: number }[];
  topProducts: { productId: string; name: string; units: number; revenue: number }[];
  statusBreakdown: { status: OrderStatus; count: number }[];
  customerGrowth: { month: string; customers: number }[];
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  orderCount: number;
  totalSpent: number;
}

export interface InventoryItem {
  id: string;
  variantId: string;
  quantity: number;
  reservedQuantity: number;
  available: number;
  lowStockThreshold: number;
  updatedAt: string;
  variant: {
    id: string;
    size: string;
    color: string;
    colorHex: string | null;
    sku: string;
    isActive: boolean;
    priceAdjustment: number;
    product: { id: string; name: string; slug: string; sku: string; category: { name: string } };
  };
}

export interface AdminReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  user: { name: string; email: string };
  product: { id: string; name: string; slug: string };
}

export type RideTerrain =
  | "city-monsoon"
  | "tarmac-endurance"
  | "mountain-trail"
  | "weekend-fitness"
  | "electric-commute";

export type RidePosture = "aero" | "balanced" | "upright";

export interface RideDnaResponse {
  engine: "local" | "gemini" | "openai";
  profile: {
    archetype: string;
    archetypeTagline: string;
    frameSizeLabel: string;
    recommendedSizeTokens: string[];
    saddleHeightCm: number;
    cockpitReachNote: string;
    recommendedTyreProfile: string;
    recommendedBrakes: string;
    targetCategorySlugs: string[];
  };
  aiSummary: string;
  recommendations: {
    product: Product;
    fitScore: number;
    recommendedVariantId: string | null;
    recommendedSize: string | null;
    reasons: string[];
  }[];
  kitAddOns: {
    product: Product;
    recommendedVariantId: string;
    recommendedSize: string;
    reason: string;
  }[];
}

export interface AIConciergeResponse {
  engine: "local" | "gemini" | "openai";
  reply: string;
  suggestedProducts: Product[];
  sizingTip: { frameSize: string; saddleHeightCm: number } | null;
}

export interface AIProductInsightsResponse {
  engine: "local" | "gemini" | "openai";
  productSlug: string;
  indianRoadScore: number;
  indianRoadVerdict: string;
  riderArchetype: string;
  pros: string[];
  watchOuts: string[];
  bestFor: string[];
  reviewSentiment: string;
}

export interface AICartAdvisorResponse {
  engine: "local" | "gemini" | "openai";
  headline: string;
  suggestions: {
    product: Product;
    recommendedVariantId: string;
    recommendedSize: string;
    reason: string;
  }[];
}
