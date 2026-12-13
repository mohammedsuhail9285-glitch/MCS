import request from "supertest";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app";
import { prisma } from "../../src/config/prisma";

const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const adminEmail = `admin-crud-${runId}@test.local`;
const password = "AdminTest123";
let adminId = "";
let categoryId = "";
let productId = "";

describe("admin catalog management", () => {
  const admin = request.agent(app);

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "CRUD Admin",
        email: adminEmail,
        passwordHash: await bcrypt.hash(password, 10),
        role: "ADMIN",
        emailVerified: true,
      },
    });
    adminId = user.id;
    await admin.post("/api/auth/login").send({ email: adminEmail, password }).expect(200);
  });

  afterAll(async () => {
    if (productId) await prisma.product.deleteMany({ where: { id: productId } });
    if (categoryId) await prisma.category.deleteMany({ where: { id: categoryId } });
    await prisma.product.deleteMany({ where: { sku: `TEST-${runId}` } });
    await prisma.category.deleteMany({ where: { slug: `test-category-${runId}` } });
    await prisma.coupon.deleteMany({ where: { code: `TEST${runId.slice(-6)}` } });
    if (adminId) await prisma.user.deleteMany({ where: { id: adminId } });
    await prisma.storeSetting.updateMany({
      where: { key: "announcement" },
      data: { value: "Free shipping on orders above ₹4,999 · 30-day returns" },
    });
    await prisma.$disconnect();
  });

  it("creates a category and a bicycle with variants and stock", async () => {
    const category = await admin
      .post("/api/admin/categories")
      .send({
        name: `Test Category ${runId}`,
        description: "A category created by the integration test suite.",
        image: "/images/categories/city.jpg",
      })
      .expect(201);
    categoryId = category.body.data.id;

    const product = await admin
      .post("/api/admin/products")
      .send({
        name: `Test Bicycle ${runId}`,
        description: "A complete sample bicycle created by the admin integration test.",
        shortDescription: "Test bicycle for automated coverage.",
        brand: "Cadence Test",
        categoryId,
        price: 25000,
        compareAtPrice: 30000,
        sku: `TEST-${runId}`,
        material: "Aluminium",
        wheelSize: "700c",
        gearCount: 8,
        brakeType: "Hydraulic disc",
        suspensionType: "Rigid",
        weight: 11.2,
        isActive: true,
        isFeatured: true,
        images: [{ imageUrl: "/images/products/hybrid.jpg", altText: "Test bicycle" }],
        variants: [
          { size: "M", color: "Black", sku: `TEST-${runId}-M`, priceAdjustment: 0, stock: 4 },
          { size: "L", color: "Black", sku: `TEST-${runId}-L`, priceAdjustment: 500, stock: 2 },
        ],
      })
      .expect(201);

    productId = product.body.data.id;
    expect(product.body.data.variants).toHaveLength(2);
    expect(product.body.data.totalStock).toBe(6);

    const variant = product.body.data.variants[0];
    const startingStock = variant.stock;
    const adjustment = await admin
      .patch(`/api/admin/inventory/${variant.id}/stock`)
      .send({ change: 5, reason: "RESTOCK", note: "Integration test stock" })
      .expect(200);
    expect(adjustment.body.data.quantity).toBe(startingStock + 5);

    const movements = await admin.get("/api/admin/inventory/movements?limit=10").expect(200);
    expect(movements.body.data.length).toBeGreaterThan(0);

    const updated = await admin
      .patch(`/api/admin/products/${productId}`)
      .send({ price: 26500, isBestseller: true })
      .expect(200);
    expect(updated.body.data.price).toBe(26500);
    expect(updated.body.data.isBestseller).toBe(true);

    const publicList = await request(app)
      .get(`/api/products?search=Test%20Bicycle&limit=10`)
      .expect(200);
    expect(publicList.body.data.some((item: any) => item.id === productId)).toBe(true);
  });

  it("creates and validates a coupon", async () => {
    const code = `TEST${runId.slice(-6)}`;
    const coupon = await admin
      .post("/api/admin/coupons")
      .send({
        code,
        discountType: "FIXED",
        discountValue: 250,
        minimumOrderValue: 1000,
        isActive: true,
      })
      .expect(201);
    expect(coupon.body.data.code).toBe(code);

    const invalid = await admin
      .post("/api/admin/coupons")
      .send({ code, discountType: "FIXED", discountValue: 100 })
      .expect(409);
    expect(invalid.body.success).toBe(false);
  });

  it("serves dashboard, analytics, customers and settings data", async () => {
    const dashboard = await admin.get("/api/admin/dashboard").expect(200);
    expect(dashboard.body.data).toHaveProperty("salesTrend");

    const analytics = await admin.get("/api/admin/analytics").expect(200);
    expect(Array.isArray(analytics.body.data.monthlySales)).toBe(true);

    const customers = await admin.get("/api/admin/customers?limit=5").expect(200);
    expect(Array.isArray(customers.body.data)).toBe(true);

    const settings = await admin.get("/api/admin/settings").expect(200);
    expect(settings.body.data.storeName).toBeDefined();

    const saved = await admin
      .patch("/api/admin/settings")
      .send({ announcement: "Integration test announcement" })
      .expect(200);
    expect(saved.body.data.announcement).toBe("Integration test announcement");

    const publicSettings = await request(app).get("/api/store/public").expect(200);
    expect(publicSettings.body.data.announcement).toBe("Integration test announcement");
  });

  it("validates settings payloads and rejects invalid coupons", async () => {
    await admin.patch("/api/admin/settings").send({ unknownKey: "nope" }).expect(400);
    await admin
      .post("/api/admin/coupons")
      .send({ code: "BAD", discountType: "PERCENTAGE", discountValue: 200 })
      .expect(422);
  });

  it("deletes a product without order history", async () => {
    const deleted = await admin.delete(`/api/admin/products/${productId}`).expect(200);
    expect(deleted.body.data.deleted).toBe(true);
    productId = "";

    const categoryDelete = await admin.delete(`/api/admin/categories/${categoryId}`).expect(200);
    expect(categoryDelete.body.success).toBe(true);
    categoryId = "";
  });
});
