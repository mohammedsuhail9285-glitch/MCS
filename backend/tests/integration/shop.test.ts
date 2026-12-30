import request from "supertest";
import bcrypt from "bcryptjs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../../src/app";
import { prisma } from "../../src/config/prisma";

const runId = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const customerEmail = `customer-${runId}@test.local`;
const adminEmail = `admin-${runId}@test.local`;
const password = "TestPass123";

let adminId = "";
let customerId = "";
let orderId = "";
let productSlug = "";
let variantId = "";
let productId = "";
const stockIncrements: { variantId: string; quantity: number }[] = [];
let couponUsed = false;

describe("storefront purchase flow", () => {
  const agent = request.agent(app);
  const admin = request.agent(app);

  beforeAll(async () => {
    const hash = await bcrypt.hash(password, 10);
    const adminUser = await prisma.user.create({
      data: {
        name: "Test Admin",
        email: adminEmail,
        passwordHash: hash,
        role: "ADMIN",
        emailVerified: true,
      },
    });
    adminId = adminUser.id;
  });

  afterAll(async () => {
    for (const entry of stockIncrements) {
      await prisma.inventory.updateMany({
        where: { variantId: entry.variantId },
        data: { quantity: { increment: entry.quantity } },
      });
    }
    if (orderId) {
      await prisma.order.deleteMany({ where: { id: orderId } });
    }
    if (couponUsed) {
      await prisma.coupon.updateMany({
        where: { code: "WELCOME10" },
        data: { usedCount: { decrement: 1 } },
      });
    }
    if (customerId) {
      await prisma.user.deleteMany({ where: { id: customerId } });
    }
    if (adminId) {
      await prisma.user.deleteMany({ where: { id: adminId } });
    }
    await prisma.$disconnect();
  });

  it("serves a healthy API and seeded catalog", async () => {
    const health = await request(app).get("/health").expect(200);
    expect(health.body.data.database).toBe("up");

    const products = await request(app).get("/api/products?limit=60").expect(200);
    expect(products.body.success).toBe(true);
    expect(products.body.data.length).toBeGreaterThan(0);

    const categories = await request(app).get("/api/categories").expect(200);
    expect(categories.body.data.length).toBeGreaterThanOrEqual(6);

    const road = await request(app).get("/api/products?category=road-bikes&limit=20").expect(200);
    expect(road.body.data.every((product: { category: { slug: string } }) => product.category.slug === "road-bikes")).toBe(true);

    const search = await request(app).get("/api/products?search=ridgefire").expect(200);
    expect(search.body.data.length).toBeGreaterThan(0);

    const facets = await request(app).get("/api/products/facets").expect(200);
    expect(Array.isArray(facets.body.data.brands)).toBe(true);
  });

  it("registers, authenticates and logs out", async () => {
    const register = await agent
      .post("/api/auth/register")
      .send({
        name: "Integration Customer",
        email: customerEmail,
        password,
        phone: "+91 99999 00000",
      })
      .expect(201);
    customerId = register.body.data.user.id;
    expect(register.body.data.user.role).toBe("CUSTOMER");

    const me = await agent.get("/api/auth/me").expect(200);
    expect(me.body.data.user.email).toBe(customerEmail);

    await agent.post("/api/auth/logout").expect(200);
    await agent.get("/api/auth/me").expect(401);

    await agent
      .post("/api/auth/login")
      .send({ email: customerEmail, password: "WrongPass1" })
      .expect(401);

    const login = await agent
      .post("/api/auth/login")
      .send({ email: customerEmail, password })
      .expect(200);
    expect(login.body.data.user.email).toBe(customerEmail);
  });

  it("rejects public attempts to register an admin", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Sneaky Admin",
        email: `sneaky-${runId}@test.local`,
        password,
        role: "ADMIN",
      })
      .expect(201);
    expect(response.body.data.user.role).toBe("CUSTOMER");
    await prisma.user.delete({ where: { id: response.body.data.user.id } });
  });

  it("handles cart, stock validation and wishlist", async () => {
    const products = await request(app).get("/api/products?limit=60").expect(200);
    const product = products.body.data.find((item: any) =>
      item.variants.some((variant: any) => variant.stock >= 3),
    );
    expect(product, "seed must include an in-stock product").toBeTruthy();
    productSlug = product.slug;
    productId = product.id;
    const variant = product.variants.find((item: any) => item.stock >= 3);
    variantId = variant.id;
    stockIncrements.push({ variantId, quantity: 1 });

    const empty = await agent.get("/api/cart").expect(200);
    expect(empty.body.data.items).toHaveLength(0);

    const added = await agent
      .post("/api/cart/items")
      .send({ variantId, quantity: 1 })
      .expect(200);
    expect(added.body.data.itemCount).toBe(1);
    expect(added.body.data.subtotal).toBeCloseTo(variant.price, 2);

    const itemId = added.body.data.items[0].id;
    await agent.patch(`/api/cart/items/${itemId}`).send({ quantity: 999 }).expect(422);
    const updated = await agent.patch(`/api/cart/items/${itemId}`).send({ quantity: 2 }).expect(200);
    expect(updated.body.data.itemCount).toBe(2);
    // keep one unit for the order below
    await agent.patch(`/api/cart/items/${itemId}`).send({ quantity: 1 }).expect(200);

    const wishlist = await agent.post("/api/wishlist/items").send({ productId }).expect(200);
    expect(wishlist.body.data.items).toHaveLength(1);
    const wishlistAgain = await agent.post("/api/wishlist/items").send({ productId }).expect(200);
    expect(wishlistAgain.body.data.items).toHaveLength(1);
    const wishlistAfterRemove = await agent.delete(`/api/wishlist/items/${productId}`).expect(200);
    expect(wishlistAfterRemove.body.data.items).toHaveLength(0);
  });

  it("validates coupons on the server", async () => {
    const valid = await agent.post("/api/coupons/validate").send({ code: "WELCOME10" }).expect(200);
    expect(valid.body.data.discount).toBeGreaterThan(0);

    const invalid = await agent
      .post("/api/coupons/validate")
      .send({ code: "NOTAREALCODE" })
      .expect(400);
    expect(invalid.body.success).toBe(false);
  });

  it("places a COD order with server-side totals and inventory decrement", async () => {
    const before = await request(app).get(`/api/products/${productSlug}`).expect(200);
    const beforeStock = before.body.data.product.variants.find((v: any) => v.id === variantId).stock;

    const address = await agent
      .post("/api/addresses")
      .send({
        fullName: "Integration Customer",
        phone: "+91 99999 00000",
        addressLine1: "42 Test Residency",
        city: "Pune",
        state: "Maharashtra",
        postalCode: "411001",
        country: "India",
        isDefault: true,
      })
      .expect(201);

    const blocked = await agent
      .post("/api/orders")
      .send({
        addressId: address.body.data.id,
        deliveryMethod: "standard",
        paymentMethod: "cod",
        couponCode: "WELCOME10",
        total: 1,
      })
      .expect(400);
    expect(blocked.body.success).toBe(false);

    const order = await agent
      .post("/api/orders")
      .send({
        addressId: address.body.data.id,
        deliveryMethod: "pickup",
        paymentMethod: "cod",
        couponCode: "WELCOME10",
        total: 1,
      })
      .expect(201);

    orderId = order.body.data.id;
    couponUsed = true;
    expect(order.body.data.status).toBe("CONFIRMED");
    expect(order.body.data.total).toBeGreaterThan(1);
    expect(order.body.data.discount).toBeGreaterThan(0);
    expect(order.body.data.items).toHaveLength(1);

    const cartAfter = await agent.get("/api/cart").expect(200);
    expect(cartAfter.body.data.items).toHaveLength(0);

    const after = await request(app).get(`/api/products/${productSlug}`).expect(200);
    const afterStock = after.body.data.product.variants.find((v: any) => v.id === variantId).stock;
    expect(afterStock).toBe(beforeStock - 1);

    const history = await agent.get("/api/orders").expect(200);
    expect(history.body.data.some((item: any) => item.id === orderId)).toBe(true);
  });

  it("lets an administrator progress the order and the customer review it", async () => {
    await admin.post("/api/auth/login").send({ email: adminEmail, password }).expect(200);

    const dashboard = await admin.get("/api/admin/dashboard").expect(200);
    expect(dashboard.body.data.totalProducts).toBeGreaterThan(0);

    for (const status of ["PROCESSING", "SHIPPED", "DELIVERED"]) {
      await admin
        .patch(`/api/admin/orders/${orderId}/status`)
        .send({ status, message: `Integration test moved to ${status}` })
        .expect(200);
    }

    const delivered = await agent.get(`/api/orders/${orderId}`).expect(200);
    expect(delivered.body.data.status).toBe("DELIVERED");

    const review = await agent
      .post("/api/reviews")
      .send({
        productId,
        rating: 5,
        title: "Integration review",
        comment: "A verified purchase review created by the automated test suite.",
      })
      .expect(201);
    expect(review.body.data.isVerifiedPurchase).toBe(true);

    await agent
      .post("/api/reviews")
      .send({ productId, rating: 4, comment: "Duplicate review should be rejected by the API." })
      .expect(409);

    const reviews = await request(app).get(`/api/reviews/product/${productId}`).expect(200);
    expect(reviews.body.data.summary.count).toBeGreaterThan(0);

    await agent.post(`/api/orders/${orderId}/cancel`).send({}).expect(400);
  });

  it("protects admin routes from customers and anonymous users", async () => {
    await request(app).get("/api/admin/dashboard").expect(401);
    await agent.get("/api/admin/dashboard").expect(403);
  });
});

