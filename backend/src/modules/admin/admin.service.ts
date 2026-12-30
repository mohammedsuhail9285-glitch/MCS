import { prisma } from "../../config/prisma";
import { ApiError } from "../../middleware/errorHandler";
import { DEFAULT_STORE_SETTINGS } from "../../config/constants";
import { toNumber } from "../../utils/money";
import { serializeOrder } from "../orders/order.service";
import { serializeProduct } from "../products/product.serializer";
import { productInclude } from "../../repositories/product.repository";

const REVENUE_STATUSES = ["PAID"] as const;

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function dashboard() {
  const now = new Date();
  const since = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000);

  const [
    revenueAgg,
    totalOrders,
    totalCustomers,
    totalProducts,
    lowStockCount,
    pendingOrders,
    pendingReviews,
    recentOrders,
    trendOrders,
    bestSellerGroups,
    lowStockItems,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: "PAID", status: { notIn: ["CANCELLED", "REFUNDED"] } },
      _sum: { total: true },
      _count: { id: true },
    }),
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.inventory.count({ where: { quantity: { lte: 3 } } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.review.count({ where: { isApproved: false } }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
        events: { orderBy: { createdAt: "asc" } },
        payments: { orderBy: { createdAt: "desc" } },
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    }),
    prisma.order.findMany({
      where: { createdAt: { gte: since }, status: { notIn: ["CANCELLED", "REFUNDED"] } },
      select: { createdAt: true, total: true, paymentStatus: true, status: true },
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: {
        productId: { not: null },
        order: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
      },
      _sum: { quantity: true, totalPrice: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
    prisma.inventory.findMany({
      where: { quantity: { lte: 3 } },
      include: {
        variant: { include: { product: { select: { id: true, name: true, slug: true } } } },
      },
      orderBy: { quantity: "asc" },
      take: 5,
    }),
  ]);

  const bestSellerIds = bestSellerGroups
    .map((g) => g.productId)
    .filter((id): id is string => Boolean(id));
  const bestSellerProducts = bestSellerIds.length
    ? await prisma.product.findMany({ where: { id: { in: bestSellerIds } }, include: productInclude })
    : [];

  const trendMap = new Map<string, { date: string; orders: number; revenue: number }>();
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
    const key = dayKey(startOfDay(d));
    trendMap.set(key, { date: key, orders: 0, revenue: 0 });
  }
  for (const order of trendOrders) {
    const key = dayKey(startOfDay(order.createdAt));
    const entry = trendMap.get(key);
    if (entry) {
      entry.orders += 1;
      if (order.paymentStatus === "PAID") entry.revenue += toNumber(order.total);
    }
  }

  const deliveredRevenue = await prisma.order.aggregate({
    where: { status: "DELIVERED" },
    _sum: { total: true },
    _count: { id: true },
  });

  return {
    revenue: toNumber(revenueAgg._sum.total),
    paidOrders: revenueAgg._count.id,
    deliveredRevenue: toNumber(deliveredRevenue._sum.total),
    totalOrders,
    totalCustomers,
    totalProducts,
    lowStockCount,
    pendingOrders,
    pendingReviews,
    recentOrders: recentOrders.map((order) => serializeOrder(order as never, { admin: true })),
    bestSellers: bestSellerGroups
      .map((group) => {
        const product = bestSellerProducts.find((p) => p.id === group.productId);
        if (!product) return null;
        return {
          product: serializeProduct(product),
          unitsSold: group._sum.quantity ?? 0,
          revenue: toNumber(group._sum.totalPrice),
        };
      })
      .filter(Boolean),
    lowStock: lowStockItems.map((inv) => ({
      variantId: inv.variantId,
      quantity: inv.quantity,
      product: inv.variant.product,
      size: inv.variant.size,
      color: inv.variant.color,
      sku: inv.variant.sku,
    })),
    salesTrend: Array.from(trendMap.values()),
  };
}

export async function analytics() {
  const since = new Date();
  since.setMonth(since.getMonth() - 11);
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const [orders, orderItems, statusGroups, customers] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, total: true, paymentStatus: true, status: true },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          createdAt: { gte: since },
          status: { notIn: ["CANCELLED", "REFUNDED"] },
        },
      },
      include: { product: { include: { category: true } } },
    }),
    prisma.order.groupBy({ by: ["status"], _count: { status: true } }),
    prisma.user.findMany({
      where: { role: "CUSTOMER", createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  const monthlyMap = new Map<string, { month: string; orders: number; revenue: number }>();
  for (let i = 0; i < 12; i += 1) {
    const d = new Date(since.getFullYear(), since.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, { month: key, orders: 0, revenue: 0 });
  }
  for (const order of orders) {
    const key = `${order.createdAt.getFullYear()}-${String(order.createdAt.getMonth() + 1).padStart(2, "0")}`;
    const entry = monthlyMap.get(key);
    if (entry) {
      entry.orders += 1;
      if (order.paymentStatus === "PAID") entry.revenue += toNumber(order.total);
    }
  }

  const categoryMap = new Map<string, { category: string; units: number; revenue: number }>();
  const productMap = new Map<string, { productId: string; name: string; units: number; revenue: number }>();
  for (const item of orderItems) {
    const category = item.product?.category?.name ?? "Uncategorised";
    const cat = categoryMap.get(category) ?? { category, units: 0, revenue: 0 };
    cat.units += item.quantity;
    cat.revenue += toNumber(item.totalPrice);
    categoryMap.set(category, cat);

    if (item.productId && item.product) {
      const prod = productMap.get(item.productId) ?? {
        productId: item.productId,
        name: item.product.name,
        units: 0,
        revenue: 0,
      };
      prod.units += item.quantity;
      prod.revenue += toNumber(item.totalPrice);
      productMap.set(item.productId, prod);
    }
  }

  const customerMap = new Map<string, number>();
  for (const customer of customers) {
    const key = `${customer.createdAt.getFullYear()}-${String(customer.createdAt.getMonth() + 1).padStart(2, "0")}`;
    customerMap.set(key, (customerMap.get(key) ?? 0) + 1);
  }

  return {
    monthlySales: Array.from(monthlyMap.values()),
    categoryBreakdown: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
    topProducts: Array.from(productMap.values()).sort((a, b) => b.units - a.units).slice(0, 8),
    statusBreakdown: statusGroups.map((group) => ({ status: group.status, count: group._count.status })),
    customerGrowth: Array.from(monthlyMap.keys()).map((month) => ({
      month,
      customers: customerMap.get(month) ?? 0,
    })),
  };
}

export async function listCustomers(query: { page?: number; limit?: number; search?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const where = {
    role: "CUSTOMER" as const,
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: "insensitive" as const } },
            { email: { contains: query.search, mode: "insensitive" as const } },
            { phone: { contains: query.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [users, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  const spend = await prisma.order.groupBy({
    by: ["userId"],
    where: {
      userId: { in: users.map((u) => u.id) },
      paymentStatus: "PAID",
      status: { notIn: ["CANCELLED", "REFUNDED"] },
    },
    _sum: { total: true },
  });

  return {
    items: users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      orderCount: user._count.orders,
      totalSpent: toNumber(spend.find((s) => s.userId === user.id)?._sum.total),
    })),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function customerDetail(id: string) {
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      addresses: true,
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          items: true,
          events: { orderBy: { createdAt: "asc" } },
          payments: { orderBy: { createdAt: "desc" } },
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      },
    },
  });
  if (!user || user.role !== "CUSTOMER") throw ApiError.notFound("Customer not found");

  const paid = user.orders.filter(
    (o) => o.paymentStatus === "PAID" && !["CANCELLED", "REFUNDED"].includes(o.status),
  );
  return {
    customer: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
      addresses: user.addresses,
      orderCount: user.orders.length,
      totalSpent: paid.reduce((sum, o) => sum + toNumber(o.total), 0),
    },
    orders: user.orders.map((order) => serializeOrder(order as never, { admin: true })),
  };
}

export async function setCustomerActive(id: string, isActive: boolean) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role !== "CUSTOMER") throw ApiError.notFound("Customer not found");
  return prisma.user.update({ where: { id }, data: { isActive }, select: { id: true, isActive: true } });
}

export async function getSettings() {
  const rows = await prisma.storeSetting.findMany();
  const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
  return { ...DEFAULT_STORE_SETTINGS, ...stored };
}

export async function updateSettings(input: Record<string, string>) {
  const allowed = new Set(Object.keys(DEFAULT_STORE_SETTINGS));
  const entries = Object.entries(input).filter(([key]) => allowed.has(key));
  if (!entries.length) throw ApiError.badRequest("No valid settings provided");

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.storeSetting.upsert({
        where: { key },
        create: { key, value: String(value) },
        update: { value: String(value) },
      }),
    ),
  );
  return getSettings();
}

export async function listContactMessages(query: { page?: number; limit?: number; status?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const where = query.status ? { status: query.status as "NEW" | "READ" | "RESOLVED" } : {};
  const [items, total] = await prisma.$transaction([
    prisma.contactMessage.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.contactMessage.count({ where }),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function updateContactMessage(id: string, status: "NEW" | "READ" | "RESOLVED") {
  return prisma.contactMessage.update({ where: { id }, data: { status } });
}

export async function listServiceBookings(query: { page?: number; limit?: number; status?: string }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const where = query.status
    ? { status: query.status as "NEW" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" }
    : {};
  const [items, total] = await prisma.$transaction([
    prisma.serviceBooking.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.serviceBooking.count({ where }),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function updateServiceBooking(
  id: string,
  status: "NEW" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED",
) {
  return prisma.serviceBooking.update({ where: { id }, data: { status } });
}

export async function listNewsletter(query: { page?: number; limit?: number }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(200, Math.max(1, Number(query.limit) || 50));
  const [items, total] = await prisma.$transaction([
    prisma.newsletterSubscription.findMany({
      orderBy: { subscribedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.newsletterSubscription.count(),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export async function auditLogs(query: { page?: number; limit?: number }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 30));
  const [items, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count(),
  ]);
  return { items, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}

export const REVENUE_FILTER = REVENUE_STATUSES;
